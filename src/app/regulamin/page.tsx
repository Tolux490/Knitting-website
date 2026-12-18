import type { Metadata } from "next";
import {
  ConfigValue,
  ContactList,
  Fill,
  LegalList,
  LegalPage,
  LegalSection,
} from "@/components/legal/LegalPage";
import { siteConfig } from "@/config/site";
import { socialMetadata } from "@/lib/seo";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/*
 * REGULAMIN: a plain-language TEMPLATE. The website is not a shop: buying,
 * paying, shipping, returns all happen on Vinted under Vinted's terms.
 * No refund policy is invented here; consumer-law questions are left as
 * visible placeholders for mum / Antoni to confirm (ideally with a lawyer).
 */

const title = "Regulamin";
const description = `Zasady strony ${siteConfig.shopName}: rzeczy robione ręcznie, zakup i płatność przez Vinted, zamówienia na kolor i rozmiar.`;

export function generateMetadata(): Metadata {
  return {
    title,
    description,
    alternates: { canonical: "/regulamin" },
    ...socialMetadata({ title, description, path: "/regulamin" }),
    // Demo mode: the whole site stays out of search results.
    robots: isSupabaseConfigured() ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default function TermsPage() {
  return (
    <LegalPage
      kicker="prosto i uczciwie"
      title={title}
      intro={
        <p>
          Ta strona pokazuje czapki i szaliki, które robię ręcznie. Nie jest sklepem: niczego tu nie kupujesz i
          za nic tu nie płacisz. Każdą rzecz kupuje się na Vinted. Poniżej zasady, krótko.
        </p>
      }
      placeholders={[
        "imię i nazwisko sprzedającej i adres do korespondencji",
        "dane kontaktowe (e-mail, Instagram, profil na Vinted)",
        "prawa konsumenta: czy sprzedaż ma charakter prywatny, czy jest działalnością gospodarczą",
        "data ostatniej aktualizacji",
      ]}
    >
      <LegalSection id="czym-jest-strona" number="1." title="Czym jest ta strona">
        <p>
          Strona {siteConfig.shopName} pokazuje czapki i szaliki zrobione ręcznie na drutach przez{" "}
          <ConfigValue value={siteConfig.legal.ownerName} fallback="[imię i nazwisko sprzedającej]" />, adres do
          korespondencji: <ConfigValue value={siteConfig.legal.address} fallback="[adres do korespondencji]" />.
        </p>
        <p>
          Strona nie jest sklepem internetowym. Nie można na niej złożyć zamówienia z płatnością, założyć konta ani
          zapłacić.
        </p>
      </LegalSection>

      <LegalSection id="zakup" number="2." title="Zakup i płatność przez Vinted">
        <p>
          Każda dostępna rzecz ma przycisk „Kup na Vinted”, który otwiera jej ogłoszenie w serwisie Vinted. Zakup,
          płatność, wysyłka i ochrona kupującego odbywają się w Vinted, na zasadach regulaminu Vinted.
        </p>
        <p>
          Wiążąca jest cena w ogłoszeniu na Vinted. Jeśli cena na tej stronie jest inna (na przykład strona nie zdążyła
          się odświeżyć), obowiązuje ta z Vinted.
        </p>
      </LegalSection>

      <LegalSection id="reczna-robota" number="3." title="Rzeczy robione ręcznie">
        <LegalList>
          <li>Każda rzecz powstaje ręcznie, jedna sztuka naraz. Żadne dwie nie są identyczne.</li>
          <li>
            Drobne różnice w oczkach są normalne. To znak, że rzecz zrobił człowiek, a nie maszyna.
          </li>
          <li>
            Kolor na zdjęciu może się trochę różnić od prawdziwego, zależnie od światła i ekranu. Jeśli kolor jest dla
            Ciebie ważny, napisz przed zakupem, a opiszę go dokładniej.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection id="zamowienia-na-kolor" number="4." title="Zamówienia na kolor i rozmiar">
        <p>Jeśli chcesz rzecz w innym kolorze lub rozmiarze:</p>
        <LegalList ordered>
          <li>Napisz, czego szukasz: przez formularz na stronie, e-mailem albo na Instagramie.</li>
          <li>Odpowiem, czy da się to zrobić, i potwierdzę cenę oraz przybliżony czas wykonania.</li>
          <li>Gdy rzecz będzie gotowa, wystawię ją na Vinted dla Ciebie i wyślę Ci link.</li>
          <li>Kupujesz ją na Vinted, tak jak każdą inną rzecz.</li>
        </LegalList>
        <p>Na etapie rozmowy nic nie płacisz. Płacisz dopiero przy zakupie na Vinted.</p>
      </LegalSection>

      <LegalSection id="zwroty" number="5." title="Zwroty i reklamacje">
        <p>
          Zwroty i reklamacje rozpatruję według zasad Vinted i ochrony kupującego Vinted. Jeśli coś jest nie tak,
          zgłoś to najpierw w Vinted, w swoim zamówieniu, w terminie, który przewiduje Vinted. Możesz też napisać do
          mnie, chętnie pomogę.
        </p>
        <p>
          <Fill>
            [do potwierdzenia: prawa konsumenta wynikające z polskiego prawa — sprawdzić, czy sprzedaż ma charakter
            prywatny czy działalności gospodarczej]
          </Fill>
        </p>
      </LegalSection>

      <LegalSection id="dane-kontaktowe" number="6." title="Kontakt">
        <ContactList />
      </LegalSection>

      <LegalSection id="prawa-autorskie" number="7." title="Zdjęcia i rysunki">
        <p>
          Zdjęcia, rysunki i teksty na tej stronie są moje i mojej rodziny. Proszę, nie kopiuj ich bez pytania.
        </p>
      </LegalSection>

      <LegalSection id="zmiany" number="8." title="Zmiany regulaminu">
        <p>
          Mogę zmienić ten regulamin, na przykład gdy zmieni się sposób sprzedaży. Nowa wersja obowiązuje od dnia
          opublikowania jej na tej stronie, z nową datą na górze. Zakupy zrobione wcześniej na Vinted rozliczam według
          zasad z dnia zakupu.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
