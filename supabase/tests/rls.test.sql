-- =============================================================================
-- RLS, privilege, constraint, trigger and storage-policy tests.
-- Runs on a throwaway database after supabase-stubs.sql and the migration.
-- Use run-rls-tests.sh; it sets everything up and prints the summary.
--
-- Every check records PASS/FAIL into tests.results; nothing stops on the first
-- failure. The last statement raises an exception if anything failed, so psql
-- exits non-zero.
-- =============================================================================
\set ON_ERROR_STOP 1
\set QUIET 1
set client_min_messages = warning;
\o /dev/null

-- -----------------------------------------------------------------------------
-- Test harness
-- -----------------------------------------------------------------------------
create schema tests;
grant usage on schema tests to anon, authenticated, service_role;

create table tests.results (
  n       serial primary key,
  as_role text not null,
  name    text not null,
  ok      boolean not null,
  detail  text
);

-- Records a result. SECURITY DEFINER so it works whatever role we test as.
create function tests.record(_name text, _ok boolean, _detail text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into tests.results (as_role, name, ok, detail)
  values (
    current_setting('tests.who', true),
    _name, coalesce(_ok, false), _detail
  );
end $$;

-- Pretend to be a request from PostgREST: role + JWT claims. Call after SET ROLE.
create function tests.login(_who text, _uid uuid, _role text)
returns void language plpgsql as $$
begin
  perform set_config('tests.who', _who, false);
  perform set_config('request.jwt.claim.sub', coalesce(_uid::text, ''), false);
  perform set_config('request.jwt.claim.role', _role, false);
  perform set_config(
    'request.jwt.claims',
    case when _uid is null then json_build_object('role', _role)::text
         else json_build_object('sub', _uid, 'role', _role)::text end,
    false);
end $$;

-- Passes if the boolean is true.
create function tests.ok(_cond boolean, _name text)
returns void language plpgsql as $$
begin
  perform tests.record(_name, _cond, case when _cond then null else 'condition was false/null' end);
end $$;

-- Passes if the SELECT query returns exactly _expected rows.
create function tests.count_is(_query text, _expected bigint, _name text)
returns void language plpgsql as $$
declare
  got bigint;
begin
  execute 'select count(*) from (' || _query || ') q' into got;
  perform tests.record(_name, got = _expected, format('expected %s rows, got %s', _expected, got));
exception when others then
  perform tests.record(_name, false, format('unexpected error %s: %s', sqlstate, sqlerrm));
end $$;

-- Passes if the scalar query returns exactly _expected (compared as text).
create function tests.value_is(_query text, _expected text, _name text)
returns void language plpgsql as $$
declare
  got text;
begin
  execute _query into got;
  perform tests.record(_name, got is not distinct from _expected,
                       format('expected %L, got %L', _expected, got));
exception when others then
  perform tests.record(_name, false, format('unexpected error %s: %s', sqlstate, sqlerrm));
end $$;

-- Passes if the statement runs without error. Its effects are KEPT.
create function tests.lives(_sql text, _name text)
returns void language plpgsql as $$
begin
  execute _sql;
  perform tests.record(_name, true);
exception when others then
  perform tests.record(_name, false, format('unexpected error %s: %s', sqlstate, sqlerrm));
end $$;

-- Passes if the DML statement succeeds and touches exactly _expected rows.
create function tests.affects(_sql text, _expected bigint, _name text)
returns void language plpgsql as $$
declare
  got bigint;
begin
  execute _sql;
  get diagnostics got = row_count;
  perform tests.record(_name, got = _expected, format('expected %s rows affected, got %s', _expected, got));
exception when others then
  perform tests.record(_name, false, format('unexpected error %s: %s', sqlstate, sqlerrm));
end $$;

-- Passes if the statement fails with one of the given SQLSTATEs
-- (comma separated, e.g. '42501' = permission denied / RLS violation,
-- '23514' = check violation, '23505' = unique violation).
-- If it unexpectedly succeeds, its effects are rolled back.
create function tests.throws(_sql text, _sqlstates text, _name text)
returns void language plpgsql as $$
declare
  succeeded boolean := false;
begin
  begin
    execute _sql;
    succeeded := true;
    raise exception using errcode = 'T0001', message = 'statement succeeded';
  exception when others then
    if succeeded then
      perform tests.record(_name, false, 'expected an error, but the statement succeeded (rolled back)');
    elsif sqlstate = any (string_to_array(replace(_sqlstates, ' ', ''), ',')) then
      perform tests.record(_name, true, format('%s: %s', sqlstate, sqlerrm));
    else
      perform tests.record(_name, false, format('wrong error %s (wanted %s): %s', sqlstate, _sqlstates, sqlerrm));
    end if;
  end;
end $$;

-- Passes if a DML statement is blocked: either it errors with 42501, or it runs
-- but touches zero rows (how RLS silently filters UPDATE/DELETE).
create function tests.blocked(_sql text, _name text)
returns void language plpgsql as $$
declare
  got bigint;
  succeeded boolean := false;
begin
  begin
    execute _sql;
    get diagnostics got = row_count;
    if got > 0 then
      succeeded := true;
      raise exception using errcode = 'T0001', message = 'rows were changed';
    end if;
    perform tests.record(_name, true, '0 rows affected (filtered by RLS)');
  exception when others then
    if succeeded then
      perform tests.record(_name, false, format('%s rows were changed (rolled back)', got));
    elsif sqlstate = '42501' then
      perform tests.record(_name, true, format('%s: %s', sqlstate, sqlerrm));
    else
      perform tests.record(_name, false, format('wrong error %s: %s', sqlstate, sqlerrm));
    end if;
  end;
end $$;

grant execute on all functions in schema tests to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Fixtures (as the database owner, like the SQL editor)
-- -----------------------------------------------------------------------------
-- Users
insert into auth.users (id, email) values
  ('00000000-0000-4000-a000-00000000000a', 'mama@example.com'),     -- admin
  ('00000000-0000-4000-a000-00000000000b', 'klient@example.com');   -- logged in, NOT admin
insert into public.admins (user_id) values ('00000000-0000-4000-a000-00000000000a');

-- One product in each status
insert into public.products (id, name, slug, type, price_pln, vinted_url, status, sort_order) values
  ('10000000-0000-4000-a000-000000000001', 'Czapka morska',   'czapka-morska',   'hat',   120.00, 'https://www.vinted.pl/items/1', 'available', 1),
  ('10000000-0000-4000-a000-000000000002', 'Szalik na zamowienie', 'szalik-na-zamowienie', 'scarf', 150.00, 'https://www.vinted.pl/items/2', 'custom', 2),
  ('10000000-0000-4000-a000-000000000003', 'Zestaw sprzedany', 'zestaw-sprzedany', 'set',   250.00, 'https://www.vinted.pl/items/3', 'sold', 3),
  ('10000000-0000-4000-a000-000000000004', 'Czapka ukryta',   'czapka-ukryta',   'hat',    99.50, 'https://www.vinted.pl/items/4', 'hidden', 4);

-- Images: 2 on available, 1 on custom, 1 on sold, 2 on hidden
insert into public.product_images (product_id, storage_path, alt_text, sort_order) values
  ('10000000-0000-4000-a000-000000000001', 'products/20000000-0000-4000-a000-000000000001.webp', 'Czapka z przodu', 0),
  ('10000000-0000-4000-a000-000000000001', 'products/20000000-0000-4000-a000-000000000002.jpg',  null, 1),
  ('10000000-0000-4000-a000-000000000002', 'products/20000000-0000-4000-a000-000000000003.png',  null, 0),
  ('10000000-0000-4000-a000-000000000003', 'products/20000000-0000-4000-a000-000000000004.webp', null, 0),
  ('10000000-0000-4000-a000-000000000004', 'products/20000000-0000-4000-a000-000000000005.webp', null, 0),
  ('10000000-0000-4000-a000-000000000004', 'products/20000000-0000-4000-a000-000000000006.webp', null, 1);

-- A second bucket (to prove admins cannot write outside product-images) and an
-- existing file in our bucket (to prove visitors cannot list it).
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', false);
insert into storage.objects (bucket_id, name, owner) values
  ('product-images', 'products/20000000-0000-4000-a000-000000000001.webp', '00000000-0000-4000-a000-00000000000a');

-- =============================================================================
-- A. Migration sanity (as owner)
-- =============================================================================
select set_config('tests.who', 'owner', false);

select tests.ok((select relrowsecurity from pg_class where oid = 'public.admins'::regclass),         'RLS enabled on admins');
select tests.ok((select relrowsecurity from pg_class where oid = 'public.products'::regclass),       'RLS enabled on products');
select tests.ok((select relrowsecurity from pg_class where oid = 'public.product_images'::regclass), 'RLS enabled on product_images');
select tests.count_is($$select 1 from pg_policies where schemaname = 'public' and tablename = 'admins'$$, 0, 'admins has no policies at all');
select tests.ok(not has_table_privilege('anon', 'public.products', 'INSERT,UPDATE,DELETE,TRUNCATE'),       'anon has no write privilege on products');
select tests.ok(not has_table_privilege('anon', 'public.product_images', 'INSERT,UPDATE,DELETE,TRUNCATE'), 'anon has no write privilege on product_images');
select tests.ok(not has_table_privilege('authenticated', 'public.products', 'TRUNCATE'),                    'authenticated cannot TRUNCATE products');
select tests.ok(not has_table_privilege('anon', 'public.admins', 'SELECT') and not has_table_privilege('authenticated', 'public.admins', 'SELECT'),
                'anon/authenticated have no privilege on admins');
select tests.value_is($$select public::text || '|' || file_size_limit || '|' || array_to_string(allowed_mime_types, ',') from storage.buckets where id = 'product-images'$$,
                      'true|5242880|image/jpeg,image/png,image/webp', 'bucket product-images: public, 5 MB, jpeg/png/webp only');
select tests.count_is($$select 1 from pg_policies where schemaname = 'storage' and tablename = 'objects' and 'anon' = any(roles)$$, 0,
                      'no storage.objects policy mentions anon');
select tests.ok((select prosecdef from pg_proc where oid = 'public.is_admin()'::regprocedure), 'is_admin() is SECURITY DEFINER');
select tests.ok((select array_to_string(proconfig, ',') like '%search_path=%' from pg_proc where oid = 'public.is_admin()'::regprocedure),
                'is_admin() pins search_path');

-- =============================================================================
-- B. Anonymous visitor (role anon, no JWT sub) — what the public site uses
-- =============================================================================
set role anon;
select tests.login('anon', null, 'anon');

select tests.value_is($$select public.is_admin()::text$$, 'false', 'is_admin() is false for anon');
select tests.count_is($$select 1 from public.products$$, 3, 'sees exactly the 3 non-hidden products');
select tests.count_is($$select 1 from public.products where status in ('available','custom','sold')$$, 3, 'can read available, custom and sold');
select tests.count_is($$select 1 from public.products where id = '10000000-0000-4000-a000-000000000004'$$, 0, 'cannot see hidden product even by id');
select tests.count_is($$select 1 from public.products where status = 'hidden'$$, 0, 'filtering by status=hidden returns nothing');
select tests.count_is($$select 1 from public.product_images$$, 4, 'sees only the 4 images of visible products');
select tests.count_is($$select 1 from public.product_images where product_id = '10000000-0000-4000-a000-000000000004'$$, 0,
                      'cannot see images of the hidden product');
select tests.count_is($$select 1 from public.product_images where storage_path = 'products/20000000-0000-4000-a000-000000000005.webp'$$, 0,
                      'cannot see hidden product image even by storage_path');
-- The exact query shape the app uses through PostgREST (embedded images)
select tests.count_is($$select p.id, (select json_agg(i) from public.product_images i where i.product_id = p.id) from public.products p
                        where p.status in ('available','custom','sold')$$, 3, 'app-shaped select (products + images) works');

select tests.throws($$insert into public.products (name, slug, type, price_pln, vinted_url) values ('Hacked', 'hacked', 'hat', 1, 'https://evil.example')$$,
                    '42501', 'cannot insert a product');
select tests.throws($$update public.products set price_pln = 1 where id = '10000000-0000-4000-a000-000000000001'$$,
                    '42501', 'cannot change a price');
select tests.throws($$update public.products set status = 'hidden'$$, '42501', 'cannot change status');
select tests.throws($$delete from public.products$$, '42501', 'cannot delete products');
select tests.throws($$truncate public.products cascade$$, '42501', 'cannot truncate products');
select tests.throws($$insert into public.product_images (product_id, storage_path) values ('10000000-0000-4000-a000-000000000002', 'products/30000000-0000-4000-a000-000000000001.webp')$$,
                    '42501', 'cannot insert an image row');
select tests.throws($$update public.product_images set alt_text = 'x'$$, '42501', 'cannot update image rows');
select tests.throws($$delete from public.product_images$$, '42501', 'cannot delete image rows');
select tests.throws($$select * from public.admins$$, '42501', 'cannot read admins');
select tests.throws($$insert into public.admins (user_id) values ('00000000-0000-4000-a000-00000000000b')$$, '42501', 'cannot make anyone admin');

-- Storage
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'products/30000000-0000-4000-a000-000000000002.webp')$$,
                    '42501', 'storage: cannot upload into products/');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'evil.html')$$,
                    '42501', 'storage: cannot upload anywhere in the bucket');
select tests.count_is($$select 1 from storage.objects$$, 0, 'storage: cannot list objects (existing file invisible)');
select tests.blocked($$update storage.objects set name = 'products/30000000-0000-4000-a000-000000000003.webp'$$, 'storage: cannot rename/overwrite objects');
select tests.blocked($$delete from storage.objects$$, 'storage: cannot delete objects');

reset role;

-- =============================================================================
-- C. Logged-in but NOT an admin (role authenticated)
-- =============================================================================
set role authenticated;
select tests.login('user', '00000000-0000-4000-a000-00000000000b', 'authenticated');

select tests.value_is($$select public.is_admin()::text$$, 'false', 'is_admin() is false for a non-admin user');
select tests.count_is($$select 1 from public.products$$, 3, 'sees only the 3 non-hidden products');
select tests.count_is($$select 1 from public.products where id = '10000000-0000-4000-a000-000000000004'$$, 0, 'cannot see hidden product by id');
select tests.count_is($$select 1 from public.product_images where product_id = '10000000-0000-4000-a000-000000000004'$$, 0, 'cannot see images of hidden product');

select tests.throws($$insert into public.products (name, slug, type, price_pln, vinted_url) values ('Hacked', 'hacked', 'hat', 1, 'https://evil.example')$$,
                    '42501', 'cannot insert a product (RLS)');
select tests.blocked($$update public.products set price_pln = 1 where id = '10000000-0000-4000-a000-000000000001'$$, 'cannot change a price');
select tests.blocked($$update public.products set status = 'available' where id = '10000000-0000-4000-a000-000000000004'$$, 'cannot un-hide a product');
select tests.blocked($$delete from public.products$$, 'cannot delete products');
select tests.throws($$truncate public.products cascade$$, '42501', 'cannot truncate products');
select tests.throws($$insert into public.product_images (product_id, storage_path) values ('10000000-0000-4000-a000-000000000002', 'products/30000000-0000-4000-a000-000000000001.webp')$$,
                    '42501', 'cannot insert an image row');
select tests.blocked($$update public.product_images set alt_text = 'x'$$, 'cannot update image rows');
select tests.blocked($$delete from public.product_images$$, 'cannot delete image rows');
select tests.throws($$select * from public.admins$$, '42501', 'cannot read admins');
select tests.throws($$insert into public.admins (user_id) values ('00000000-0000-4000-a000-00000000000b')$$, '42501', 'cannot make themself admin');

select tests.throws($$insert into storage.objects (bucket_id, name, owner) values ('product-images', 'products/30000000-0000-4000-a000-000000000002.webp', '00000000-0000-4000-a000-00000000000b')$$,
                    '42501', 'storage: cannot upload');
select tests.count_is($$select 1 from storage.objects$$, 0, 'storage: cannot list objects');
select tests.blocked($$update storage.objects set name = 'products/30000000-0000-4000-a000-000000000003.webp'$$, 'storage: cannot rename/overwrite objects');
select tests.blocked($$delete from storage.objects$$, 'storage: cannot delete objects');

reset role;

-- Prices really did not change after B and C
select set_config('tests.who', 'owner', false);
select tests.value_is($$select price_pln::text from public.products where id = '10000000-0000-4000-a000-000000000001'$$, '120.00', 'price unchanged after anon/user attempts');
select tests.value_is($$select count(*)::text from public.products$$, '4', 'still 4 products after anon/user attempts');
select tests.value_is($$select count(*)::text from public.product_images$$, '6', 'still 6 image rows after anon/user attempts');
select tests.value_is($$select count(*)::text from public.admins$$, '1', 'still exactly 1 admin');

-- =============================================================================
-- D. Admin (mum)
-- =============================================================================
set role authenticated;
select tests.login('admin', '00000000-0000-4000-a000-00000000000a', 'authenticated');

select tests.value_is($$select public.is_admin()::text$$, 'true', 'is_admin() is true for mum');
select tests.count_is($$select 1 from public.products$$, 4, 'sees all 4 products incl. hidden');
select tests.count_is($$select 1 from public.product_images$$, 6, 'sees all 6 images incl. hidden product');
select tests.throws($$select * from public.admins$$, '42501', 'even admins cannot read admins via the API');

select tests.lives($$insert into public.products (id, name, slug, type, price_pln, vinted_url) values
                     ('10000000-0000-4000-a000-000000000010', 'Nowa czapka', 'nowa-czapka', 'hat', '89.99', 'https://www.vinted.pl/items/10')$$,
                   'can insert a product');
select tests.value_is($$select status from public.products where id = '10000000-0000-4000-a000-000000000010'$$, 'available', 'status defaults to available');
select tests.affects($$update public.products set price_pln = 95 where id = '10000000-0000-4000-a000-000000000010'$$, 1, 'can change a price');
select tests.affects($$update public.products set name = 'Czapka ukryta 2' where id = '10000000-0000-4000-a000-000000000004'$$, 1, 'can edit a hidden product');
select tests.lives($$insert into public.product_images (product_id, storage_path, sort_order) values
                     ('10000000-0000-4000-a000-000000000010', 'products/30000000-0000-4000-a000-000000000010.webp', 0)$$,
                   'can insert an image row');
select tests.affects($$update public.product_images set alt_text = 'Nowa czapka z boku' where storage_path = 'products/30000000-0000-4000-a000-000000000010.webp'$$, 1,
                     'can update an image row');

-- Storage as admin
select tests.lives($$insert into storage.objects (bucket_id, name, owner) values ('product-images', 'products/30000000-0000-4000-a000-000000000010.webp', '00000000-0000-4000-a000-00000000000a')$$,
                   'storage: can upload products/<uuid>.webp');
select tests.lives($$insert into storage.objects (bucket_id, name) values ('product-images', 'products/30000000-0000-4000-a000-000000000011.jpg')$$,
                   'storage: can upload products/<uuid>.jpg');
select tests.lives($$insert into storage.objects (bucket_id, name) values ('product-images', 'products/30000000-0000-4000-a000-000000000012.png')$$,
                   'storage: can upload products/<uuid>.png');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'products/30000000-0000-4000-a000-000000000013.exe')$$,
                    '42501', 'storage: cannot upload .exe');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'products/30000000-0000-4000-a000-000000000014.svg')$$,
                    '42501', 'storage: cannot upload .svg');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'products/30000000-0000-4000-a000-000000000015.webp.html')$$,
                    '42501', 'storage: cannot upload double extension .webp.html');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'products/30000000-0000-4000-a000-000000000016.WEBP')$$,
                    '42501', 'storage: cannot upload upper-case extension');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'other/30000000-0000-4000-a000-000000000017.webp')$$,
                    '42501', 'storage: cannot upload outside products/ folder');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', '30000000-0000-4000-a000-000000000018.webp')$$,
                    '42501', 'storage: cannot upload to bucket root');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'products/sub/30000000-0000-4000-a000-000000000019.webp')$$,
                    '42501', 'storage: cannot upload into a sub-folder');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'products/../30000000-0000-4000-a000-000000000020.webp')$$,
                    '42501', 'storage: cannot upload with ../');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('product-images', 'products/my holiday photo.webp')$$,
                    '42501', 'storage: cannot upload a non-random file name');
select tests.throws($$insert into storage.objects (bucket_id, name) values ('avatars', 'products/30000000-0000-4000-a000-000000000021.webp')$$,
                    '42501', 'storage: cannot upload into another bucket');
select tests.count_is($$select 1 from storage.objects where bucket_id = 'product-images'$$, 4, 'storage: can list objects in products/');
select tests.throws($$update storage.objects set name = 'other/30000000-0000-4000-a000-000000000010.webp' where name = 'products/30000000-0000-4000-a000-000000000010.webp'$$,
                    '42501', 'storage: cannot move a file out of products/');
select tests.affects($$delete from storage.objects where name = 'products/30000000-0000-4000-a000-000000000012.png'$$, 1, 'storage: can delete a file');

-- Delete cascades to image rows
select tests.affects($$delete from public.products where id = '10000000-0000-4000-a000-000000000010'$$, 1, 'can delete a product');
select tests.count_is($$select 1 from public.product_images where product_id = '10000000-0000-4000-a000-000000000010'$$, 0,
                      'deleting a product deletes its image rows (cascade)');

-- =============================================================================
-- E. Constraints (as admin, so only the constraints can stop these)
-- =============================================================================
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('Zero', 'zero', 0, 'https://www.vinted.pl/items/x')$$,
                    '23514', 'rejects price 0');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('Minus', 'minus', -5, 'https://www.vinted.pl/items/x')$$,
                    '23514', 'rejects negative price');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('Duza', 'duza', 100000, 'https://www.vinted.pl/items/x')$$,
                    '23514', 'rejects price >= 100000');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('Http', 'http', 10, 'http://www.vinted.pl/items/x')$$,
                    '23514', 'rejects non-https Vinted URL');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('Js', 'js', 10, 'javascript:alert(1)')$$,
                    '23514', 'rejects javascript: URL');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('Space', 'space', 10, 'https://www.vinted.pl/items/x y')$$,
                    '23514', 'rejects URL with whitespace');
select tests.throws(format($$insert into public.products (name, slug, price_pln, vinted_url) values ('Long', 'long', 10, %L)$$,
                           'https://www.vinted.pl/' || repeat('a', 480)),
                    '23514', 'rejects URL longer than 500');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url, status) values ('Bad', 'bad-status', 10, 'https://www.vinted.pl/items/x', 'deleted')$$,
                    '23514', 'rejects unknown status');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url, type) values ('Bad', 'bad-type', 10, 'https://www.vinted.pl/items/x', 'sock')$$,
                    '23514', 'rejects unknown type');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('A', 'a', 10, 'https://www.vinted.pl/items/x')$$,
                    '23514', 'rejects 1-character name');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('   A   ', 'a2', 10, 'https://www.vinted.pl/items/x')$$,
                    '23514', 'rejects name that is 1 char after trimming');
select tests.throws(format($$insert into public.products (name, slug, price_pln, vinted_url) values (%L, 'long-name', 10, 'https://www.vinted.pl/items/x')$$, repeat('x', 81)),
                    '23514', 'rejects 81-character name');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('Slug', 'Bad Slug', 10, 'https://www.vinted.pl/items/x')$$,
                    '23514', 'rejects slug with spaces/capitals');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('Slug', 'czapka--x', 10, 'https://www.vinted.pl/items/x')$$,
                    '23514', 'rejects slug with double dash');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url) values ('Dup', 'czapka-morska', 10, 'https://www.vinted.pl/items/x')$$,
                    '23505', 'rejects duplicate slug');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url, hours) values ('Hours', 'hours-0', 10, 'https://www.vinted.pl/items/x', 0)$$,
                    '23514', 'rejects hours = 0');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url, hours) values ('Hours', 'hours-501', 10, 'https://www.vinted.pl/items/x', 501)$$,
                    '23514', 'rejects hours > 500');
select tests.throws(format($$insert into public.products (name, slug, price_pln, vinted_url, description) values ('Desc', 'desc', 10, 'https://www.vinted.pl/items/x', %L)$$, repeat('x', 601)),
                    '23514', 'rejects description > 600 chars');
select tests.throws(format($$insert into public.products (name, slug, price_pln, vinted_url, colour) values ('Col', 'col', 10, 'https://www.vinted.pl/items/x', %L)$$, repeat('x', 41)),
                    '23514', 'rejects colour > 40 chars');
select tests.throws($$insert into public.products (name, slug, price_pln, vinted_url, status, status_before_hidden) values ('Sbh', 'sbh', 10, 'https://www.vinted.pl/items/x', 'hidden', 'hidden')$$,
                    '23514', 'rejects status_before_hidden = hidden');

-- Price precision: numeric(10,2) rounds, so the app must send a decimal string
select tests.lives($$insert into public.products (id, name, slug, price_pln, vinted_url) values ('10000000-0000-4000-a000-000000000020', 'Grosze', 'grosze', '10.005', 'https://www.vinted.pl/items/x')$$,
                   'accepts a decimal string price');
select tests.value_is($$select price_pln::text from public.products where id = '10000000-0000-4000-a000-000000000020'$$, '10.01', 'price stored with exactly 2 decimals');

-- Script in a name is stored as plain text (the site escapes it when rendering;
-- the app never uses dangerouslySetInnerHTML for product data).
select tests.lives($$insert into public.products (id, name, slug, price_pln, vinted_url) values ('10000000-0000-4000-a000-000000000021', '<script>alert(1)</script>', 'script-name', 10, 'https://www.vinted.pl/items/x')$$,
                   'name containing <script> is accepted as plain text');
select tests.value_is($$select name from public.products where id = '10000000-0000-4000-a000-000000000021'$$, '<script>alert(1)</script>',
                      'name with <script> stored byte-for-byte (escaped at render time)');

-- Images
select tests.throws($$insert into public.product_images (product_id, storage_path) values ('10000000-0000-4000-a000-000000000020', '../x')$$,
                    '23514', 'rejects storage_path ../x');
select tests.throws($$insert into public.product_images (product_id, storage_path) values ('10000000-0000-4000-a000-000000000020', 'products/x.svg')$$,
                    '23514', 'rejects storage_path products/x.svg');
select tests.throws($$insert into public.product_images (product_id, storage_path) values ('10000000-0000-4000-a000-000000000020', 'products/../30000000-0000-4000-a000-000000000030.webp')$$,
                    '23514', 'rejects storage_path with ../ inside');
select tests.throws($$insert into public.product_images (product_id, storage_path) values ('10000000-0000-4000-a000-000000000020', 'products/30000000-0000-4000-a000-000000000030.svg')$$,
                    '23514', 'rejects storage_path <uuid>.svg');
select tests.throws($$insert into public.product_images (product_id, storage_path) values ('10000000-0000-4000-a000-000000000020', 'https://evil.example/x.webp')$$,
                    '23514', 'rejects storage_path that is a URL');
select tests.throws($$insert into public.product_images (product_id, storage_path, sort_order) values ('10000000-0000-4000-a000-000000000020', 'products/30000000-0000-4000-a000-000000000031.webp', 3)$$,
                    '23514', 'rejects image sort_order 3');
select tests.throws($$insert into public.product_images (product_id, storage_path) values ('10000000-0000-4000-a000-000000000020', 'products/20000000-0000-4000-a000-000000000001.webp')$$,
                    '23505', 'rejects duplicate storage_path');
select tests.throws(format($$insert into public.product_images (product_id, storage_path, alt_text) values ('10000000-0000-4000-a000-000000000020', 'products/30000000-0000-4000-a000-000000000032.webp', %L)$$, repeat('x', 201)),
                    '23514', 'rejects alt_text > 200 chars');
select tests.lives($$insert into public.product_images (product_id, storage_path, sort_order) values
                     ('10000000-0000-4000-a000-000000000020', 'products/30000000-0000-4000-a000-000000000041.webp', 0),
                     ('10000000-0000-4000-a000-000000000020', 'products/30000000-0000-4000-a000-000000000042.jpg', 1),
                     ('10000000-0000-4000-a000-000000000020', 'products/30000000-0000-4000-a000-000000000043.png', 2)$$,
                   'accepts 3 images for one product');
select tests.throws($$insert into public.product_images (product_id, storage_path, sort_order) values ('10000000-0000-4000-a000-000000000020', 'products/30000000-0000-4000-a000-000000000044.webp', 2)$$,
                    '23514', 'rejects a 4th image');
select tests.throws($$insert into public.product_images (product_id, storage_path, sort_order) values
                      ('10000000-0000-4000-a000-000000000021', 'products/30000000-0000-4000-a000-000000000051.webp', 0),
                      ('10000000-0000-4000-a000-000000000021', 'products/30000000-0000-4000-a000-000000000052.webp', 1),
                      ('10000000-0000-4000-a000-000000000021', 'products/30000000-0000-4000-a000-000000000053.webp', 2),
                      ('10000000-0000-4000-a000-000000000021', 'products/30000000-0000-4000-a000-000000000054.webp', 2)$$,
                    '23514', 'rejects 4 images inserted in one statement');
select tests.throws($$update public.product_images set product_id = '10000000-0000-4000-a000-000000000020' where storage_path = 'products/20000000-0000-4000-a000-000000000003.png'$$,
                    '23514', 'rejects moving an image onto a product that already has 3');
select tests.affects($$update public.product_images set sort_order = 0 where storage_path = 'products/30000000-0000-4000-a000-000000000043.png'$$, 1,
                     'reordering images of a full product still works');

-- =============================================================================
-- F. Triggers
-- =============================================================================
select tests.lives($$insert into public.products (id, name, slug, price_pln, vinted_url, created_at, updated_at) values
                     ('10000000-0000-4000-a000-000000000030', 'Trigger', 'trigger', 10, 'https://www.vinted.pl/items/x', '2020-01-01', '2020-01-01')$$,
                   'insert product for trigger tests');
select tests.value_is($$select (sold_at is null)::text from public.products where id = '10000000-0000-4000-a000-000000000030'$$, 'true', 'available product has no sold_at');
select tests.affects($$update public.products set status = 'sold' where id = '10000000-0000-4000-a000-000000000030'$$, 1, 'mark as sold');
select tests.value_is($$select (sold_at is not null and sold_at > now() - interval '1 minute')::text from public.products where id = '10000000-0000-4000-a000-000000000030'$$,
                      'true', 'sold_at set automatically when status becomes sold');
select tests.value_is($$select (updated_at > '2020-01-02')::text from public.products where id = '10000000-0000-4000-a000-000000000030'$$, 'true', 'updated_at bumped on update');
select tests.affects($$update public.products set created_at = now() where id = '10000000-0000-4000-a000-000000000030'$$, 1, 'attempt to change created_at');
select tests.value_is($$select created_at::date::text from public.products where id = '10000000-0000-4000-a000-000000000030'$$, '2020-01-01', 'created_at cannot be changed');

update public.products set sold_at = '2021-06-01' where id = '10000000-0000-4000-a000-000000000030';
select tests.affects($$update public.products set status = 'hidden' where id = '10000000-0000-4000-a000-000000000030'$$, 1, 'hide a sold product');
select tests.value_is($$select status_before_hidden || '|' || sold_at::date from public.products where id = '10000000-0000-4000-a000-000000000030'$$,
                      'sold|2021-06-01', 'hiding remembers status_before_hidden=sold and keeps sold_at');
select tests.affects($$update public.products set status = status_before_hidden where id = '10000000-0000-4000-a000-000000000030'$$, 1, 'show again (restore previous status)');
select tests.value_is($$select status || '|' || coalesce(status_before_hidden, 'null') || '|' || sold_at::date from public.products where id = '10000000-0000-4000-a000-000000000030'$$,
                      'sold|null|2021-06-01', 'un-hiding restores sold, clears status_before_hidden, keeps sold_at');
select tests.affects($$update public.products set status = 'available' where id = '10000000-0000-4000-a000-000000000030'$$, 1, 'Przywróć: sold -> available');
select tests.value_is($$select (sold_at is null)::text from public.products where id = '10000000-0000-4000-a000-000000000030'$$, 'true', 'sold_at cleared when back to available');
select tests.affects($$update public.products set status = 'sold' where id = '10000000-0000-4000-a000-000000000030'$$, 1, 'sold again');
select tests.affects($$update public.products set status = 'custom' where id = '10000000-0000-4000-a000-000000000030'$$, 1, 'sold -> custom');
select tests.value_is($$select (sold_at is null)::text from public.products where id = '10000000-0000-4000-a000-000000000030'$$, 'true', 'sold_at cleared when changed to custom');
select tests.affects($$update public.products set status = 'hidden' where id = '10000000-0000-4000-a000-000000000030'$$, 1, 'hide a custom product');
select tests.value_is($$select status_before_hidden from public.products where id = '10000000-0000-4000-a000-000000000030'$$, 'custom', 'status_before_hidden=custom');
select tests.lives($$insert into public.products (id, name, slug, price_pln, vinted_url, status) values ('10000000-0000-4000-a000-000000000031', 'Sold new', 'sold-new', 10, 'https://www.vinted.pl/items/x', 'sold')$$,
                   'insert directly as sold');
select tests.value_is($$select (sold_at is not null)::text from public.products where id = '10000000-0000-4000-a000-000000000031'$$, 'true', 'sold_at set when inserted as sold');
select tests.lives($$insert into public.products (id, name, slug, price_pln, vinted_url, status, status_before_hidden) values ('10000000-0000-4000-a000-000000000032', 'Avail', 'avail-sbh', 10, 'https://www.vinted.pl/items/x', 'available', 'sold')$$,
                   'insert available with stray status_before_hidden');
select tests.value_is($$select coalesce(status_before_hidden, 'null') from public.products where id = '10000000-0000-4000-a000-000000000032'$$, 'null', 'status_before_hidden forced null when not hidden');

reset role;

-- =============================================================================
-- H. replace_product_images RPC (atomic photo sync)
-- =============================================================================
select set_config('tests.who', 'owner', false);
insert into public.products (id, name, slug, type, price_pln, vinted_url) values
  ('10000000-0000-4000-a000-000000000050', 'Czapka RPC', 'czapka-rpc', 'hat', '99.00', 'https://www.vinted.pl/items/50');
set role anon;
select tests.login('anon', null, 'anon');
select tests.throws($$select public.replace_product_images('10000000-0000-4000-a000-000000000050', '[]'::jsonb)$$, '42501', 'rpc: anon cannot call replace_product_images');
reset role;
set role authenticated;
select tests.login('user', '00000000-0000-4000-a000-00000000000b', 'authenticated');
select tests.throws($$select public.replace_product_images('10000000-0000-4000-a000-000000000050', '[]'::jsonb)$$, '42501', 'rpc: non-admin cannot replace images');
reset role;
set role authenticated;
select tests.login('admin', '00000000-0000-4000-a000-00000000000a', 'authenticated');
select tests.lives($$select public.replace_product_images('10000000-0000-4000-a000-000000000050',
  '[{"storage_path":"products/30000000-0000-4000-a000-000000000021.webp","alt_text":"Główne"},{"storage_path":"products/30000000-0000-4000-a000-000000000022.webp"}]'::jsonb)$$,
  'rpc: admin replaces images');
select tests.value_is($$select string_agg(storage_path || ':' || sort_order, ',' order by sort_order) from public.product_images where product_id = '10000000-0000-4000-a000-000000000050'$$,
  'products/30000000-0000-4000-a000-000000000021.webp:0,products/30000000-0000-4000-a000-000000000022.webp:1', 'rpc: rows replaced in the given order');
select tests.throws($$select public.replace_product_images('10000000-0000-4000-a000-000000000050',
  '[{"storage_path":"products/30000000-0000-4000-a000-000000000031.webp"},{"storage_path":"../evil.svg"}]'::jsonb)$$, '23514', 'rpc: bad path rejected');
select tests.value_is($$select count(*)::text from public.product_images where product_id = '10000000-0000-4000-a000-000000000050'$$, '2',
  'rpc: failed call left the old photos untouched (atomic)');
select tests.throws($$select public.replace_product_images('10000000-0000-4000-a000-000000000050',
  '[{"storage_path":"products/30000000-0000-4000-a000-000000000041.webp"},{"storage_path":"products/30000000-0000-4000-a000-000000000042.webp"},{"storage_path":"products/30000000-0000-4000-a000-000000000043.webp"},{"storage_path":"products/30000000-0000-4000-a000-000000000044.webp"}]'::jsonb)$$,
  '23514', 'rpc: more than 3 images rejected');
reset role;

-- =============================================================================
-- G. Removing an admin takes effect immediately
-- =============================================================================
select set_config('tests.who', 'owner', false);
delete from public.admins where user_id = '00000000-0000-4000-a000-00000000000a';
set role authenticated;
select tests.login('ex-admin', '00000000-0000-4000-a000-00000000000a', 'authenticated');
select tests.value_is($$select public.is_admin()::text$$, 'false', 'removed admin: is_admin() false');
select tests.count_is($$select 1 from public.products where status = 'hidden'$$, 0, 'removed admin: cannot see hidden');
select tests.blocked($$update public.products set price_pln = 1$$, 'removed admin: cannot update');
reset role;
select set_config('tests.who', 'owner', false);
insert into public.admins (user_id) values ('00000000-0000-4000-a000-00000000000a');

-- Deleting the auth user removes them from admins (ON DELETE CASCADE)
insert into auth.users (id, email) values ('00000000-0000-4000-a000-00000000000c', 'tmp@example.com');
insert into public.admins (user_id) values ('00000000-0000-4000-a000-00000000000c');
delete from auth.users where id = '00000000-0000-4000-a000-00000000000c';
select tests.value_is($$select count(*)::text from public.admins where user_id = '00000000-0000-4000-a000-00000000000c'$$, '0', 'deleting an auth user removes them from admins');

-- =============================================================================
-- Summary
-- =============================================================================
\o
\set QUIET 0
\echo
\echo '==================== RLS TEST RESULTS ===================='
\pset footer off
select n as "#", as_role as "as", case when ok then 'PASS' else 'FAIL' end as result, name as test,
       case when ok then '' else detail end as "why it failed"
from tests.results order by n;

select count(*) filter (where ok)     as passed,
       count(*) filter (where not ok) as failed,
       count(*)                       as total
from tests.results;

\set QUIET 1
do $$
declare
  failed int;
begin
  select count(*) into failed from tests.results where not ok;
  if failed > 0 then
    raise exception '% RLS test(s) FAILED', failed;
  end if;
  raise notice 'ALL RLS TESTS PASSED';
end $$;
