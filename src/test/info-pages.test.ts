import { describe, expect, it } from "vitest";

import { ABOUT, CONTACT, CONTACT_EMAIL } from "@/lib/about";
import { ADMIN_EMAIL, REPORT_ALERT_EMAIL } from "@/lib/external-contact";
import { LANGS, type Lang } from "@/lib/i18n";
import { fixedEntries, renderSitemap, sitemapEntries } from "@/lib/sitemap";
import { SITE_URL } from "@/lib/site";

describe("About and Contact text", () => {
  it("is written in all fifteen languages, with sections to read", () => {
    for (const [name, pages] of [
      ["about", ABOUT],
      ["contact", CONTACT],
    ] as const) {
      for (const lang of LANGS) {
        const doc = pages[lang];
        expect(doc.title, `${name}:${lang}`).toBeTruthy();
        expect(doc.intro, `${name}:${lang}`).toBeTruthy();
        expect(doc.sections.length, `${name}:${lang}`).toBeGreaterThanOrEqual(2);
        for (const section of doc.sections) {
          expect(section.heading, `${name}:${lang}`).toBeTruthy();
          expect(section.paragraphs.length, `${name}:${lang}`).toBeGreaterThan(0);
          for (const paragraph of section.paragraphs)
            expect(paragraph, `${name}:${lang}`).toBeTruthy();
        }
      }
    }
  });

  it("speaks as W, without a real name or an instrument, and says it is not a broker", () => {
    for (const lang of LANGS) {
      const about = ABOUT[lang];
      const text = [
        about.intro,
        ...about.sections.flatMap((section) => section.paragraphs),
        about.outro ?? "",
      ].join(" ");
      expect(about.outro, lang).toBeTruthy();
      expect(text, lang).toContain("W");
      // The operator's privacy request: no real name, no violin, no major.
      expect(text, lang).not.toMatch(/Haewon|임해원|바이올린|violin|Violine|小提琴/i);
      expect(text, lang).not.toMatch(/한스 아이슬러|Hanns Eisler|UdK|HfM/);
      // Every language says it is not an agency and names the residence
      // registration the board marks on each room.
      expect(text, lang).toMatch(/중개|broker|Makler|中介|仲介|agencia|agence|agenzia|intermedi|aracı|môi giới|दलाल|vositachi|зууч/i);
      expect(text, lang).toMatch(/전입신고|residence registration|Wohnsitzmeldung|迁入申报|転入届|registro de residencia|déclaration de résidence|registrazione di residenza|registro de residência|ikamet|đăng ký cư trú|निवास पंजीकरण/i);
    }
  });

  it("opens with the Korean greeting and closes with the signed wish, word for word", () => {
    const ko = ABOUT.ko;
    expect(ko.sections[0]?.paragraphs[0] ?? "").toContain("안녕하세요, 베를린에서 음악을 공부하는 W입니다.");
    expect(ko.outro).toBe("여러분의 서울 생활이 조금 더 수월해지면 좋겠습니다. 감사합니다. W");
    for (const lang of LANGS) expect(ABOUT[lang].outro, lang).toContain("W");
  });

  it("says in all fifteen languages that posts are translated into fifteen, and that tenants pay no fee", () => {
    // What the page has to carry: the automatic translation of a post into the
    // reader's language, the host's choice to keep a room in its own words, and
    // the paid identity check planned for people without a school or work mail.
    const words: Record<Lang, { translate: RegExp; fee: RegExp; twelve: RegExp }> = {
      ko: { translate: /번역/, fee: /수수료/, twelve: /열다섯 개/ },
      en: { translate: /translat/i, fee: /fee/i, twelve: /fifteen/i },
      zh: { translate: /翻译/, fee: /费/, twelve: /十五/ },
      de: { translate: /übersetz/i, fee: /Gebühr/, twelve: /fünfzehn/ },
      ja: { translate: /翻訳/, fee: /手数料/, twelve: /十五/ },
      es: { translate: /traduc/i, fee: /comisión/, twelve: /quince/ },
      fr: { translate: /tradui/i, fee: /frais/, twelve: /quinze/ },
      it: { translate: /tradot|traduc/i, fee: /commission|spes/, twelve: /quindici/ },
      pt: { translate: /traduz/i, fee: /taxa|comiss/, twelve: /quinze/ },
      tr: { translate: /çevri/i, fee: /ücret/, twelve: /on beş/ },
      vi: { translate: /dịch/i, fee: /phí/, twelve: /mười lăm/ },
      hi: { translate: /अनुवाद|अनूदित/, fee: /शुल्क|फ़ीस/, twelve: /पंद्रह/ },
      uz: { translate: /tarjima/i, fee: /haq|komissiya/i, twelve: /o[ʻ']n besh/i },
      ne: { translate: /अनुवाद|अनूदित/, fee: /शुल्क/, twelve: /पन्ध्र/ },
      mn: { translate: /орчуул/i, fee: /хураамж|төлбөр/i, twelve: /арван тав/i },
    };

    for (const lang of LANGS) {
      const why = ABOUT[lang].sections[1]?.paragraphs.join(" ") ?? "";
      const limit = ABOUT[lang].sections[2]?.paragraphs ?? [];
      const said = ABOUT[lang].sections.flatMap((section) => section.paragraphs).join(" ");
      expect(why, lang).toMatch(words[lang].translate);
      expect(why, lang).toMatch(words[lang].twelve);
      expect(limit.length, lang).toBe(2);
      expect(said, lang).toMatch(words[lang].fee);
    }
  });

  it("answers on one inbox: contact, the Impressum and listing reports agree", () => {
    expect(CONTACT_EMAIL).toBe("haewonlim.w@gmail.com");
    expect(CONTACT_EMAIL).toBe(ADMIN_EMAIL);
    expect(CONTACT_EMAIL).toBe(REPORT_ALERT_EMAIL);
  });
});

describe("Sitemap for the reading pages", () => {
  it("lists /about and /contact with the other fixed pages", () => {
    const locs = fixedEntries().map((entry) => entry.loc);

    expect(locs).toContain(`${SITE_URL}/about`);
    expect(locs).toContain(`${SITE_URL}/safety`);
    expect(locs).toContain(`${SITE_URL}/contact`);
    expect(locs).toContain(`${SITE_URL}/impressum`);
  });

  it("prints them into the XML a crawler reads", () => {
    const xml = renderSitemap(sitemapEntries([]));

    expect(xml).toContain(`<loc>${SITE_URL}/about</loc>`);
    expect(xml).toContain(`<loc>${SITE_URL}/contact</loc>`);
  });
});
