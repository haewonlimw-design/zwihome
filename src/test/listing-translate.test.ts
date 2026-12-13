import { describe, expect, it } from "vitest";

import {
  isSourceCopy,
  readTranslationAnswer,
  TRANSLATION_TITLE_MAX,
  translationTargets,
} from "@/lib/listing-translate";
import { LANGS } from "@/lib/i18n";

/**
 * What a translation answer gives back. The live failure was a whole-set answer
 * that did not match what was asked for, and no translation was stored at all;
 * so a partial answer must still keep the entries it does carry, and only the
 * missing languages are asked for again.
 */

describe("reading a translation answer", () => {
  it("keeps every entry of a whole-set answer in the order asked for", () => {
    const rows = readTranslationAnswer(
      {
        translations: [
          { lang: "en", title: "Room in Großziethen", description: "Bright room" },
          { lang: "zh", title: "格罗斯齐滕的房间", description: "明亮的房间" },
        ],
      },
      ["en", "zh"],
    );
    expect(rows).toEqual([
      { lang: "en", title: "Room in Großziethen", description: "Bright room" },
      { lang: "zh", title: "格罗斯齐滕的房间", description: "明亮的房间" },
    ]);
  });

  it("keeps the entries it got when the answer is short", () => {
    const rows = readTranslationAnswer(
      { translations: [{ lang: "ko", title: "그로스치텐의 방", description: "" }] },
      ["ko", "en", "de"],
    );
    expect(rows.map((row) => row.lang)).toEqual(["ko"]);
  });

  it("reads a bare title and description for the one language asked for", () => {
    expect(readTranslationAnswer({ title: "Zimmer", description: "Hell" }, ["de"])).toEqual([
      { lang: "de", title: "Zimmer", description: "Hell" },
    ]);
  });

  it("reads a map keyed by language, a JSON string and a language tag", () => {
    expect(
      readTranslationAnswer(
        { translations: { ko: { title: "방", description: "밝음" }, en: { title: "Room" } } },
        ["ko", "en"],
      ),
    ).toEqual([
      { lang: "ko", title: "방", description: "밝음" },
      { lang: "en", title: "Room", description: "" },
    ]);
    expect(
      readTranslationAnswer(
        JSON.stringify({ translations: [{ language: "de-DE", title: "Zimmer", description: "" }] }),
        ["de"],
      ),
    ).toEqual([{ lang: "de", title: "Zimmer", description: "" }]);
  });

  it("drops a language nobody asked for, a repeat, and an empty title", () => {
    const rows = readTranslationAnswer(
      {
        translations: [
          { lang: "fr", title: "Chambre", description: "" },
          { lang: "en", title: "Room", description: "Bright" },
          { lang: "en", title: "Other room", description: "Second" },
          { lang: "de", title: "   ", description: "Leer" },
          { lang: "ko", title: null, description: "빈 제목" },
        ],
      },
      ["en", "de", "ko"],
    );
    expect(rows).toEqual([{ lang: "en", title: "Room", description: "Bright" }]);
  });

  it("cuts a title that is longer than a stored translation allows", () => {
    const rows = readTranslationAnswer({ title: "x".repeat(500), description: "" }, ["de"]);
    expect(rows[0]?.title.length).toBe(TRANSLATION_TITLE_MAX);
  });

  it("answers with nothing rather than a broken translation", () => {
    for (const raw of [
      null,
      undefined,
      "",
      "not json",
      42,
      [],
      { translations: [] },
      { lang: "en" },
    ]) {
      expect(readTranslationAnswer(raw, ["en", "de"])).toEqual([]);
    }
  });
});

/**
 * Which languages a poster's "Translate again" has to ask for. The live bug was
 * a `de` row that held the English post word for word; because a row existed,
 * the retry skipped German and the room stayed English on the German board.
 */
describe("languages to translate", () => {
  const source = {
    title: "10 sqm room in Dresden Dobritz",
    description: "Semi-furnished WG, Anmeldung possible.",
    language: "en" as const,
  };

  /** Every board language except the one the post is written in. */
  const others = (lang: (typeof LANGS)[number]) => LANGS.filter((code) => code !== lang);

  /** A stored translation for every language but English, one per language. */
  const storedAll = () =>
    others("en").map((lang) => ({
      lang,
      title: `Translation in ${lang}`,
      description: `Description in ${lang}`,
    }));

  it("asks for every other board language when nothing is saved", () => {
    expect(translationTargets(source, [])).toEqual(others("en"));
    expect(translationTargets(source, [])).toHaveLength(14);
  });

  it("keeps a real translation and leaves it alone", () => {
    expect(translationTargets(source, storedAll())).toEqual([]);
  });

  it("repairs a row that only repeats the original words", () => {
    // The live bug: a `de` row held the English post word for word, so the
    // retry skipped German and the room stayed English on the German board.
    const stored = storedAll().map((row) =>
      row.lang === "de" ? { ...row, title: source.title, description: source.description } : row,
    );
    expect(translationTargets(source, stored)).toEqual(["de"]);
    expect(isSourceCopy({ title: source.title, description: source.description }, source)).toBe(
      true,
    );
    expect(isSourceCopy({ title: source.title, description: "Teilmöbliert." }, source)).toBe(false);
  });

  it("overwrites everything only when asked to", () => {
    expect(translationTargets(source, storedAll(), true)).toEqual(others("en"));
  });

  it("never asks for the language the room is written in", () => {
    const german = { ...source, language: "de" as const };
    expect(translationTargets(german, [])).toEqual(others("de"));
    expect(translationTargets(german, [])).not.toContain("de");
  });
});
