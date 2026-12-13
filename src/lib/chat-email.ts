/**
 * The mail that says "you have a new message" — wording in all three board
 * languages, plus the preview the recipient sees before opening the chat.
 *
 * Contacts inside a chat are masked in the app until the reader asks for them,
 * so the mail uses the same masking: an address or phone number someone typed
 * never arrives in an inbox unasked.
 */
import { escapeHtml } from "./alerts";
import { maskContacts } from "./chat";
import type { Lang } from "./i18n";

const PREVIEW_LIMIT = 320;

type ChatMailStrings = {
  subject: string;
  intro: string;
  reply: string;
  manage: string;
  manageCta: string;
  safety: string;
  sign: string;
};

export const CHAT_MAIL: Record<Lang, ChatMailStrings> = {
  ko: {
    subject: "새 메시지",
    intro: "Zwihome에서 새 메시지가 도착했어요.",
    reply: "답장하기",
    manage: "이런 채팅 알림 메일을 받지 않으려면 계정에서 '채팅 이메일 알림'을 꺼 주세요.",
    manageCta: "알림 설정",
    safety: "집을 직접 보기 전에는 돈을 보내지 마세요. Zwihome는 결제나 보증금을 중개하지 않아요.",
    sign: "Zwihome — 독일 단기 전대 (쯔비셴)",
  },
  en: {
    subject: "New message",
    intro: "You have a new message on Zwihome.",
    reply: "Reply in Zwihome",
    manage: "To stop these chat emails, turn off Chat email notifications in your account.",
    manageCta: "Notification settings",
    safety:
      "Never send money before you have seen the room in person. Zwihome never handles payments or deposits.",
    sign: "Zwihome — Zwihomeschenmiete in Germany",
  },
  zh: {
    subject: "新消息",
    intro: "你在 Zwihome 收到一条新消息。",
    reply: "在 Zwihome 回复",
    manage: "如不想再收到聊天邮件，请在账户中关闭“聊天邮件通知”。",
    manageCta: "通知设置",
    safety: "没有亲眼看过房子，绝对不要先付钱。Zwihome 从不经手付款或押金。",
    sign: "Zwihome — 德国短租",
  },
  de: {
    subject: "Neue Nachricht",
    intro: "Du hast eine neue Nachricht auf Zwihome.",
    reply: "In Zwihome antworten",
    manage:
      "Um diese Chat-E-Mails zu beenden, schalte die Chat-E-Mail-Benachrichtigungen in deinem Konto aus.",
    manageCta: "Benachrichtigungen",
    safety:
      "Schick nie Geld, bevor du das Zimmer persönlich gesehen hast. Zwihome wickelt keine Zahlungen oder Kautionen ab.",
    sign: "Zwihome — Zwihomeschenmiete in Deutschland",
  },
  ja: {
    subject: "新しいメッセージ",
    intro: "Zwihome に新しいメッセージが届きました。",
    reply: "Zwihome で返信",
    manage:
      "このチャットメールを止めるには、アカウントで「チャットのメール通知」をオフにしてください。",
    manageCta: "通知設定",
    safety: "実際に部屋を見る前に、お金を送らないでください。Zwihome は支払いも敷金も扱いません。",
    sign: "Zwihome — ドイツの短期賃貸",
  },
  es: {
    subject: "Mensaje nuevo",
    intro: "Tienes un mensaje nuevo en Zwihome.",
    reply: "Responder en Zwihome",
    manage:
      "Para dejar de recibir estos correos, desactiva las notificaciones por correo del chat en tu cuenta.",
    manageCta: "Ajustes de notificaciones",
    safety:
      "No envíes dinero antes de ver la habitación en persona. Zwihome nunca gestiona pagos ni fianzas.",
    sign: "Zwihome — Zwihomeschenmiete en Alemania",
  },
  fr: {
    subject: "Nouveau message",
    intro: "Tu as un nouveau message sur Zwihome.",
    reply: "Répondre dans Zwihome",
    manage:
      "Pour arrêter ces e-mails, désactive les notifications de chat par e-mail dans ton compte.",
    manageCta: "Réglages des notifications",
    safety:
      "N'envoie jamais d'argent avant d'avoir vu la chambre en personne. Zwihome ne gère jamais de paiement ni de caution.",
    sign: "Zwihome — Zwihomeschenmiete en Allemagne",
  },
  it: {
    subject: "Nuovo messaggio",
    intro: "Hai un nuovo messaggio su Zwihome.",
    reply: "Rispondi in Zwihome",
    manage: "Per fermare queste e-mail, disattiva le notifiche chat via e-mail nel tuo account.",
    manageCta: "Impostazioni notifiche",
    safety:
      "Non inviare denaro prima di aver visto la stanza di persona. Zwihome non gestisce mai pagamenti né caparre.",
    sign: "Zwihome — Zwihomeschenmiete in Germania",
  },
  pt: {
    subject: "Nova mensagem",
    intro: "Você tem uma nova mensagem no Zwihome.",
    reply: "Responder no Zwihome",
    manage: "Para parar estes e-mails, desative as notificações de chat por e-mail na sua conta.",
    manageCta: "Configurações de notificação",
    safety:
      "Nunca envie dinheiro antes de ver o quarto pessoalmente. O Zwihome nunca lida com pagamentos nem cauções.",
    sign: "Zwihome — Zwihomeschenmiete na Alemanha",
  },
  tr: {
    subject: "Yeni mesaj",
    intro: "Zwihome'de yeni bir mesajın var.",
    reply: "Zwihome'de yanıtla",
    manage: "Bu e-postaları durdurmak için hesabından e-posta sohbet bildirimlerini kapat.",
    manageCta: "Bildirim ayarları",
    safety:
      "Odayı kendi gözünle görmeden para gönderme. Zwihome hiçbir zaman ödeme veya depozito almaz.",
    sign: "Zwihome — Almanya'da Zwischenmiete",
  },
  vi: {
    subject: "Tin nhắn mới",
    intro: "Bạn có một tin nhắn mới trên Zwihome.",
    reply: "Trả lời trong Zwihome",
    manage: "Để dừng các email này, hãy tắt thông báo chat qua email trong tài khoản.",
    manageCta: "Cài đặt thông báo",
    safety:
      "Đừng chuyển tiền trước khi tận mắt xem phòng. Zwihome không bao giờ xử lý thanh toán hay tiền cọc.",
    sign: "Zwihome — Zwihomeschenmiete tại Đức",
  },
  hi: {
    subject: "नया संदेश",
    intro: "Zwihome पर आपके लिए एक नया संदेश है।",
    reply: "Zwihome में जवाब दें",
    manage: "ये ईमेल रोकने के लिए खाते में ईमेल चैट सूचनाएँ बंद करें।",
    manageCta: "सूचना सेटिंग",
    safety: "कमरा खुद देखने से पहले पैसे न भेजें। Zwihome कभी भुगतान या डिपॉज़िट नहीं लेता।",
    sign: "Zwihome — जर्मनी में Zwischenmiete",
  },
  uz: {
    subject: "Yangi xabar",
    intro: "Zwihome'da sizga yangi xabar keldi.",
    reply: "Zwihome'da javob berish",
    manage:
      "Bu xatlarni to'xtatish uchun hisobingizdagi chat pochta ogohlantirishlarini o'chiring.",
    manageCta: "Ogohlantirish sozlamalari",
    safety:
      "Xonani shaxsan ko'rmasdan turib pul yubormang. Zwihome hech qachon to'lov yoki depozitni o'z qo'liga olmaydi.",
    sign: "Zwihome — Seulda qisqa muddatli ijara",
  },
  ne: {
    subject: "नयाँ सन्देश",
    intro: "Zwihome मा तपाईंका लागि नयाँ सन्देश आएको छ।",
    reply: "Zwihome मा जवाफ दिनुहोस्",
    manage: "यी इमेल बन्द गर्न खातामा च्याट इमेल सूचना बन्द गर्नुहोस्।",
    manageCta: "सूचना सेटिङ",
    safety:
      "कोठा आफैं नदेखी कसैलाई पैसा नपठाउनुहोस्। Zwihome ले कहिल्यै भुक्तानी वा धरौटी लिँदैन।",
    sign: "Zwihome — सियोलमा छोटो अवधिको सबलेट",
  },
  mn: {
    subject: "Шинэ мессеж",
    intro: "Zwihome дээр танд шинэ мессеж ирлээ.",
    reply: "Zwihome дээр хариулах",
    manage: "Эдгээр имэйлийг зогсоохын тулд бүртгэл дэх чат имэйл сэрүүлгийг унтраана уу.",
    manageCta: "Сэрүүлгийн тохиргоо",
    safety:
      "Өрөөг биеэр үзэхээсээ өмнө хэзээ ч мөнгө бүү явуулаарай. Zwihome төлбөр, барьцаа мөнгийг хэзээ ч хариуцдаггүй.",
    sign: "Zwihome — Сөүл дэх богино хугацааны дэд түрээс",
  },
};

export type ChatEmailInput = {
  senderName: string;
  listingTitle: string;
  body: string;
  messageUrl: string | null;
  accountUrl: string | null;
  lang: Lang;
};

/** Subject, HTML and plain text for one chat notification. */
export function buildChatEmail({
  senderName,
  listingTitle,
  body,
  messageUrl,
  accountUrl,
  lang,
}: ChatEmailInput): { subject: string; html: string; text: string } {
  const mail = CHAT_MAIL[lang];
  const sender = senderName.trim() === "" ? "Zwihome" : senderName.trim();
  const room = listingTitle.trim();
  const preview = maskContacts(body.trim()).text.slice(0, PREVIEW_LIMIT);

  const subject = `${mail.subject}: ${sender}${room !== "" ? ` — ${room}` : ""}`;

  const text = [
    mail.intro,
    "",
    `${sender}${room !== "" ? ` · ${room}` : ""}`,
    preview,
    "",
    messageUrl ?? "",
    "",
    mail.manage,
    accountUrl ?? "",
    "",
    mail.safety,
    mail.sign,
  ]
    .filter((line, index, all) => !(line === "" && all[index - 1] === ""))
    .join("\n");

  const html = `<!doctype html>
<html lang="${lang}">
  <body style="margin:0;padding:24px;background:#f6f5f2;font-family:system-ui,-apple-system,'Segoe UI',sans-serif;color:#1d1b16">
    <div style="max-width:520px;margin:0 auto;background:#fff;border-radius:16px;padding:24px">
      <p style="margin:0 0 12px;font-size:15px">${escapeHtml(mail.intro)}</p>
      <p style="margin:0 0 8px;font-size:14px;font-weight:600">${escapeHtml(sender)}${
        room !== ""
          ? ` <span style="font-weight:400;color:#6b6557">· ${escapeHtml(room)}</span>`
          : ""
      }</p>
      <p style="margin:0 0 16px;padding:12px 14px;background:#f6f5f2;border-radius:12px;font-size:14px;line-height:1.5;white-space:pre-line">${escapeHtml(preview)}</p>
      ${
        messageUrl
          ? `<p style="margin:0 0 16px"><a href="${escapeHtml(messageUrl)}" style="display:inline-block;background:#1d1b16;color:#fff;text-decoration:none;padding:10px 16px;border-radius:999px;font-size:14px;font-weight:600">${escapeHtml(mail.reply)}</a></p>`
          : ""
      }
      <p style="margin:0 0 4px;font-size:12px;color:#6b6557">${escapeHtml(mail.manage)}</p>
      ${accountUrl ? `<p style="margin:0 0 16px;font-size:12px"><a href="${escapeHtml(accountUrl)}" style="color:#1d1b16">${escapeHtml(mail.manageCta)}</a></p>` : ""}
      <p style="margin:16px 0 0;font-size:12px;color:#6b6557">${escapeHtml(mail.safety)}</p>
      <p style="margin:8px 0 0;font-size:13px;font-weight:600">${escapeHtml(mail.sign)}</p>
    </div>
  </body>
</html>`;

  return { subject, html, text };
}
