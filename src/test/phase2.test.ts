import { describe, expect, it } from "vitest";

import {
  chatChannelName,
  detectTextLang,
  maskContacts,
  mergeMessages,
  needsTranslation,
  type ChatMessage,
} from "@/lib/chat";
import { detectFraudTerms, isSuspicious, mergeFlaggedTerms } from "@/lib/fraud";
import { LANGS, STRINGS } from "@/lib/i18n";

const message = (id: string, created_at: string, body = "hello"): ChatMessage => ({
  id,
  sender_id: "u1",
  body,
  created_at,
});

describe("Fraud wording", () => {
  it("flags the Korean phrases from the brief", () => {
    expect(detectFraudTerms("선입금 하시면 방 잡아드려요")).toContain("선입금");
    expect(detectFraudTerms("보증금 먼저 송금해 주세요")).toEqual(
      expect.arrayContaining(["보증금 먼저", "송금"]),
    );
    expect(detectFraudTerms("제가 해외 출장 중이라 열쇠 택배로 보내드릴게요")).toEqual(
      expect.arrayContaining(["해외 출장", "열쇠 택배"]),
    );
  });

  it("flags the English and Chinese phrases", () => {
    expect(detectFraudTerms("Send the deposit by Western Union today")).toContain("western union");
    expect(detectFraudTerms("I am abroad, I can mail the key")).toEqual(
      expect.arrayContaining(["abroad", "mail the key"]),
    );
    expect(detectFraudTerms("先付定金，我寄钥匙给你")).toEqual(
      expect.arrayContaining(["先付", "寄钥匙"]),
    );
  });

  it("matches terms written with spaces or dashes inside", () => {
    expect(isSuspicious("선 입금 부탁드려요")).toBe(true);
    expect(isSuspicious("wire-transfer only")).toBe(true);
  });

  it("leaves ordinary viewing messages alone", () => {
    expect(detectFraudTerms("안녕하세요, 방 아직 있나요? 토요일에 볼 수 있을까요?")).toEqual([]);
    expect(detectFraudTerms("Hi, is the room still available? Can I see it on Saturday?")).toEqual(
      [],
    );
    expect(detectFraudTerms("")).toEqual([]);
  });

  it("merges stored and freshly detected terms without duplicates", () => {
    expect(mergeFlaggedTerms(["선입금", "송금"], "선입금 하지 마세요")).toEqual(["선입금", "송금"]);
    expect(mergeFlaggedTerms(null, "western union")).toEqual(["western union"]);
  });
});

describe("Chat helpers", () => {
  it("guesses the language of a message", () => {
    expect(detectTextLang("안녕하세요")).toBe("ko");
    expect(detectTextLang("你好，房子还在吗")).toBe("zh");
    expect(detectTextLang("Is the room free?")).toBe("en");
    expect(detectTextLang("650 €")).toBe("en");
  });

  it("asks for a translation only when the languages differ", () => {
    expect(needsTranslation("안녕하세요", "en")).toBe(true);
    expect(needsTranslation("Hello there", "en")).toBe(false);
    expect(needsTranslation("👍👍", "ko")).toBe(false);
  });

  it("hides emails and phone numbers until they are revealed", () => {
    const masked = maskContacts("mail me at lea@example.com or +49 163 9660208");
    expect(masked.hidden).toBe(2);
    expect(masked.text).not.toContain("lea@example.com");
    expect(masked.text).not.toContain("9660208");
    expect(maskContacts("Treffen am 2026-12-09 um 18:00").hidden).toBe(0);
    expect(maskContacts("Treffen am 2026-12-09 18:00").hidden).toBe(0);
  });

  it("merges realtime arrivals by id and keeps order", () => {
    const merged = mergeMessages(
      [message("b", "2026-12-09T10:00:00Z"), message("a", "2026-12-09T09:00:00Z")],
      [message("b", "2026-12-09T10:00:00Z", "edited"), message("c", "2026-12-09T11:00:00Z")],
    );
    expect(merged.map((m) => m.id)).toEqual(["a", "b", "c"]);
    expect(merged[1]?.body).toBe("edited");
  });

  it("names one realtime channel per conversation", () => {
    expect(chatChannelName("abc")).not.toBe(chatChannelName("def"));
  });
});

describe("Phase 2 interface text", () => {
  const chatKeys = [
    "chat.safetyTitle",
    "chat.viewOriginal",
    "chat.translate",
    "chat.report",
    "chat.block",
    "chat.flaggedTitle",
    "chat.draftWarning",
  ] as const;
  const adminKeys = [
    "admin.title",
    "admin.deniedTitle",
    "admin.tabReports",
    "admin.tabFraud",
    "admin.tabListings",
    "admin.tabMetrics",
    "admin.dismiss",
    "admin.hide",
    "admin.ban",
    "admin.targetVisitors",
  ] as const;

  it("has every chat and admin label in all three languages", () => {
    for (const lang of LANGS) {
      for (const key of [...chatKeys, ...adminKeys]) {
        expect(STRINGS[lang][key], `${lang}:${key}`).toBeTruthy();
      }
    }
  });

  it("keeps the operator actions short enough for a button", () => {
    for (const lang of LANGS) {
      for (const key of ["admin.dismiss", "admin.hide", "admin.ban"] as const) {
        expect(STRINGS[lang][key].length, `${lang}:${key}`).toBeLessThanOrEqual(24);
      }
    }
  });
});
