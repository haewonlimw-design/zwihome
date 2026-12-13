/**
 * The first line a visitor sends when a room is arranged outside Zwihome.
 *
 * A proxy-posted room opens a Facebook page, an Instagram profile, a KakaoTalk
 * room or a mail address, so the host sees a message from an account they do
 * not know. The sentence names the room and Zwihome, written in the language the
 * host used for the post — the one they read without translating — while the
 * panel around it explains, in the visitor's own UI language, what to do with
 * it. The room link carries the room's own address so the host can open the
 * page the visitor saw.
 */
import { isLang, type Lang } from "./i18n";
import { SITE_URL } from "./site";

/** The live site, for the message when no browser origin is at hand. */
export const SITE_ORIGIN = SITE_URL;

/** The room's public address, without a language: the host reads the original. */
export function listingLink(id: string, origin: string = SITE_ORIGIN): string {
  const base = origin.replace(/\/+$/, "");
  return `${base || SITE_ORIGIN}/listings/${id}`;
}

const INTRO: Record<Lang, (url: string) => string> = {
  en: (url) => `Hi! I saw your room on Zwihome (${url}) — is it still available?`,
  de: (url) => `Hallo! Ich habe dein Zimmer auf Zwihome (${url}) gefunden — ist es noch frei?`,
  ko: (url) => `안녕하세요! Zwihome(${url})에서 방 보고 연락드려요 — 아직 입주 가능할까요?`,
  zh: (url) => `你好！我在 Zwihome (${url}) 上看到你的房间，请问现在还可以租吗？`,
  ja: (url) => `こんにちは！Zwihome（${url}）でお部屋を見て連絡しました。まだ空いていますか？`,
  es: (url) => `¡Hola! Vi tu habitación en Zwihome (${url}) — ¿sigue disponible?`,
  fr: (url) =>
    `Bonjour ! J'ai vu votre chambre sur Zwihome (${url}) — est-elle toujours disponible ?`,
  it: (url) => `Ciao! Ho visto la tua stanza su Zwihome (${url}) — è ancora disponibile?`,
  pt: (url) => `Olá! Vi seu quarto no Zwihome (${url}) — ainda está disponível?`,
  tr: (url) => `Merhaba! Odanı Zwihome'de gördüm (${url}) — hâlâ boş mu?`,
  vi: (url) => `Xin chào! Tôi thấy phòng của bạn trên Zwihome (${url}) — phòng còn trống không?`,
  hi: (url) => `नमस्ते! मैंने आपका कमरा Zwihome (${url}) पर देखा — क्या यह अभी भी उपलब्ध है?`,
  uz: (url) => `Salom! Xonangizni Zwihome'da ko'rdim (${url}) — hali ham mavjudmi?`,
  ne: (url) => `नमस्कार! मैले तपाईंको कोठा Zwihome (${url}) मा देखेँ — के यो अझै खाली छ?`,
  mn: (url) => `Сайн байна уу! Би өрөөг чинь Zwihome (${url})-с харсан — одоо ч сул байгаа юу?`,
};

/**
 * The language the host wrote the post in. A room whose stored language is
 * missing or unknown is answered in English, the site's own fallback.
 */
export function hostLanguage(language: unknown): Lang {
  return isLang(language) ? language : "en";
}

/** The one-line intro in the host's language, with the room's link. */
export function contactIntroMessage(
  language: unknown,
  listingId: string,
  origin: string = SITE_ORIGIN,
): string {
  return INTRO[hostLanguage(language)](listingLink(listingId, origin));
}
