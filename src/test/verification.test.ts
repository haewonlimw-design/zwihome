import { describe, expect, it } from "vitest";

import {
  CODE_TTL_MINUTES,
  buildVerificationEmail,
  classifyEmailDomain,
  isCompleteCode,
  normalizeCode,
  normalizeEmailDomain,
} from "@/lib/verification";

/**
 * The rules behind the 🎓 / 💼 badge: which address counts, which never can,
 * and what the one code mail says in each language.
 */

describe("reading a domain out of what the member typed", () => {
  it("takes the domain from a full address and lowercases it", () => {
    expect(normalizeEmailDomain("  Haewon.Lim@HFM-Berlin.DE ")).toBe("hfm-berlin.de");
    expect(normalizeEmailDomain("hfmt-koeln.de")).toBe("hfmt-koeln.de");
  });
});

describe("classifying addresses", () => {
  it("always refuses free mailboxes, whatever the member picked", () => {
    for (const address of [
      "someone@gmail.com",
      "someone@googlemail.com",
      "someone@naver.com",
      "someone@hanmail.net",
      "someone@kakao.com",
      "someone@yahoo.co.kr",
      "someone@hotmail.de",
      "someone@outlook.com",
      "someone@live.de",
      "someone@icloud.com",
      "someone@me.com",
      "someone@gmx.net",
      "someone@web.de",
      "someone@t-online.de",
      "someone@proton.me",
      "someone@qq.com",
      "someone@163.com",
      "someone@126.com",
      "someone@mailinator.com",
    ]) {
      expect(classifyEmailDomain(address)).toEqual({ ok: false, reason: "free" });
      expect(classifyEmailDomain(address, "student")).toEqual({ ok: false, reason: "free" });
    }
  });

  it("reads a university domain as student", () => {
    for (const address of [
      "a@hfm-berlin.de",
      "a@udk-berlin.de",
      "a@hu-berlin.de",
      "a@fu-berlin.de",
      "a@tu-berlin.de",
      "a@lmu.de",
      "a@tum.de",
      "a@rwth-aachen.de",
      "a@kit.edu",
      "a@student.uni-heidelberg.de",
      "a@mail.tu-dresden.de",
      "a@hs-esslingen.de",
      "a@fh-potsdam.de",
      "a@hfmt-koeln.de",
      "a@snu.ac.kr",
      "a@tsinghua.edu.cn",
      "a@bham.ac.uk",
      "a@uni.example.edu",
    ]) {
      const verdict = classifyEmailDomain(address);
      expect(verdict.ok, address).toBe(true);
      if (verdict.ok) expect(verdict.kind, address).toBe("student");
    }
  });

  it("reads any other organisation as work", () => {
    const verdict = classifyEmailDomain("lea@deutschebahn.com");
    expect(verdict).toEqual({
      ok: true,
      kind: "work",
      domain: "deutschebahn.com",
      org: "deutschebahn.com",
    });
  });

  it("lets the member override the guess", () => {
    const asWork = classifyEmailDomain("a@hfm-berlin.de", "work");
    expect(asWork.ok && asWork.kind).toBe("work");
    const asStudent = classifyEmailDomain("lea@deutschebahn.com", "student");
    expect(asStudent.ok && asStudent.kind).toBe("student");
  });

  it("rejects what is not a domain at all", () => {
    for (const value of ["", "gmail", "a@b", "@", "no spaces.com", "a..b.com", "http://x"]) {
      const verdict = classifyEmailDomain(value);
      expect(verdict, value).toEqual({ ok: false, reason: expect.stringMatching(/invalid|free/) });
    }
  });
});

describe("the six-digit code", () => {
  it("takes only digits and stops at six", () => {
    expect(normalizeCode(" 123 456 789")).toBe("123456");
    expect(normalizeCode("12-34")).toBe("1234");
  });

  it("is complete only with six digits", () => {
    expect(isCompleteCode("123456")).toBe(true);
    expect(isCompleteCode("123 456")).toBe(true);
    expect(isCompleteCode("12345")).toBe(false);
    expect(isCompleteCode("abcdef")).toBe(false);
  });
});

describe("the verification email", () => {
  it("carries the code, the kind and the domain in Korean", () => {
    const mail = buildVerificationEmail({
      code: "482915",
      kind: "student",
      org: "hfm-berlin.de",
      lang: "ko",
    });
    expect(mail.subject).toContain("Zwihome");
    expect(mail.subject).toContain("hfm-berlin.de");
    expect(mail.text).toContain("482915");
    expect(mail.text).toContain("hfm-berlin.de");
    expect(mail.text).toContain("학생 인증");
    expect(mail.text).toContain(`${CODE_TTL_MINUTES}분`);
    expect(mail.html).toContain("482915");
  });

  it("speaks English and Chinese on those boards", () => {
    const en = buildVerificationEmail({ code: "111111", kind: "work", org: "acme.de", lang: "en" });
    expect(en.subject).toContain("acme.de");
    expect(en.text).toContain("Work verification");
    const zh = buildVerificationEmail({
      code: "222222",
      kind: "student",
      org: "pku.edu.cn",
      lang: "zh",
    });
    expect(zh.text).toContain("222222");
    expect(zh.text).toContain("学生认证");
  });

  it("escapes a domain that carries markup", () => {
    const mail = buildVerificationEmail({
      code: "333333",
      kind: "work",
      org: 'x"><script>alert(1)</script>.de',
      lang: "en",
    });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
  });
});
