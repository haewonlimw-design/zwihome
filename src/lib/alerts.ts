/**
 * Saved-search email alerts: which new listings match a saved search, what the
 * email says, and the small helpers the search and account screens share.
 *
 * Everything here is pure so it runs in the browser and on the server, and is
 * unit tested in `src/test/alerts.test.ts`. Sending lives in `alerts.server.ts`.
 */
import { cityLabel, locationLabel } from "./cities";
import {
  matchesFilters,
  type Anmeldung,
  type Filterable,
  type Filters,
  type RoomType,
} from "./filters";
import { formatEuro, translate, type Lang, type TKey } from "./i18n";
import { formatDate, stayLabel } from "./listings";

export type AlertScope = "all" | "language";
export type AlertRentType = "warm" | "kalt";

/** One row of `saved_alerts`. The phase-3 columns are nullable so the app keeps
 *  working against a database where migration 0003 has not been applied yet. */
export type Alert = {
  id: string;
  user_id: string;
  language: Lang;
  move_in: string | null;
  move_out: string | null;
  /** Null means all of Germany. */
  city: string | null;
  district: string | null;
  min_rent: number | null;
  max_rent: number | null;
  rent_type: AlertRentType | null;
  deposit: number | null;
  anmeldung: Anmeldung | null;
  furnished: boolean | null;
  room_type: RoomType | null;
  scope: AlertScope | null;
  last_notified_at: string | null;
};

/** The listing fields an alert is matched against. */
export type AlertListing = Filterable & {
  id: string;
  owner_id: string;
  title: string;
};

/** The columns phase 3 adds to `saved_alerts` (migration 0003). */
export const PHASE3_ALERT_COLUMNS = [
  "min_rent",
  "rent_type",
  "deposit",
  "furnished",
  "room_type",
  "scope",
] as const;

/** The saved search read as the search screen's filters. */
export function alertToFilters(alert: Alert): Filters {
  const filters: Filters = {};
  if (typeof alert.move_in === "string" && alert.move_in !== "") filters.from = alert.move_in;
  if (typeof alert.move_out === "string" && alert.move_out !== "") filters.to = alert.move_out;
  if (typeof alert.city === "string" && alert.city !== "") filters.city = alert.city;
  if (typeof alert.district === "string" && alert.district !== "") {
    filters.district = alert.district;
  }
  if (typeof alert.min_rent === "number") filters.min = alert.min_rent;
  if (typeof alert.max_rent === "number") filters.max = alert.max_rent;
  if (alert.rent_type === "kalt") filters.rentType = "kalt";
  if (typeof alert.deposit === "number") filters.deposit = alert.deposit;
  if (alert.anmeldung === "yes" || alert.anmeldung === "no" || alert.anmeldung === "negotiable") {
    filters.anm = alert.anmeldung;
  }
  if (alert.furnished === true) filters.furn = true;
  if (alert.room_type === "wg" || alert.room_type === "studio" || alert.room_type === "flat") {
    filters.type = alert.room_type;
  }
  if (alert.scope === "language") filters.scope = "mine";
  return filters;
}

/**
 * True when a newly published room is what this person asked to hear about.
 * The board rule, dates, district, rent, deposit, Anmeldung, room type and
 * furnished flag are the search screen's own rules (`matchesFilters`), so a
 * saved search and a live search can never drift apart. The poster is never
 * emailed about their own room.
 */
export function matchesAlert(listing: AlertListing, alert: Alert): boolean {
  if (listing.owner_id === alert.user_id) return false;
  return matchesFilters(listing, alertToFilters(alert), alert.language);
}

/** Every saved search that wants this room, newest criteria kept as stored. */
export function matchingAlerts(listing: AlertListing, alerts: Alert[]): Alert[] {
  return alerts.filter((alert) => matchesAlert(listing, alert));
}

function part(value: unknown): string {
  if (value === null || value === undefined || value === "") return "";
  if (typeof value === "boolean") return value ? "1" : "0";
  return String(value);
}

/**
 * One saved search's filters as a single comparable string, so two rows that
 * ask for exactly the same rooms compare equal. A member who tapped "Get email
 * alerts" twice ends up with two identical rows, and without this every new
 * room would be mailed to them twice; the search screen also uses it to leave
 * the existing row alone instead of adding another. Columns a database still
 * lacks read as empty, so the signature works on either migration level.
 */
export function searchSignature(search: Alert | Record<string, unknown>): string {
  const row = search as Record<string, unknown>;
  return [
    "language",
    "move_in",
    "move_out",
    "city",
    "district",
    "min_rent",
    "max_rent",
    "rent_type",
    "deposit",
    "anmeldung",
    "furnished",
    "room_type",
    "scope",
  ]
    .map((column) => part(row[column]))
    .join("|");
}

/**
 * The saved search in one human line, used on the account page and in the
 * email's "you get this because" footnote. Empty parts are left out.
 */
export function alertCriteriaSummary(alert: Alert, lang: Lang): string {
  const parts: string[] = [];
  parts.push(alert.city ? cityLabel(alert.city, lang) : translate(lang, "account.alertAnyCity"));
  if (alert.district) parts.push(alert.district);

  if (typeof alert.max_rent === "number" || typeof alert.min_rent === "number") {
    const rentType = alert.rent_type === "kalt" ? "Kalt" : "Warm";
    if (typeof alert.min_rent === "number" && typeof alert.max_rent === "number") {
      parts.push(`${formatEuro(alert.min_rent)} – ${formatEuro(alert.max_rent)} (${rentType})`);
    } else if (typeof alert.max_rent === "number") {
      parts.push(
        `${translate(lang, "account.alertUpTo", { amount: formatEuro(alert.max_rent) })} (${rentType})`,
      );
    } else if (typeof alert.min_rent === "number") {
      parts.push(`${formatEuro(alert.min_rent)}+ (${rentType})`);
    }
  }

  if (typeof alert.deposit === "number") {
    parts.push(`${translate(lang, "detail.deposit")} ≤ ${formatEuro(alert.deposit)}`);
  }

  if (alert.move_in !== null && alert.move_out !== null) {
    parts.push(
      translate(lang, "account.alertStays", {
        from: formatDate(alert.move_in, lang),
        to: formatDate(alert.move_out, lang),
      }),
    );
  } else {
    parts.push(translate(lang, "account.alertAnyDate"));
  }

  if (alert.anmeldung) {
    const key: TKey =
      alert.anmeldung === "yes"
        ? "filters.yes"
        : alert.anmeldung === "no"
          ? "filters.no"
          : "filters.negotiable";
    parts.push(`${translate(lang, "filters.anmeldung")} ${translate(lang, key)}`);
  }

  if (alert.room_type) {
    const key: TKey =
      alert.room_type === "wg"
        ? "filters.typeWg"
        : alert.room_type === "studio"
          ? "filters.typeStudio"
          : "filters.typeFlat";
    parts.push(translate(lang, key));
  }

  if (alert.furnished === true) parts.push(translate(lang, "filters.furnished"));
  if (alert.scope === "language") parts.push(translate(lang, "filters.scopeMine"));

  return parts.join(" · ");
}

/** PostgREST and Postgres both say "unknown column" differently. */
export function isMissingColumnError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === "PGRST204" || error.code === "42703") return true;
  const message = (error.message ?? "").toLowerCase();
  return message.includes("could not find the") || message.includes("column");
}

/** The same save without the phase-3 columns, for a database still on 0002. */
export function withoutPhase3Columns(row: Record<string, unknown>): Record<string, unknown> {
  const copy: Record<string, unknown> = { ...row };
  for (const column of PHASE3_ALERT_COLUMNS) delete copy[column];
  return copy;
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => {
    switch (character) {
      case "&":
        return "&amp;";
      case "<":
        return "&lt;";
      case ">":
        return "&gt;";
      case '"':
        return "&quot;";
      default:
        return "&#39;";
    }
  });
}

type MailStrings = {
  subjectPrefix: string;
  greeting: string;
  intro: string;
  whyLabel: string;
  view: string;
  manage: string;
  manageCta: string;
  safety: string;
  sign: string;
  footer: string;
  perMonth: string;
};

/** Email wording, kept beside the template so all three languages stay in step. */
export const ALERT_MAIL: Record<Lang, MailStrings> = {
  ko: {
    subjectPrefix: "새 매물",
    greeting: "안녕하세요, Zwihome예요.",
    intro: "저장하신 조건에 맞는 방이 방금 올라왔어요.",
    whyLabel: "저장한 검색",
    view: "매물 보기",
    manage: "알림을 끄거나 조건을 바꾸려면 계정의 '새 매물 이메일 알림'에서 지워 주세요.",
    manageCta: "알림 관리",
    safety: "집을 직접 보기 전에는 돈을 보내지 마세요. Zwihome는 결제나 보증금을 중개하지 않아요.",
    sign: "Zwihome — 독일 단기 전대 (쯔비셴)",
    footer: "이 메일은 Zwihome 계정에 저장한 검색 알림으로 보냈어요.",
    perMonth: "/월",
  },
  en: {
    subjectPrefix: "New room",
    greeting: "Hi, this is Zwihome.",
    intro: "A room that matches your saved search was just posted.",
    whyLabel: "Your search",
    view: "View the room",
    manage:
      "To stop these emails or change the filters, remove the search under Email alerts in your account.",
    manageCta: "Manage alerts",
    safety:
      "Never send money before you have seen the room in person. Zwihome never handles payments or deposits.",
    sign: "Zwihome — Zwihomeschenmiete in Germany",
    footer: "You get this email because of a saved search in your Zwihome account.",
    perMonth: "/month",
  },
  zh: {
    subjectPrefix: "新房源",
    greeting: "你好，这里是 Zwihome。",
    intro: "刚刚发布了符合你保存条件的新房源。",
    whyLabel: "保存的搜索",
    view: "查看房源",
    manage: "要关闭邮件或修改条件，请到账户的“新房源邮件提醒”里删除这条搜索。",
    manageCta: "管理提醒",
    safety: "没有亲眼看过房子，不要先付钱。Zwihome 从不经手付款或押金。",
    sign: "Zwihome — 德国短租",
    footer: "这封邮件来自你 Zwihome 账户里保存的搜索提醒。",
    perMonth: "/月",
  },
  de: {
    subjectPrefix: "Neues Zimmer",
    greeting: "Hallo, hier ist Zwihome.",
    intro: "Gerade wurde ein Zimmer veröffentlicht, das zu deiner gespeicherten Suche passt.",
    whyLabel: "Deine Suche",
    view: "Zimmer ansehen",
    manage:
      "Um diese E-Mails zu beenden oder die Filter zu ändern, lösche die Suche unter E-Mail-Alarme in deinem Konto.",
    manageCta: "Alarme verwalten",
    safety:
      "Schick nie Geld, bevor du das Zimmer persönlich gesehen hast. Zwihome wickelt keine Zahlungen oder Kautionen ab.",
    sign: "Zwihome — Zwihomeschenmiete in Deutschland",
    footer: "Du bekommst diese E-Mail wegen einer gespeicherten Suche in deinem Zwihome-Konto.",
    perMonth: "/Monat",
  },
  ja: {
    subjectPrefix: "新しい部屋",
    greeting: "こんにちは、Zwihome です。",
    intro: "保存した条件に合う部屋がたった今投稿されました。",
    whyLabel: "保存した検索",
    view: "部屋を見る",
    manage:
      "このメールを止める、または条件を変えるには、アカウントの「新着部屋のメール」から検索を削除してください。",
    manageCta: "通知を管理",
    safety: "実際に部屋を見る前に、お金を送らないでください。Zwihome は支払いも敷金も扱いません。",
    sign: "Zwihome — ドイツの短期賃貸",
    footer: "このメールは、Zwihome アカウントに保存した検索通知によるものです。",
    perMonth: "/月",
  },
  es: {
    subjectPrefix: "Habitación nueva",
    greeting: "Hola, soy Zwihome.",
    intro: "Acaban de publicar una habitación que coincide con tu búsqueda guardada.",
    whyLabel: "Tu búsqueda",
    view: "Ver la habitación",
    manage:
      "Para dejar de recibir estos correos o cambiar los filtros, elimina la búsqueda en Avisos por correo de tu cuenta.",
    manageCta: "Gestionar avisos",
    safety:
      "No envíes dinero antes de ver la habitación en persona. Zwihome nunca gestiona pagos ni fianzas.",
    sign: "Zwihome — Zwihomeschenmiete en Alemania",
    footer: "Recibes este correo por una búsqueda guardada en tu cuenta de Zwihome.",
    perMonth: "/mes",
  },
  fr: {
    subjectPrefix: "Nouvelle chambre",
    greeting: "Bonjour, c'est Zwihome.",
    intro: "Une chambre qui correspond à ta recherche enregistrée vient d'être publiée.",
    whyLabel: "Ta recherche",
    view: "Voir la chambre",
    manage:
      "Pour arrêter ces e-mails ou changer les filtres, supprime la recherche dans Alertes e-mail de ton compte.",
    manageCta: "Gérer les alertes",
    safety:
      "N'envoie jamais d'argent avant d'avoir vu la chambre en personne. Zwihome ne gère jamais de paiement ni de caution.",
    sign: "Zwihome — Zwihomeschenmiete en Allemagne",
    footer: "Tu reçois cet e-mail à cause d'une recherche enregistrée dans ton compte Zwihome.",
    perMonth: "/mois",
  },
  it: {
    subjectPrefix: "Nuova stanza",
    greeting: "Ciao, sono Zwihome.",
    intro: "È appena stata pubblicata una stanza che corrisponde alla tua ricerca salvata.",
    whyLabel: "La tua ricerca",
    view: "Vedi la stanza",
    manage:
      "Per fermare queste e-mail o cambiare i filtri, elimina la ricerca in Avvisi e-mail del tuo account.",
    manageCta: "Gestisci gli avvisi",
    safety:
      "Non inviare denaro prima di aver visto la stanza di persona. Zwihome non gestisce mai pagamenti né caparre.",
    sign: "Zwihome — Zwihomeschenmiete in Germania",
    footer: "Ricevi questa e-mail per una ricerca salvata nel tuo account Zwihome.",
    perMonth: "/mese",
  },
  pt: {
    subjectPrefix: "Quarto novo",
    greeting: "Olá, aqui é o Zwihome.",
    intro: "Um quarto que combina com sua busca salva acabou de ser publicado.",
    whyLabel: "Sua busca",
    view: "Ver o quarto",
    manage:
      "Para parar estes e-mails ou mudar os filtros, remova a busca em Alertas por e-mail na sua conta.",
    manageCta: "Gerenciar alertas",
    safety:
      "Nunca envie dinheiro antes de ver o quarto pessoalmente. O Zwihome nunca lida com pagamentos nem cauções.",
    sign: "Zwihome — Zwihomeschenmiete na Alemanha",
    footer: "Você recebe este e-mail por causa de uma busca salva na sua conta Zwihome.",
    perMonth: "/mês",
  },
  tr: {
    subjectPrefix: "Yeni oda",
    greeting: "Merhaba, ben Zwihome.",
    intro: "Kayıtlı aramana uyan bir oda az önce yayınlandı.",
    whyLabel: "Araman",
    view: "Odayı gör",
    manage:
      "Bu e-postaları durdurmak veya filtreleri değiştirmek için hesabındaki E-posta uyarıları bölümünden aramayı sil.",
    manageCta: "Uyarıları yönet",
    safety:
      "Odayı kendi gözünle görmeden para gönderme. Zwihome hiçbir zaman ödeme veya depozito almaz.",
    sign: "Zwihome — Almanya'da Zwischenmiete",
    footer: "Bu e-postayı Zwihome hesabındaki kayıtlı bir arama yüzünden alıyorsun.",
    perMonth: "/ay",
  },
  vi: {
    subjectPrefix: "Phòng mới",
    greeting: "Xin chào, đây là Zwihome.",
    intro: "Một phòng khớp với tìm kiếm đã lưu của bạn vừa được đăng.",
    whyLabel: "Tìm kiếm của bạn",
    view: "Xem phòng",
    manage:
      "Để dừng các email này hoặc đổi bộ lọc, hãy xóa tìm kiếm trong mục Thông báo email của tài khoản.",
    manageCta: "Quản lý thông báo",
    safety:
      "Đừng chuyển tiền trước khi tận mắt xem phòng. Zwihome không bao giờ xử lý thanh toán hay tiền cọc.",
    sign: "Zwihome — Zwihomeschenmiete tại Đức",
    footer: "Bạn nhận email này vì một tìm kiếm đã lưu trong tài khoản Zwihome.",
    perMonth: "/tháng",
  },
  hi: {
    subjectPrefix: "नया कमरा",
    greeting: "नमस्ते, यह Zwihome है।",
    intro: "अभी एक कमरा पोस्ट हुआ है जो आपकी सहेजी खोज से मेल खाता है।",
    whyLabel: "आपकी खोज",
    view: "कमरा देखें",
    manage: "ये ईमेल रोकने या फ़िल्टर बदलने के लिए खाते में ईमेल अलर्ट से खोज हटाएँ।",
    manageCta: "अलर्ट प्रबंधित करें",
    safety: "कमरा खुद देखने से पहले पैसे न भेजें। Zwihome कभी भुगतान या डिपॉज़िट नहीं लेता।",
    sign: "Zwihome — जर्मनी में Zwischenmiete",
    footer: "यह ईमेल आपके Zwihome खाते में सहेजी खोज के कारण भेजा गया है।",
    perMonth: "/माह",
  },
  uz: {
    subjectPrefix: "Yangi xona",
    greeting: "Salom, bu Zwihome.",
    intro: "Siz saqlagan qidiruvga mos keladigan xona endigina joylashtirildi.",
    whyLabel: "Siz saqlagan qidiruv",
    view: "Xonani ko'rish",
    manage:
      "Bu xatlarni to'xtatish yoki filtrlarni o'zgartirish uchun hisobingizdagi pochta ogohlantirishlari bo'limida qidiruvni o'chiring.",
    manageCta: "Ogohlantirishlarni boshqarish",
    safety:
      "Xonani shaxsan ko'rmasdan turib pul yubormang. Zwihome hech qachon to'lov yoki depozitni o'z qo'liga olmaydi.",
    sign: "Zwihome — Seulda qisqa muddatli ijara",
    footer: "Bu xat Zwihome hisobingizda saqlangan qidiruv sababli yuborildi.",
    perMonth: "/oy",
  },
  ne: {
    subjectPrefix: "नयाँ कोठा",
    greeting: "नमस्कार, यो Zwihome हो।",
    intro: "तपाईंले सुरक्षित गर्नुभएको खोजसँग मिल्ने नयाँ कोठा भर्खरै पोस्ट भएको छ।",
    whyLabel: "तपाईंको सुरक्षित खोज",
    view: "कोठा हेर्नुहोस्",
    manage: "यी इमेल बन्द गर्न वा फिल्टर परिवर्तन गर्न, खाताको इमेल अलर्टमा गएर खोज हटाउनुहोस्।",
    manageCta: "अलर्ट व्यवस्थापन",
    safety: "कोठा आफैं नदेखी कसैलाई पैसा नपठाउनुहोस्। Zwihome ले कहिल्यै भुक्तानी वा धरौटी लिँदैन।",
    sign: "Zwihome — सियोलमा छोटो अवधिको सबलेट",
    footer: "तपाईंको Zwihome खातामा सुरक्षित गरिएको खोजका कारण यो इमेल पठाइएको हो।",
    perMonth: "/महिना",
  },
  mn: {
    subjectPrefix: "Шинэ өрөө",
    greeting: "Сайн байна уу, энэ Zwihome байна.",
    intro: "Таны хадгалсан хайлттай тохирох өрөө саяхан нийтлэгдлээ.",
    whyLabel: "Таны хадгалсан хайлт",
    view: "Өрөөг харах",
    manage:
      "Эдгээр имэйлийг зогсоох эсвэл шүүлтүүрээ өөрчлөхийн тулд бүртгэл дэх имэйл сэрүүлэг хэсгээс хайлтаа устгана уу.",
    manageCta: "Сэрүүлэг удирдах",
    safety:
      "Өрөөг биеэр үзэхээсээ өмнө хэзээ ч мөнгө бүү явуулаарай. Zwihome төлбөр, барьцаа мөнгийг хэзээ ч хариуцдаггүй.",
    sign: "Zwihome — Сөүл дэх богино хугацааны дэд түрээс",
    footer: "Zwihome бүртгэлдээ хадгалсан хайлтын улмаас та энэ имэйлийг авч байна.",
    perMonth: "/сар",
  },
};

export type AlertEmail = { subject: string; html: string; text: string };

export type AlertEmailInput = {
  alert: Alert;
  listing: AlertListing;
  /** Listing title in the alert's language (a translation when one exists). */
  title?: string;
  /** Site origin without a trailing slash, e.g. "https://zwi.example". */
  baseUrl: string;
};

/** Absolute link to a page, or null when no site origin is known. */
function link(baseUrl: string, path: string): string | null {
  const base = baseUrl.replace(/\/+$/, "");
  return base === "" ? null : `${base}${path}`;
}

/**
 * The localized "new room" email: title, district, rent, dates, Anmeldung,
 * a link to the room and a link to the account where alerts can be removed.
 * All listing text is escaped — a poster's title is untrusted input.
 */
export function buildAlertEmail({ alert, listing, title, baseUrl }: AlertEmailInput): AlertEmail {
  const lang = alert.language;
  const mail = ALERT_MAIL[lang];
  const roomTitle = title && title.trim() !== "" ? title : listing.title;

  const rent =
    alert.rent_type === "kalt" && typeof listing.rent_kalt === "number"
      ? listing.rent_kalt
      : listing.rent_warm;
  const rentText = `${formatEuro(rent)}${mail.perMonth}`;
  const rentLabel =
    alert.rent_type === "kalt"
      ? translate(lang, "detail.rentKalt")
      : translate(lang, "detail.rentWarm");

  const dates = stayLabel(listing.move_in, listing.move_out, listing.move_out_kind, lang);

  const anmeldung: string | null =
    listing.anmeldung === "yes"
      ? translate(lang, "card.anmeldungYes")
      : listing.anmeldung === "no"
        ? translate(lang, "card.anmeldungNo")
        : translate(lang, "card.anmeldungNegotiable");

  const roomUrl = link(baseUrl, `/listings/${listing.id}`);
  const accountUrl = link(baseUrl, "/account");
  const criteria = alertCriteriaSummary(alert, lang);

  const subject = `${mail.subjectPrefix}: ${roomTitle} — ${locationLabel(listing, lang)}, ${rentText}`;

  const text = [
    mail.greeting,
    "",
    mail.intro,
    "",
    roomTitle,
    `${locationLabel(listing, lang)} · ${rentText} · ${dates} · ${anmeldung}`,
    roomUrl ?? `/listings/${listing.id}`,
    "",
    `${mail.whyLabel}: ${criteria}`,
    mail.manage,
    accountUrl ?? "/account",
    "",
    mail.safety,
    mail.sign,
    mail.footer,
  ].join("\n");

  const html = `<!doctype html>
<html lang="${lang}">
  <body style="margin:0;padding:24px 12px;background:#f5f3ee;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,'Helvetica Neue',Arial,sans-serif;color:#1f2430;">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e6e1d8;border-radius:16px;padding:24px;">
      <p style="margin:0 0 4px;font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#7a7468;">${escapeHtml(mail.subjectPrefix)}</p>
      <h1 style="margin:0 0 8px;font-size:22px;line-height:1.3;">${escapeHtml(roomTitle)}</h1>
      <p style="margin:0 0 16px;font-size:15px;color:#4a4f5c;">${escapeHtml(mail.intro)}</p>
      <table role="presentation" style="width:100%;border-collapse:collapse;font-size:14px;color:#1f2430;">
        <tr><td style="padding:6px 0;color:#7a7468;width:38%;">${escapeHtml(translate(lang, "detail.district"))}</td><td style="padding:6px 0;">${escapeHtml(locationLabel(listing, lang))}</td></tr>
        <tr><td style="padding:6px 0;color:#7a7468;">${escapeHtml(rentLabel)}</td><td style="padding:6px 0;font-weight:600;">${escapeHtml(rentText)}</td></tr>
        <tr><td style="padding:6px 0;color:#7a7468;">${escapeHtml(translate(lang, "detail.period"))}</td><td style="padding:6px 0;">${escapeHtml(dates)}</td></tr>
        <tr><td style="padding:6px 0;color:#7a7468;">${escapeHtml(translate(lang, "detail.anmeldung"))}</td><td style="padding:6px 0;">${escapeHtml(anmeldung)}</td></tr>
      </table>
      ${
        roomUrl
          ? `<p style="margin:20px 0 0;"><a href="${escapeHtml(roomUrl)}" style="display:inline-block;padding:12px 20px;border-radius:999px;background:#1f2430;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;">${escapeHtml(mail.view)}</a></p>`
          : ""
      }
      <hr style="border:none;border-top:1px solid #e6e1d8;margin:24px 0 16px;" />
      <p style="margin:0 0 4px;font-size:12px;color:#7a7468;">${escapeHtml(mail.whyLabel)}</p>
      <p style="margin:0 0 12px;font-size:13px;color:#4a4f5c;">${escapeHtml(criteria)}</p>
      <p style="margin:0;font-size:13px;color:#4a4f5c;">${escapeHtml(mail.manage)} ${
        accountUrl
          ? `<a href="${escapeHtml(accountUrl)}" style="color:#1f2430;">${escapeHtml(mail.manageCta)}</a>`
          : ""
      }</p>
      <p style="margin:16px 0 0;font-size:12px;line-height:1.6;color:#7a7468;">${escapeHtml(mail.safety)}</p>
    </div>
    <p style="max-width:520px;margin:12px auto 0;font-size:11px;line-height:1.6;color:#8c8778;">
      ${escapeHtml(mail.footer)} · ${escapeHtml(mail.sign)}
    </p>
  </body>
</html>`;

  return { subject, html, text };
}
