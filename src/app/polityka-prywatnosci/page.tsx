import type { Metadata } from "next";
import {
  ConfigValue,
  ContactEmail,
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
 * POLITYKA PRYWATNOŚCI: a plain-language TEMPLATE. Everything unknown is a
 * visible <Fill> placeholder. Do not publish before mum / Antoni have filled
 * them in and checked the text (ideally with a lawyer).
 */

const title = "Polityka prywatności";
const description = `Jakie dane przetwarza strona ${siteConfig.shopName}, po co i jakie masz prawa. Bez analityki, bez reklam, bez śledzenia.`;

export function generateMetadata(): Metadata {
  return {
    title,
    description,
    alternates: { canonical: "/polityka-prywatnosci" },
    ...socialMetadata({ title, description, path: "/polityka-prywatnosci" }),
    // Demo mode: the whole site stays out of search results.
    robots: isSupabaseConfigured() ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      kicker="prosto i uczciwie"
      title={title}
      intro={
        <p>
          Ta strona pokazuje czapki i szaliki, które mama robi ręcznie. Nie jest sklepem internetowym: nie zakładamy
          kont klientom, nie zbieramy danych przez formularze, nie używamy analityki ani reklam. Poniżej opisujemy, jakie
          dane mogą się pojawić i co się z nimi dzieje.
        </p>
      }
      placeholders={[
        "imię i nazwisko oraz adres administratora danych",
        "adres e-mail do kontaktu",
        "czy sprzedaż odbywa się w ramach działalności gospodarczej (jeśli tak: nazwa firmy i NIP)",
        "okres przechowywania logów serwera i wiadomości",
        "region przechowywania danych w Supabase i zasady przekazywania danych przez Vercel",
        "dostawca poczty e-mail",
        "data ostatniej aktualizacji",
      ]}
    >
      <LegalSection id="administrator" number="1." title="Kto odpowiada za Twoje dane">
        <p>
          Administratorem danych osobowych jest{" "}
          <ConfigValue value={siteConfig.legal.ownerName} fallback="[imię i nazwisko]" />,{" "}
          <ConfigValue value={siteConfig.legal.address} fallback="[adres do korespondencji]" />.
        </p>
        {siteConfig.legal.nip ? (
          <p>NIP: {siteConfig.legal.nip}</p>
        ) : (
          <p>
            <Fill>
              [do potwierdzenia: czy sprzedaż odbywa się w ramach działalności gospodarczej; jeśli tak, dopisz nazwę
              firmy i NIP]
            </Fill>
          </p>
        )}
        <p>
          W sprawach danych osobowych napisz na: <ContactEmail />.
        </p>
      </LegalSection>

      <LegalSection id="jakie-dane" number="2." title="Jakie dane zbiera ta strona">
        <p>
          <strong className="font-semibold">Formularze: żadnych.</strong> Na stronie nie ma formularza, który wysyłałby
          lub zapisywał Twoje dane. Część „Napisz w sprawie zamówienia” tylko układa treść wiadomości w Twojej
          przeglądarce i otwiera Twoją pocztę albo Instagram. Wiadomość wysyłasz sam lub sama, ze swojego konta. Strona
          jej nie wysyła i nie zapisuje.
        </p>
        <p>
          <strong className="font-semibold">Logi serwera.</strong> Strona działa na serwerach firmy Vercel (hosting).
          Jak każdy serwer, zapisują one techniczne dane o wejściu na stronę, na przykład adres IP, datę i godzinę,
          adres podstrony i rodzaj przeglądarki. Służą one bezpieczeństwu i poprawnemu działaniu strony, na przykład
          ochronie przed atakami. Podstawa: prawnie uzasadniony interes (art. 6 ust. 1 lit. f RODO). Okres
          przechowywania: <Fill>[okres przechowywania do potwierdzenia]</Fill>.
        </p>
        <p>
          <Fill>
            [do potwierdzenia: w jakim regionie Vercel przetwarza dane i na jakiej podstawie mogą one trafić poza
            Europejski Obszar Gospodarczy, zgodnie z umową powierzenia danych (DPA) Vercel]
          </Fill>
        </p>
        <p>
          <strong className="font-semibold">Zdjęcia produktów</strong> są przechowywane w usłudze Supabase (region:{" "}
          <Fill>[UE, do potwierdzenia]</Fill>). To zdjęcia czapek i szalików, nie osób odwiedzających stronę.
        </p>
      </LegalSection>

      <LegalSection id="cookies" number="3." title="Pliki cookies">
        <p>
          Strona nie używa cookies analitycznych ani marketingowych i nie śledzi odwiedzających. Nie ma tu Google
          Analytics, pikseli reklamowych ani wtyczek serwisów społecznościowych.
        </p>
        <p>
          Jedyne cookies, jakich używa strona, to niezbędne cookies logowania do prywatnego panelu, w którym mama i syn
          dodają produkty. Klienci nie mają kont i nie logują się. Takie cookies są potrzebne do działania strony, więc
          nie wymagają zgody i dlatego nie wyświetlamy banera cookies.
        </p>
      </LegalSection>

      <LegalSection id="czcionki" number="4." title="Czcionki">
        <p>
          Czcionki wczytujemy z naszego własnego serwera, a nie z Google Fonts. Twoja przeglądarka nie łączy się przy
          tym z Google.
        </p>
      </LegalSection>

      <LegalSection id="vinted" number="5." title="Zakupy na Vinted">
        <p>
          Kupno i płatność odbywają się w serwisie Vinted. Przycisk „Kup na Vinted” przenosi Cię na stronę Vinted. Od
          tej chwili Twoje dane (konto, adres dostawy, płatność) przetwarza Vinted według własnej polityki prywatności.
          Do wysłania paczki używamy tylko tych danych, które Vinted przekazuje sprzedającemu.
        </p>
      </LegalSection>

      <LegalSection id="wiadomosci" number="6." title="Gdy do nas piszesz">
        <p>
          Jeśli napiszesz e-mailem albo na Instagramie, na przykład w sprawie czapki w Twoim kolorze, użyjemy Twoich
          danych (imienia, adresu e-mail lub nazwy profilu i treści wiadomości) tylko po to, żeby odpowiedzieć i ustalić
          zamówienie. Nie wysyłamy newslettera ani reklam.
        </p>
        <p>
          Podstawa: działania na Twoją prośbę przed zawarciem umowy (art. 6 ust. 1 lit. b RODO) oraz odpowiedź na
          wiadomość (art. 6 ust. 1 lit. f RODO). Wiadomości przechowujemy{" "}
          <Fill>[okres do potwierdzenia, np. do końca zamówienia i czasu na ewentualną reklamację]</Fill>, potem je
          usuwamy. Wiadomości na Instagramie przetwarza także Meta, według własnych zasad.
        </p>
      </LegalSection>

      <LegalSection id="odbiorcy" number="7." title="Komu przekazujemy dane">
        <p>Nie sprzedajemy ani nie udostępniamy danych w celach reklamowych. Dane mogą trafić tylko do firm, bez których strona i kontakt nie działają:</p>
        <LegalList>
          <li>Vercel (hosting strony),</li>
          <li>Supabase (baza produktów i zdjęcia),</li>
          <li>
            dostawca poczty e-mail: <Fill>[do uzupełnienia]</Fill>,
          </li>
          <li>Meta (Instagram), jeśli piszesz przez Instagram,</li>
          <li>Vinted, gdy kupujesz na Vinted.</li>
        </LegalList>
      </LegalSection>

      <LegalSection id="prawa" number="8." title="Twoje prawa">
        <p>Zgodnie z RODO masz prawo:</p>
        <LegalList>
          <li>wiedzieć, jakie dane o Tobie mamy, i dostać ich kopię,</li>
          <li>poprawić dane, które są nieprawdziwe,</li>
          <li>poprosić o usunięcie danych,</li>
          <li>poprosić o ograniczenie przetwarzania,</li>
          <li>sprzeciwić się przetwarzaniu opartemu na prawnie uzasadnionym interesie,</li>
          <li>przenieść dane, jeśli przetwarzamy je na podstawie umowy,</li>
          <li>
            złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa,{" "}
            <a className="text-link" href="https://uodo.gov.pl" rel="noopener noreferrer" target="_blank">
              uodo.gov.pl
            </a>
            ).
          </li>
        </LegalList>
        <p>
          Żeby skorzystać z tych praw albo poprosić o usunięcie danych, napisz na: <ContactEmail />. Odpowiemy bez
          zbędnej zwłoki, najpóźniej w ciągu miesiąca.
        </p>
      </LegalSection>

      <LegalSection id="dane-kontaktowe" number="9." title="Kontakt">
        <ContactList />
      </LegalSection>

      <LegalSection id="zmiany" number="10." title="Zmiany tej polityki">
        <p>
          Jeśli coś się zmieni, na przykład dojdzie nowe narzędzie, zaktualizujemy ten tekst i datę na górze strony.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
