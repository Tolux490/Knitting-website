-- =============================================================================
-- Knitting shop: initial schema, Row Level Security and storage policies.
--
-- Run once in the Supabase dashboard (SQL Editor -> New query -> paste -> Run)
-- or with the CLI: `supabase db push`.
-- The script is written to be safe to run again (idempotent where practical):
-- tables use IF NOT EXISTS, functions use CREATE OR REPLACE, triggers and
-- policies are dropped and re-created.
--
-- Security model in one paragraph:
--   * Visitors (role `anon`) and logged-in non-admins (role `authenticated`)
--     can only READ products that are not hidden, and their photos.
--   * Only people listed in public.admins (mum and Antoni) can write.
--   * public.admins itself cannot be read or written through the API at all;
--     you add admins by hand in the SQL editor (see supabase/seed-admins.sql).
--   * Photos live in the public bucket `product-images` under `products/`.
--     Anyone can download a photo by its public URL, but nobody except admins
--     can upload, change, delete or even list files.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Admins
-- -----------------------------------------------------------------------------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- RLS on and NO policies: nobody can read or write this table through the API.
-- Only the database owner (SQL editor) and the is_admin() function below can.
alter table public.admins enable row level security;
revoke all on table public.admins from anon, authenticated;

-- is_admin(): "is the person making this request one of the admins?"
-- SECURITY DEFINER so it can look inside public.admins even though callers
-- cannot. Empty search_path so nobody can hijack it with a look-alike table.
-- Returns false for anonymous visitors (auth.uid() is null).
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admins a
    where a.user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 2. Products
-- -----------------------------------------------------------------------------
create table if not exists public.products (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null
                         constraint products_name_len check (char_length(btrim(name)) between 2 and 80),
  slug                 text not null
                         constraint products_slug_key unique
                         constraint products_slug_format check (
                           slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 100
                         ),
  type                 text not null default 'hat'
                         constraint products_type_check check (type in ('hat', 'scarf', 'set')),
  price_pln            numeric(10, 2) not null
                         constraint products_price_range check (price_pln > 0 and price_pln < 100000),
  vinted_url           text not null
                         constraint products_vinted_url_format check (
                           vinted_url ~ '^https://\S+$' and char_length(vinted_url) <= 500
                         ),
  status               text not null default 'available'
                         constraint products_status_check check (status in ('available', 'custom', 'sold', 'hidden')),
  -- What the status was before mum pressed "Ukryj", so "Pokaż" can restore it.
  status_before_hidden text null
                         constraint products_status_before_hidden_check check (
                           status_before_hidden in ('available', 'custom', 'sold')
                         ),
  yarn                 text null constraint products_yarn_len        check (char_length(yarn) <= 120),
  size                 text null constraint products_size_len        check (char_length(size) <= 60),
  colour               text null constraint products_colour_len      check (char_length(colour) <= 40),
  description          text null constraint products_description_len check (char_length(description) <= 600),
  hours                numeric(5, 1) null
                         constraint products_hours_range check (hours > 0 and hours <= 500),
  sort_order           integer not null default 0,
  sold_at              timestamptz null,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);

create index if not exists products_status_sort_idx on public.products (status, sort_order);

-- Keep updated_at fresh and created_at immutable on every update.
create or replace function public.products_touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  new.created_at := old.created_at;
  return new;
end;
$$;

drop trigger if exists products_touch_updated_at on public.products;
create trigger products_touch_updated_at
  before update on public.products
  for each row execute function public.products_touch_updated_at();

-- Status bookkeeping:
--   * becomes 'sold' (and sold_at is empty)  -> sold_at = now()
--   * becomes 'available' or 'custom'        -> sold_at cleared
--   * 'hidden' keeps sold_at as it was (hiding a sold item and showing it
--     again does not reset its "sold N days ago" clock)
--   * becomes 'hidden' and status_before_hidden is empty -> remember old status
--   * leaves 'hidden'                        -> status_before_hidden cleared
create or replace function public.products_status_bookkeeping()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'sold' then
    if new.sold_at is null then
      new.sold_at := now();
    end if;
  elsif new.status in ('available', 'custom') then
    new.sold_at := null;
  end if;

  if new.status = 'hidden' then
    if new.status_before_hidden is null and tg_op = 'UPDATE' and old.status <> 'hidden' then
      new.status_before_hidden := old.status;
    end if;
  else
    new.status_before_hidden := null;
  end if;

  return new;
end;
$$;

drop trigger if exists products_status_bookkeeping on public.products;
create trigger products_status_bookkeeping
  before insert or update on public.products
  for each row execute function public.products_status_bookkeeping();

-- -----------------------------------------------------------------------------
-- 3. Product images (max 3 per product)
-- -----------------------------------------------------------------------------
create table if not exists public.product_images (
  id           uuid primary key default gen_random_uuid(),
  product_id   uuid not null references public.products (id) on delete cascade,
  -- Always "products/<random uuid>.<webp|jpg|png>": no user-chosen file names,
  -- no "../", no SVG (SVG can carry scripts).
  storage_path text not null
                 constraint product_images_storage_path_key unique
                 constraint product_images_storage_path_format check (
                   storage_path ~ '^products/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$'
                 ),
  alt_text     text null constraint product_images_alt_len check (char_length(alt_text) <= 200),
  sort_order   smallint not null default 0
                 constraint product_images_sort_range check (sort_order between 0 and 2),
  created_at   timestamptz not null default now()
);

create index if not exists product_images_product_id_idx on public.product_images (product_id);

-- Refuse a 4th photo for the same product. Locks the parent product row so two
-- uploads at the same moment cannot both slip through.
create or replace function public.product_images_max_three()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing integer;
begin
  if tg_op = 'UPDATE' and new.product_id = old.product_id then
    return new;
  end if;

  perform 1 from public.products p where p.id = new.product_id for update;

  select count(*) into existing
  from public.product_images i
  where i.product_id = new.product_id
    and i.id <> new.id;

  if existing >= 3 then
    raise exception 'A product can have at most 3 images'
      using errcode = 'check_violation',
            hint = 'Delete a photo before adding another one.';
  end if;

  return new;
end;
$$;

drop trigger if exists product_images_max_three on public.product_images;
create trigger product_images_max_three
  before insert or update of product_id on public.product_images
  for each row execute function public.product_images_max_three();

-- Trigger functions are never called directly.
revoke all on function public.products_touch_updated_at()   from public, anon, authenticated;
revoke all on function public.products_status_bookkeeping() from public, anon, authenticated;
revoke all on function public.product_images_max_three()    from public, anon, authenticated;

-- -----------------------------------------------------------------------------
-- 4. Table privileges (defense in depth; RLS below is the real gate)
-- -----------------------------------------------------------------------------
-- Visitors: read only. Even if a policy were ever wrong, anon has no write
-- privilege at all on these tables.
revoke all on table public.products, public.product_images from anon;
grant select on table public.products, public.product_images to anon;

-- Logged-in users: may attempt reads and writes; RLS decides (admins only).
revoke all on table public.products, public.product_images from authenticated;
grant select, insert, update, delete on table public.products, public.product_images to authenticated;

-- -----------------------------------------------------------------------------
-- 5. Row Level Security policies
-- -----------------------------------------------------------------------------
alter table public.products       enable row level security;
alter table public.product_images enable row level security;

-- PRODUCTS ---------------------------------------------------------------------
drop policy if exists "products: public reads non-hidden" on public.products;
drop policy if exists "products: admins insert"           on public.products;
drop policy if exists "products: admins update"           on public.products;
drop policy if exists "products: admins delete"           on public.products;

-- Everyone can see products that are not hidden. Admins also see hidden ones.
create policy "products: public reads non-hidden"
  on public.products for select
  to anon, authenticated
  using (status <> 'hidden' or (select public.is_admin()));

-- Only admins can add a product.
create policy "products: admins insert"
  on public.products for insert
  to authenticated
  with check ((select public.is_admin()));

-- Only admins can change a product (and the changed row must still be theirs
-- to manage, i.e. the user must still be an admin).
create policy "products: admins update"
  on public.products for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

-- Only admins can delete a product (its photos rows go with it: ON DELETE CASCADE).
create policy "products: admins delete"
  on public.products for delete
  to authenticated
  using ((select public.is_admin()));

-- PRODUCT IMAGES ---------------------------------------------------------------
drop policy if exists "product_images: read if product visible" on public.product_images;
drop policy if exists "product_images: admins insert"           on public.product_images;
drop policy if exists "product_images: admins update"           on public.product_images;
drop policy if exists "product_images: admins delete"           on public.product_images;

-- You can see a photo row only if you can see its product: photos of hidden
-- products are invisible to visitors (admins see everything).
create policy "product_images: read if product visible"
  on public.product_images for select
  to anon, authenticated
  using (
    exists (
      select 1
      from public.products p
      where p.id = product_images.product_id
        and (p.status <> 'hidden' or (select public.is_admin()))
    )
  );

-- Only admins can add, change or delete photo rows.
create policy "product_images: admins insert"
  on public.product_images for insert
  to authenticated
  with check ((select public.is_admin()));

create policy "product_images: admins update"
  on public.product_images for update
  to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy "product_images: admins delete"
  on public.product_images for delete
  to authenticated
  using ((select public.is_admin()));

-- -----------------------------------------------------------------------------
-- 6. Storage: bucket `product-images`
-- -----------------------------------------------------------------------------
-- Public bucket: a photo can be downloaded by anyone who has its public URL
-- (that is how the shop shows photos). Public does NOT mean listable or
-- writable; that is controlled by the policies below. Max 5 MB, images only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
  set public             = excluded.public,
      file_size_limit    = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product-images: admins upload"  on storage.objects;
drop policy if exists "product-images: admins update"  on storage.objects;
drop policy if exists "product-images: admins delete"  on storage.objects;
drop policy if exists "product-images: admins list"    on storage.objects;

-- Admins may upload only into bucket `product-images`, only directly inside the
-- `products/` folder, only files named <uuid>.webp / .jpg / .png.
create policy "product-images: admins upload"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and storage.extension(name) in ('webp', 'jpg', 'png')
    and name ~ '^products/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$'
    and (select public.is_admin())
  );

-- Admins may overwrite/rename files, but the result must obey the same rules.
create policy "product-images: admins update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (select public.is_admin())
  )
  with check (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and storage.extension(name) in ('webp', 'jpg', 'png')
    and name ~ '^products/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(webp|jpg|png)$'
    and (select public.is_admin())
  );

-- Admins may delete photos in products/ (e.g. when a product is deleted).
create policy "product-images: admins delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (select public.is_admin())
  );

-- Admins may list/read file records in products/ (needed to list and remove).
-- There is deliberately NO policy for anon: visitors cannot list the bucket;
-- they can only fetch a photo whose exact public URL the site gives them.
create policy "product-images: admins list"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'product-images'
    and (storage.foldername(name))[1] = 'products'
    and (select public.is_admin())
  );

-- ---------------------------------------------------------------------------
-- replace_product_images: swap all photo rows of one product in ONE transaction.
-- The admin form saves photos as "these paths, in this order". Doing delete +
-- insert as two API calls could leave a product without photos if the second
-- call failed; inside one function call it is all-or-nothing.
-- SECURITY INVOKER: RLS still applies, so only admins can change anything.
-- ---------------------------------------------------------------------------
create or replace function public.replace_product_images(p_product_id uuid, p_images jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if jsonb_typeof(p_images) <> 'array' or jsonb_array_length(p_images) > 3 then
    raise exception 'images must be an array of at most 3' using errcode = '23514';
  end if;

  delete from public.product_images where product_id = p_product_id;

  insert into public.product_images (product_id, storage_path, alt_text, sort_order)
  select p_product_id,
         img ->> 'storage_path',
         nullif(img ->> 'alt_text', ''),
         (ord - 1)::smallint
  from jsonb_array_elements(p_images) with ordinality as t(img, ord);
end;
$$;

revoke all on function public.replace_product_images(uuid, jsonb) from public, anon;
grant execute on function public.replace_product_images(uuid, jsonb) to authenticated;
