/**
 * Student and work email verification: which address counts as a university or
 * a company one, and the six-digit code that proves the member owns it.
 *
 * Kept free of server and database imports so the account page can show the
 * same rules the server enforces (tests in src/test/verification.test.ts).
 */
import { escapeHtml } from "./alerts";
import type { Lang } from "./i18n";

export type VerifyKind = "student" | "work";
/** What the member picked: let Zwihome decide, or say student / work outright. */
export type VerifyPreference = "auto" | VerifyKind;

export type DomainVerdict =
  | { ok: false; reason: "invalid" | "free" }
  | { ok: true; kind: VerifyKind; domain: string; org: string };

/** A code lives for 15 minutes and allows five wrong answers. */
export const CODE_TTL_MINUTES = 15;
export const CODE_MAX_ATTEMPTS = 5;
export const CODE_LENGTH = 6;

/**
 * Free mailbox providers. A Gmail address says nothing about where someone
 * studies or works, so it can never earn a badge — that is what keeps the
 * badges worth looking at.
 */
const FREE_DOMAINS = new Set([
  "gmail.com",
  "googlemail.com",
  "naver.com",
  "daum.net",
  "hanmail.net",
  "nate.com",
  "kakao.com",
  "dreamwiz.com",
  "chol.com",
  "korea.com",
  "icloud.com",
  "me.com",
  "mac.com",
  "web.de",
  "t-online.de",
  "freenet.de",
  "posteo.de",
  "mailbox.org",
  "mail.de",
  "qq.com",
  "163.com",
  "126.com",
  "sina.com",
  "sina.cn",
  "sohu.com",
  "yeah.net",
  "foxmail.com",
  "aliyun.com",
  "139.com",
  "wo.cn",
  "21cn.com",
  "tom.com",
  "mail.ru",
  "inbox.ru",
  "list.ru",
  "bk.ru",
  "yandex.ru",
  "ukr.net",
  "seznam.cz",
  "wp.pl",
  "o2.pl",
  "interia.pl",
  "libero.it",
  "virgilio.it",
  "orange.fr",
  "free.fr",
  "laposte.net",
  "sfr.fr",
  "wanadoo.fr",
  "aol.com",
  "mail.com",
  "gmx.net",
  "hey.com",
]);

/** Families such as yahoo.com, yahoo.co.kr, outlook.de, proton.me. */
const FREE_FAMILIES = [
  "yahoo",
  "hotmail",
  "outlook",
  "live",
  "gmx",
  "proton",
  "protonmail",
  "yandex",
  "bluewin",
  "mailinator",
  "guerrillamail",
  "10minutemail",
  "tempmail",
  "trashmail",
  "yopmail",
  "sharklasers",
  "dispostable",
  "getnada",
  "maildrop",
  "fakeinbox",
  "throwawaymail",
  "mailnesia",
  "spam4",
];

/** Known universities whose domain does not follow a naming pattern. */
const UNIVERSITY_DOMAINS = new Set([
  "hfm-berlin.de",
  "udk-berlin.de",
  "hu-berlin.de",
  "fu-berlin.de",
  "tu-berlin.de",
  "lmu.de",
  "tum.de",
  "rwth-aachen.de",
  "kit.edu",
  "uni-koeln.de",
  "uni-hamburg.de",
  "uni-frankfurt.de",
  "uni-leipzig.de",
  "uni-stuttgart.de",
  "uni-freiburg.de",
  "uni-bonn.de",
  "uni-heidelberg.de",
  "uni-mainz.de",
  "uni-muenster.de",
  "uni-wuerzburg.de",
  "uni-regensburg.de",
  "uni-augsburg.de",
  "hmt-hannover.de",
  "hfmt-koeln.de",
  "mh-freiburg.de",
  "hfm-weimar.de",
  "hmt-leipzig.de",
  "hfm-detmold.de",
  "hfm-wuerzburg.de",
  "snu.ac.kr",
  "kaist.ac.kr",
  "yonsei.ac.kr",
  "korea.ac.kr",
  "tsinghua.edu.cn",
  "pku.edu.cn",
]);

/**
 * Domains that read as a place of study: `uni-…`, `tu-…`, `fh-…`, `hfm-…`
 * and the academic top-level names `.edu`, `.ac.uk`, `.edu.cn` and friends.
 */
const UNIVERSITY_PATTERNS: RegExp[] = [
  /(^|\.)(uni|tu|fh|hs|hfm|hmt|hfmt|ph|kunst|musik|mh)-[a-z0-9-]+\.(de|at|ch)$/,
  /\.(edu|ac\.[a-z]{2}|edu\.[a-z]{2})$/,
  /\.(edu|ac)\.[a-z]{2}$/,
];

/** The domain of what the member typed, whether a domain or a full address. */
export function normalizeEmailDomain(input: string): string {
  let value = input.trim().toLowerCase();
  const at = value.lastIndexOf("@");
  if (at >= 0) value = value.slice(at + 1);
  return value.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
}

function looksLikeDomain(domain: string): boolean {
  if (domain.length < 4 || domain.length > 120) return false;
  if (!/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(domain)) {
    return false;
  }
  return /\.[a-z]{2,}$/.test(domain);
}

function isFreeDomain(domain: string): boolean {
  if (FREE_DOMAINS.has(domain)) return true;
  const first = domain.split(".")[0];
  return FREE_FAMILIES.some((family) => first === family || domain.startsWith(`${family}.`));
}

function isUniversityDomain(domain: string): boolean {
  if (UNIVERSITY_DOMAINS.has(domain)) return true;
  return UNIVERSITY_PATTERNS.some((pattern) => pattern.test(domain));
}

/**
 * Decides what an address is worth: `student` for a university domain, `work`
 * for any other real organisation, and a reason when it earns nothing.
 * A member's pick wins over the guess; free mailboxes never pass.
 */
export function classifyEmailDomain(
  input: string,
  preference: VerifyPreference = "auto",
): DomainVerdict {
  const domain = normalizeEmailDomain(input);
  if (!looksLikeDomain(domain)) return { ok: false, reason: "invalid" };
  if (isFreeDomain(domain)) return { ok: false, reason: "free" };

  const guessed: VerifyKind = isUniversityDomain(domain) ? "student" : "work";
  const kind = preference === "auto" ? guessed : preference;
  return { ok: true, kind, domain, org: domain };
}

/** True for exactly six digits, ignoring spaces and dashes while typing. */
export function normalizeCode(input: string): string {
  return input.replace(/[^0-9]/g, "").slice(0, CODE_LENGTH);
}

export function isCompleteCode(input: string): boolean {
  return /^[0-9]{6}$/.test(normalizeCode(input));
}

type CodeMailStrings = {
  subject: string;
  greeting: string;
  intro: string;
  codeLabel: string;
  expires: string;
  ignore: string;
  sign: string;
  footer: string;
};

/** Email wording for the one code mail, in all three board languages. */
export const CODE_MAIL: Record<Lang, CodeMailStrings> = {
  ko: {
    subject: "Zwihome 인증 코드",
    greeting: "안녕하세요, Zwihome예요.",
    intro: "아래 6자리 코드를 계정 화면에 입력하면 인증 배지가 붙어요.",
    codeLabel: "인증 코드",
    expires: "이 코드는 {minutes}분 동안만 쓸 수 있어요.",
    ignore: "요청하지 않았다면 이 메일을 무시하세요. 코드는 곧 만료돼요.",
    sign: "Zwihome — 독일 단기 전대 (쯔비셴)",
    footer: "배지에는 이메일 주소가 아니라 기관 도메인만 공개됩니다.",
  },
  en: {
    subject: "Your Zwihome verification code",
    greeting: "Hi, this is Zwihome.",
    intro: "Enter this six-digit code on your account page and the badge appears.",
    codeLabel: "Your code",
    expires: "The code works for {minutes} minutes.",
    ignore: "If you did not ask for it, ignore this email; the code expires soon.",
    sign: "Zwihome — Zwihomeschenmiete in Germany",
    footer: "Only the organisation's domain is shown on the badge, never your address.",
  },
  zh: {
    subject: "Zwihome 验证码",
    greeting: "你好，这里是 Zwihome。",
    intro: "在账户页面输入下面这个 6 位验证码，认证标记就会出现。",
    codeLabel: "验证码",
    expires: "验证码只在 {minutes} 分钟内有效。",
    ignore: "如果不是你本人操作，请忽略这封邮件，验证码很快会过期。",
    sign: "Zwihome — 德国短租",
    footer: "标记只显示机构域名，不会公开你的邮箱地址。",
  },
  de: {
    subject: "Dein Zwihome-Verifizierungscode",
    greeting: "Hallo, hier ist Zwihome.",
    intro: "Gib diesen sechsstelligen Code auf deiner Kontoseite ein, dann erscheint das Badge.",
    codeLabel: "Dein Code",
    expires: "Der Code gilt {minutes} Minuten.",
    ignore: "Wenn du ihn nicht angefordert hast, ignoriere diese E-Mail; der Code läuft bald ab.",
    sign: "Zwihome — Zwihomeschenmiete in Deutschland",
    footer: "Im Badge erscheint nur die Domain der Organisation, nie deine Adresse.",
  },
  ja: {
    subject: "Zwihome 認証コード",
    greeting: "こんにちは、Zwihome です。",
    intro: "下の6桁のコードをアカウント画面で入力すると、認証バッジが付きます。",
    codeLabel: "認証コード",
    expires: "このコードは {minutes} 分間だけ使えます。",
    ignore: "心当たりがない場合はこのメールを無視してください。コードはまもなく失効します。",
    sign: "Zwihome — ドイツの短期賃貸",
    footer: "バッジに表示されるのは機関のドメインだけで、あなたのアドレスは表示されません。",
  },
  es: {
    subject: "Tu código de verificación de Zwihome",
    greeting: "Hola, soy Zwihome.",
    intro: "Introduce este código de seis dígitos en tu cuenta y aparecerá la insignia.",
    codeLabel: "Tu código",
    expires: "El código funciona durante {minutes} minutos.",
    ignore: "Si no lo has pedido, ignora este correo; el código caduca pronto.",
    sign: "Zwihome — Zwihomeschenmiete en Alemania",
    footer: "En la insignia solo se muestra el dominio de la organización, nunca tu dirección.",
  },
  fr: {
    subject: "Ton code de vérification Zwihome",
    greeting: "Bonjour, c'est Zwihome.",
    intro: "Saisis ce code à six chiffres dans ton compte et le badge apparaît.",
    codeLabel: "Ton code",
    expires: "Le code est valable {minutes} minutes.",
    ignore: "Si tu ne l'as pas demandé, ignore cet e-mail ; le code expire bientôt.",
    sign: "Zwihome — Zwihomeschenmiete en Allemagne",
    footer: "Seul le domaine de l'organisation apparaît sur le badge, jamais ton adresse.",
  },
  it: {
    subject: "Il tuo codice di verifica Zwihome",
    greeting: "Ciao, sono Zwihome.",
    intro: "Inserisci questo codice di sei cifre nel tuo account e il badge compare.",
    codeLabel: "Il tuo codice",
    expires: "Il codice vale {minutes} minuti.",
    ignore: "Se non l'hai richiesto, ignora questa e-mail; il codice scade presto.",
    sign: "Zwihome — Zwihomeschenmiete in Germania",
    footer: "Sul badge appare solo il dominio dell'organizzazione, mai il tuo indirizzo.",
  },
  pt: {
    subject: "Seu código de verificação do Zwihome",
    greeting: "Olá, aqui é o Zwihome.",
    intro: "Digite este código de seis dígitos na sua conta e o selo aparece.",
    codeLabel: "Seu código",
    expires: "O código vale por {minutes} minutos.",
    ignore: "Se você não pediu, ignore este e-mail; o código expira em breve.",
    sign: "Zwihome — Zwihomeschenmiete na Alemanha",
    footer: "No selo aparece apenas o domínio da organização, nunca seu endereço.",
  },
  tr: {
    subject: "Zwihome doğrulama kodun",
    greeting: "Merhaba, ben Zwihome.",
    intro: "Bu altı haneli kodu hesabında gir, rozet görünsün.",
    codeLabel: "Kodun",
    expires: "Kod {minutes} dakika geçerlidir.",
    ignore: "İstemediysen bu e-postayı yok say; kod yakında sona erecek.",
    sign: "Zwihome — Almanya'da Zwischenmiete",
    footer: "Rozette yalnızca kurumun alan adı görünür, adresin asla.",
  },
  vi: {
    subject: "Mã xác minh Zwihome của bạn",
    greeting: "Xin chào, đây là Zwihome.",
    intro: "Nhập mã sáu chữ số này trong tài khoản để huy hiệu xuất hiện.",
    codeLabel: "Mã của bạn",
    expires: "Mã có hiệu lực {minutes} phút.",
    ignore: "Nếu bạn không yêu cầu, hãy bỏ qua email này; mã sắp hết hạn.",
    sign: "Zwihome — Zwihomeschenmiete tại Đức",
    footer: "Huy hiệu chỉ hiện tên miền của tổ chức, không bao giờ hiện địa chỉ của bạn.",
  },
  hi: {
    subject: "आपका Zwihome सत्यापन कोड",
    greeting: "नमस्ते, यह Zwihome है।",
    intro: "यह छह अंकों का कोड अपने खाते में दर्ज करें, बैज दिखने लगेगा।",
    codeLabel: "आपका कोड",
    expires: "कोड {minutes} मिनट तक चलता है।",
    ignore: "अगर आपने यह नहीं माँगा, तो यह ईमेल छोड़ दें; कोड जल्द खत्म हो जाएगा।",
    sign: "Zwihome — जर्मनी में Zwischenmiete",
    footer: "बैज पर केवल संस्था का डोमेन दिखता है, आपका पता कभी नहीं।",
  },
  uz: {
    subject: "Zwihome tasdiqlash kodingiz",
    greeting: "Salom, bu Zwihome.",
    intro: "Hisobingiz sahifasiga shu olti xonali kodni kiriting, nishon paydo bo'ladi.",
    codeLabel: "Sizning kodingiz",
    expires: "Kod {minutes} daqiqa amal qiladi.",
    ignore:
      "Agar buni o'zingiz so'ramagan bo'lsangiz, xatga e'tibor bermang; kod tez orada kuchini yo'qotadi.",
    sign: "Zwihome — Seulda qisqa muddatli ijara",
    footer: "Nishonda faqat tashkilot domeni ko'rinadi, manzilingiz hech qachon ko'rinmaydi.",
  },
  ne: {
    subject: "तपाईंको Zwihome प्रमाणीकरण कोड",
    greeting: "नमस्कार, यो Zwihome हो।",
    intro: "यो छ अङ्कको कोड खाता पेजमा प्रवेश गर्नुहोस्, ब्याज देखिनेछ।",
    codeLabel: "तपाईंको कोड",
    expires: "कोड {minutes} मिनेटसम्म चल्छ।",
    ignore: "तपाईंले नमागेको भए यो इमेल बेवास्ता गर्नुहोस्; कोड छिट्टै सकिन्छ।",
    sign: "Zwihome — सियोलमा छोटो अवधिको सबलेट",
    footer: "ब्याजमा संस्थाको डोमेन मात्र देखिन्छ, तपाईंको ठेगाना कहिल्यै होइन।",
  },
  mn: {
    subject: "Таны Zwihome баталгаажуулах код",
    greeting: "Сайн байна уу, энэ Zwihome байна.",
    intro: "Энэ зургаан оронтой кодыг бүртгэлийн хуудсанд оруулбал тэмдэг гарч ирнэ.",
    codeLabel: "Таны код",
    expires: "Код {minutes} минутын турш хүчинтэй.",
    ignore:
      "Хэрэв та үүнийг хүсээгүй бол энэ имэйлийг үл тоомсорлоорой; код удахгүй хүчингүй болно.",
    sign: "Zwihome — Сөүл дэх богино хугацааны дэд түрээс",
    footer: "Тэмдэг дээр зөвхөн байгууллагын домэйн харагдана, таны хаяг хэзээ ч харагдахгүй.",
  },
};

const KIND_LABEL: Record<Lang, Record<VerifyKind, string>> = {
  ko: { student: "학생 인증", work: "직장인 인증" },
  en: { student: "Student verification", work: "Work verification" },
  zh: { student: "学生认证", work: "职场认证" },
  de: { student: "Studenten-Verifizierung", work: "Arbeits-Verifizierung" },
  ja: { student: "学生認証", work: "勤務認証" },
  es: { student: "Verificación de estudiante", work: "Verificación de trabajo" },
  fr: { student: "Vérification étudiante", work: "Vérification professionnelle" },
  it: { student: "Verifica studente", work: "Verifica lavoro" },
  pt: { student: "Verificação de estudante", work: "Verificação de trabalho" },
  tr: { student: "Öğrenci doğrulaması", work: "Çalışan doğrulaması" },
  vi: { student: "Xác minh sinh viên", work: "Xác minh đi làm" },
  hi: { student: "छात्र सत्यापन", work: "कार्य सत्यापन" },
  uz: { student: "Talabalik tasdig'i", work: "Ish joyini tasdiqlash" },
  ne: { student: "विद्यार्थी प्रमाणीकरण", work: "काम प्रमाणीकरण" },
  mn: { student: "Оюутны баталгаажуулалт", work: "Ажлын баталгаажуулалт" },
};

export type VerificationEmailInput = {
  code: string;
  kind: VerifyKind;
  org: string;
  lang: Lang;
};

/** Subject, HTML body and plain text for the six-digit code mail. */
export function buildVerificationEmail({ code, kind, org, lang }: VerificationEmailInput): {
  subject: string;
  html: string;
  text: string;
} {
  const mail = CODE_MAIL[lang];
  const kindLabel = KIND_LABEL[lang][kind];
  const subject = `${mail.subject} — ${kindLabel} (${org})`;

  const text = [
    mail.greeting,
    "",
    mail.intro,
    "",
    `${mail.codeLabel}: ${code}`,
    `${kindLabel} · ${org}`,
    "",
    mail.expires.replace("{minutes}", String(CODE_TTL_MINUTES)),
    mail.ignore,
    "",
    mail.sign,
    mail.footer,
  ].join("\n");

  const html = `<!doctype html>
<html lang="${lang}">
  <body style="margin:0;padding:24px;background:#f6f5f2;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#1d1b16">
    <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:24px">
      <p style="margin:0 0 12px;font-size:15px">${escapeHtml(mail.greeting)}</p>
      <p style="margin:0 0 16px;font-size:15px">${escapeHtml(mail.intro)}</p>
      <p style="margin:0 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#6b6557">${escapeHtml(mail.codeLabel)}</p>
      <p style="margin:0 0 16px;font-size:30px;font-weight:700;letter-spacing:.18em">${escapeHtml(code)}</p>
      <p style="margin:0 0 8px;font-size:14px">${escapeHtml(kindLabel)} · ${escapeHtml(org)}</p>
      <p style="margin:0 0 16px;font-size:13px;color:#6b6557">${escapeHtml(
        mail.expires.replace("{minutes}", String(CODE_TTL_MINUTES)),
      )}</p>
      <p style="margin:0 0 16px;font-size:13px;color:#6b6557">${escapeHtml(mail.ignore)}</p>
      <p style="margin:16px 0 0;font-size:13px;font-weight:600">${escapeHtml(mail.sign)}</p>
      <p style="margin:4px 0 0;font-size:11px;color:#8a8478">${escapeHtml(mail.footer)}</p>
    </div>
  </body>
</html>`;

  return { subject, html, text };
}
