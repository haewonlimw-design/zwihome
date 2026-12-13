import { describe, expect, it } from "vitest";

import { ABOUT, CONTACT } from "@/lib/about";
import { buildAlertEmail, type Alert, type AlertListing } from "@/lib/alerts";
import { cityLabel, findCity } from "@/lib/cities";
import { cityAlternates, citySeo, cityStats } from "@/lib/city-page";
import { contactIntroMessage } from "@/lib/contact-intro";
import { LANGS, LANG_LABEL, LANG_NATIVE, STRINGS, translate, type Lang } from "@/lib/i18n";
import { LEGAL } from "@/lib/legal";
import { postLanguage, readLanguage } from "@/lib/listing-parse";
import { buildVerificationEmail } from "@/lib/verification";

/** The languages Zwihome added after the first four boards. */
const ADDED: Lang[] = ["ja", "es", "fr", "it", "pt", "tr", "vi", "hi", "uz", "ne", "mn"];

/** Every `{placeholder}` a string uses, so a translation cannot drop one. */
function placeholders(text: string): string[] {
  return [...text.matchAll(/\{([a-zA-Z]+)\}/g)].map((match) => match[1] ?? "").sort();
}

describe("the fifteen UI languages", () => {
  it("lists the added eleven beside the first four", () => {
    expect(LANGS).toEqual([
      "ko",
      "en",
      "vi",
      "zh",
      "uz",
      "ne",
      "mn",
      "ja",
      "de",
      "es",
      "fr",
      "it",
      "tr",
      "pt",
      "hi",
    ]);
    for (const lang of ADDED) {
      expect(LANG_LABEL[lang], lang).toBeTruthy();
      expect(LANG_NATIVE[lang], lang).toBeTruthy();
    }
  });

  it("has a filled string for every key in every added language", () => {
    for (const lang of ADDED) {
      for (const key of Object.keys(STRINGS.en) as (keyof typeof STRINGS.en)[]) {
        expect(STRINGS[lang][key], `${lang}:${key}`).toBeTruthy();
      }
    }
  });

  it("keeps every placeholder a sentence needs", () => {
    for (const lang of ADDED) {
      for (const key of Object.keys(STRINGS.en) as (keyof typeof STRINGS.en)[]) {
        expect(placeholders(STRINGS[lang][key]), `${lang}:${key}`).toEqual(
          placeholders(STRINGS.en[key]),
        );
      }
    }
  });

  it("does not leave English behind in the added languages", () => {
    // A few keys are the same word on purpose: a borrowed term ("Anmeldung
    // possible"), an email placeholder, and the French "Conversations", which
    // is French. Everything longer than a placeholder must be its own words.
    const allowed = new Set([
      "card.anmeldungYes",
      "chip.berlin",
      "verify.emailPlaceholder",
      "account.messages",
      "admin.metricsChats",
    ]);
    const prose = (value: string) => value.replace(/\{[a-zA-Z]+\}/g, "").replace(/[^\p{L}]/gu, "");
    for (const lang of ADDED) {
      const identical = (Object.keys(STRINGS.en) as (keyof typeof STRINGS.en)[]).filter(
        (key) => STRINGS[lang][key] === STRINGS.en[key] && prose(STRINGS.en[key]).length > 12,
      );
      expect(
        identical.filter((key) => !allowed.has(key)),
        lang,
      ).toEqual([]);
    }
  });
});

describe("the reading pages in the added languages", () => {
  it("writes about and contact in all eleven", () => {
    for (const lang of ADDED) {
      for (const doc of [ABOUT[lang], CONTACT[lang]]) {
        expect(doc.title, lang).toBeTruthy();
        expect(doc.intro, lang).toBeTruthy();
        expect(doc.sections.length, lang).toBeGreaterThanOrEqual(2);
        for (const section of doc.sections) {
          expect(section.heading, lang).toBeTruthy();
          expect(section.paragraphs.length, lang).toBeGreaterThan(0);
        }
      }
    }
  });

  it("keeps the operator anonymous in the added languages", () => {
    for (const lang of ADDED) {
      const about = ABOUT[lang];
      const text = [
        about.intro,
        ...about.sections.flatMap((s) => s.paragraphs),
        about.outro ?? "",
      ].join(" ");
      expect(text, lang).toContain("W");
      expect(text, lang).not.toMatch(
        /Haewon|임해원|바이올린|violin|Violine|violín|violon|violino|keman|vĩ cầm|वायलिन/i,
      );
      expect(text, lang).not.toMatch(/한스 아이슬러|Hanns Eisler|UdK|HfM/);
      expect(text, lang).toMatch(
        /중개|broker|Makler|中介|仲介|agencia|agence|agenzia|intermedi|aracı|môi giới|दलाल|vositachi|зууч/i,
      );
    }
  });

  it("prints the real operator address on the legal pages in all eleven", () => {
    for (const lang of ADDED) {
      for (const page of ["impressum", "privacy", "terms"] as const) {
        const doc = LEGAL[page][lang];
        const body = [doc.intro, ...doc.sections.flatMap((s) => [s.heading, ...s.paragraphs])].join(
          " ",
        );
        expect(body, `${page}:${lang}`).not.toMatch(/\[[^\]]*\]/);
        if (page === "impressum") {
          expect(body, `${page}:${lang}`).toContain("Haewon Lim");
          expect(body, `${page}:${lang}`).toContain("haewonlim.w@gmail.com");
        }
        expect(body, `${page}:${lang}`).not.toMatch(/\[[^\]]*\]/);
      }
    }
  });
});

describe("city pages in the added languages", () => {
  const stats = cityStats(
    [{ city: "Gangnam", anmeldung: "yes", rent_warm: 950000, price_unit: "month" }],
    "Gangnam",
  );

  it("names the area the way each language writes it", () => {
    expect(cityLabel("Seongbuk · Anam/KU", "ja")).toBe("城北・安岩/高麗大");
    expect(cityLabel("Jongno · Hyehwa", "zh")).toBe("钟路 · 惠化");
    expect(cityLabel("Gangnam", "ko")).toBe("강남");
    expect(cityLabel("Gangnam", "es")).toBe("Gangnam");
    expect(cityLabel("Gwanak · SNU", "hi")).toBe("ग्वानक · एसएनयू");
    expect(cityLabel("Other", "ja")).toBe("その他");
  });

  it("writes a title and description with the area and the numbers", () => {
    const gangnam = findCity("Gangnam")!;
    for (const lang of ADDED) {
      const seo = citySeo(gangnam, lang, stats);
      expect(seo.title, lang).toContain(cityLabel("Gangnam", lang));
      expect(seo.description, lang).toContain("950");
      expect(seo.description, lang).not.toMatch(/\{rooms\}|\{rent\}|\{anmeldung\}/);
    }
  });

  it("declares all fifteen versions for a crawler", () => {
    for (const lang of ADDED) {
      expect(cityAlternates("gangnam").map((a) => a.hreflang)).toContain(lang);
    }
  });
});

describe("the post's own language", () => {
  it("tells Japanese from Chinese and Hindi from Latin", () => {
    expect(postLanguage("ベルリンで2月から住める部屋を探しています。Anmeldung 可能です。")).toBe(
      "ja",
    );
    expect(postLanguage("你好，柏林有一个房间出租，可以 Anmeldung。")).toBe("zh");
    expect(postLanguage("बर्लिन में फ़रवरी से एक कमरा उपलब्ध है, Anmeldung संभव है।")).toBe("hi");
    expect(postLanguage("Hallo, das Zimmer ist ab Februar frei und möbliert.")).toBe("de");
    expect(
      postLanguage("Bonjour, la chambre est libre à partir de février avec charges comprises."),
    ).toBe("fr");
    expect(
      postLanguage("Hola, la habitación está disponible desde febrero con gastos incluidos."),
    ).toBe("es");
    expect(postLanguage("Ciao, la stanza è disponibile da febbraio con spese incluse.")).toBe("it");
    expect(
      postLanguage("Olá, o quarto está disponível a partir de fevereiro com contas incluídas."),
    ).toBe("pt");
    expect(postLanguage("Merhaba, oda şubat ayından itibaren müsait ve eşyalı.")).toBe("tr");
    expect(postLanguage("Xin chào, phòng còn trống từ tháng Hai và có nội thất.")).toBe("vi");
    expect(postLanguage("Salom, xona fevraldan bo'sh va mebelli, ijara narxi oyiga 650.")).toBe("uz");
    expect(postLanguage("सियोलमा फेब्रुअरीदेखि कोठा खाली छ, भाडा महिनाको ६५० हो।")).toBe("ne");
    expect(postLanguage("Сайн байна уу, өрөө хоёрдугаар сараас сул, түрээс сард 650.")).toBe("mn");
    expect(postLanguage("Hello, the room is available from February and furnished.")).toBe("en");
  });

  it("reads a language name or a tag back", () => {
    expect(readLanguage("Japanese")).toBe("ja");
    expect(readLanguage("ja")).toBe("ja");
    expect(readLanguage("Español")).toBe("es");
    expect(readLanguage("fr-CA")).toBe("fr");
    expect(readLanguage("Italiano")).toBe("it");
    expect(readLanguage("português")).toBe("pt");
    expect(readLanguage("Türkçe")).toBe("tr");
    expect(readLanguage("vi")).toBe("vi");
    expect(readLanguage("हिन्दी")).toBe("hi");
    expect(readLanguage("Oʻzbekcha")).toBe("uz");
    expect(readLanguage("uz")).toBe("uz");
    expect(readLanguage("नेपाली")).toBe("ne");
    expect(readLanguage("Монгол")).toBe("mn");
    expect(readLanguage("mn-MN")).toBe("mn");
  });
});

describe("the mails in the added languages", () => {
  const alert: Alert = {
    id: "a1",
    user_id: "u1",
    language: "ja",
    move_in: null,
    move_out: null,
    city: "Berlin",
    district: null,
    min_rent: null,
    max_rent: 700,
    rent_type: "warm",
    deposit: null,
    anmeldung: null,
    furnished: null,
    room_type: null,
    scope: null,
    last_notified_at: null,
  };
  const listing: AlertListing = {
    id: "l1",
    owner_id: "u2",
    title: "Helles Zimmer in Neukölln",
    city: "Berlin",
    district: "Neukölln",
    move_in: "2027-02-01",
    move_out: null,
    move_out_kind: "open_ended",
    rent_warm: 650,
    rent_kalt: 0,
    deposit: 0,
    anmeldung: "yes",
    furnished: true,
    room_type: "wg",
    language: "de",
    visibility: "all",
    status: "active",
    price_unit: "month",
  };

  it("writes the new-room mail in each added language", () => {
    for (const lang of ADDED) {
      const mail = buildAlertEmail({
        alert: { ...alert, language: lang },
        listing,
        baseUrl: "https://getzwi.de",
      });
      expect(mail.subject, lang).toContain("Helles Zimmer in Neukölln");
      expect(mail.text, lang).toContain("https://getzwi.de/listings/l1");
      expect(mail.html, lang).toContain("<!doctype html>");
    }
  });

  it("writes the verification mail in each added language", () => {
    for (const lang of ADDED) {
      const mail = buildVerificationEmail({
        code: "123456",
        kind: "student",
        org: "uni-heidelberg.de",
        lang,
      });
      expect(mail.subject, lang).toContain("uni-heidelberg.de");
      expect(mail.text, lang).toContain("123456");
      expect(mail.text, lang).toContain("uni-heidelberg.de");
    }
  });

  it("writes the first line to a host in each added language", () => {
    for (const lang of ADDED) {
      const intro = contactIntroMessage(lang, "l1", "https://getzwi.de");
      expect(intro, lang).toContain("https://getzwi.de/listings/l1");
      expect(intro.length, lang).toBeGreaterThan(20);
    }
  });
});

describe("a translated sentence still reads", () => {
  it("uses the language's own words for the safety rule", () => {
    expect(translate("ja", "safety.title")).toContain("お金");
    expect(translate("es", "safety.title")).toContain("dinero");
    expect(translate("fr", "safety.title")).toContain("argent");
    expect(translate("it", "safety.title")).toContain("denaro");
    expect(translate("pt", "safety.title")).toContain("dinheiro");
    expect(translate("tr", "safety.title")).toContain("para");
    expect(translate("vi", "safety.title")).toContain("tiền");
    expect(translate("hi", "safety.title")).toContain("पैसे");
  });
});
