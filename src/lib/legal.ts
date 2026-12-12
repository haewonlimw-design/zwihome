/**
 * The legal notice, the privacy policy and the terms of Zwihome.
 *
 * Seoul is not Berlin: there is no Maklerrecht, no § 34c GewO and no
 * Impressumspflicht here, and the board does not broker contracts or take
 * payments. What the pages say is therefore the plain truth about a personal,
 * non-commercial information board: who runs it, what it does not do, what data
 * it touches, and what a visitor agrees to by using it.
 *
 * Korean is the authoritative text; English is written out for the many readers
 * of the board who do not read Korean, and every other board language shows the
 * English text until its own translation exists.
 */
import { LANGS, type Lang } from "./i18n";

export type LegalSection = { heading: string; paragraphs: string[] };

export type LegalLang = Lang;

export type LegalDoc = {
  title: string;
  intro: string;
  sections: LegalSection[];
};

export type LegalPage = "impressum" | "privacy" | "terms";

/**
 * Who runs Zwihome. There is deliberately no company, no register number and
 * no postal address here: the Seoul board is a personal project run from Korea
 * and Germany, and an invented address would be worse than none.
 */
export const OPERATOR = {
  name: "Haewon Lim",
  company: "",
  street: "",
  city: "",
  email: "haewonlim.w@gmail.com",
} as const;

/** The operator as printed on the legal notice: name on one line, mail below. */
export function operatorAddress(_country: string): string {
  return [OPERATOR.name, OPERATOR.email].filter(Boolean).join("\n");
}

/** The same on one line, for the privacy policy's controller sentence. */
export function operatorAddressLine(_country: string): string {
  return `${OPERATOR.name}, ${OPERATOR.email}`;
}

/** The person responsible for the content. */
export function operatorResponsible(): string {
  return `${OPERATOR.name} (${OPERATOR.email})`;
}

const impressum: Partial<Record<LegalLang, LegalDoc>> = {
  ko: {
    title: "운영 안내",
    intro:
      "Zwihome는 서울의 단기 전대 정보를 모아 보여 주는 개인 운영 정보 게시판입니다. 부동산 중개업이 아니며, 어떤 임대차 계약의 당사자도 아닙니다.",
    sections: [
      {
        heading: "운영자",
        paragraphs: [`${OPERATOR.name}`, `이메일: ${OPERATOR.email}`],
      },
      {
        heading: "하는 일",
        paragraphs: [
          "방을 내놓는 사람이 쓴 글을 한곳에 모아 보여 주고, 열두 개 언어로 번역해 읽는 사람의 언어로 보여 줍니다.",
          "매물마다 관리비 포함 월 총액과 전입신고·외국인등록 가능 여부를 표시합니다. 세입자에게 수수료를 받지 않습니다.",
        ],
      },
      {
        heading: "하지 않는 일",
        paragraphs: [
          "Zwihome는 중개·알선·에스크로를 하지 않고, 보증금이나 월세를 대신 받지 않습니다. 방문 확인이나 매물 보증도 하지 않습니다.",
          "계약과 결제는 방을 내놓는 사람과 들어가는 사람 사이에서 직접 이루어집니다.",
        ],
      },
      {
        heading: "게시물 책임",
        paragraphs: [
          "게시물의 내용은 작성자 책임입니다. 잘못된 매물이나 불법 게시물을 발견하면 위 이메일로 알려 주세요. 확인 후 숨기거나 삭제합니다.",
        ],
      },
    ],
  },
  en: {
    title: "Site information",
    intro:
      "Zwihome is a personally run information board that collects short-term sublet posts in Seoul. It is not a real-estate brokerage and is not a party to any lease.",
    sections: [
      { heading: "Operator", paragraphs: [`${OPERATOR.name}`, `Email: ${OPERATOR.email}`] },
      {
        heading: "What it does",
        paragraphs: [
          "It collects what people post about rooms in one place and translates it into twelve languages, shown in the reader's own.",
          "Every room shows its all-in monthly total with utilities included, and whether residence registration (전입신고) and alien registration are possible. Tenants pay no fee.",
        ],
      },
      {
        heading: "What it does not do",
        paragraphs: [
          "Zwihome does not broker, refer or hold funds, does not collect deposits or rent, and does not inspect rooms or guarantee a listing.",
          "Contracts and payments happen directly between the person offering the room and the person taking it.",
        ],
      },
      {
        heading: "Responsibility for posts",
        paragraphs: [
          "What a post says is the poster's responsibility. If you find a room that is wrong or a post that is illegal, write to the address above; it is hidden or removed after a check.",
        ],
      },
    ],
  },
};

const privacy: Partial<Record<LegalLang, LegalDoc>> = {
  ko: {
    title: "개인정보 처리방침",
    intro:
      "Zwihome는 게시판을 보여 주는 데 필요한 최소한의 정보만 다룹니다. 이 문서는 어떤 정보를 왜 다루는지 짧게 설명합니다.",
    sections: [
      {
        heading: "다루는 정보",
        paragraphs: [
          "지금은 회원 가입이 없어 이름·전화번호·주민등록번호를 받지 않습니다. 찜한 매물은 서버가 아니라 쓰는 브라우저(localStorage)에만 저장됩니다.",
          "서버 접속 기록(IP 주소, 브라우저 종류, 시각)이 호스팅 사업자(Netlify)에 남을 수 있습니다.",
          "메일로 연락하면 그 메일 주소와 내용이 답장을 위해 보관됩니다.",
        ],
      },
      {
        heading: "이용 목적",
        paragraphs: [
          "화면 표시, 오류 확인, 문의 응대에만 씁니다. 광고나 판매를 위해 개인정보를 제3자에게 넘기지 않습니다.",
        ],
      },
      {
        heading: "보관과 삭제",
        paragraphs: [
          "문의 메일은 답변이 끝나면 오래 보관하지 않습니다. 자기 정보의 열람·삭제를 원하면 위 이메일로 알려 주세요.",
          "찜 목록은 브라우저 저장 공간을 지우면 바로 사라집니다.",
        ],
      },
      {
        heading: "번역과 외부 서비스",
        paragraphs: [
          "매물 번역문은 게시판에 저장된 글이며, 화면 표시를 위해 글꼴과 지도 타일을 외부에서 불러옵니다.",
          "지도는 OpenStreetMap 타일을 쓰므로 지도 화면을 열면 해당 요청이 외부로 나갑니다.",
        ],
      },
    ],
  },
  en: {
    title: "Privacy",
    intro:
      "Zwihome handles only what it needs to show the board. This page says in short what is collected and why.",
    sections: [
      {
        heading: "What is collected",
        paragraphs: [
          "There are no accounts yet, so no name, phone number or national ID number is collected. Saved rooms sit in your own browser (localStorage), not on a server.",
          "Server access logs (IP address, browser type, time) may be kept by the hosting provider (Netlify).",
          "If you write by email, that address and the message are kept to answer you.",
        ],
      },
      {
        heading: "Why",
        paragraphs: [
          "To render the board, to find errors and to answer your mail. Personal data is not sold or handed to third parties for advertising.",
        ],
      },
      {
        heading: "Keeping and deleting",
        paragraphs: [
          "Mail is not kept longer than answering needs. To read or delete your data, write to the address above.",
          "Clearing your browser's storage removes your saved rooms.",
        ],
      },
      {
        heading: "Translation and outside services",
        paragraphs: [
          "Translations are stored with the board. Fonts and map tiles are loaded from outside providers to draw the page.",
          "The map uses OpenStreetMap tiles, so opening the map sends those requests out.",
        ],
      },
    ],
  },
};

const terms: Partial<Record<LegalLang, LegalDoc>> = {
  ko: {
    title: "이용 약관",
    intro:
      "Zwihome를 쓰면 이 약관에 동의한 것으로 봅니다. 게시판은 정보를 모아 보여 주는 곳이고, 계약의 당사자가 아닙니다.",
    sections: [
      {
        heading: "게시판의 성격",
        paragraphs: [
          "Zwihome는 방을 내놓는 사람과 방을 구하는 사람을 정보로 연결합니다. 중개·알선·보증을 하지 않고, 결제나 보증금을 다루지 않습니다.",
          "매물의 진위, 사진, 가격, 입주 가능 여부는 운영자가 보증하지 않습니다. 계약 전에 직접 확인하세요.",
        ],
      },
      {
        heading: "안전",
        paragraphs: [
          "집을 보기 전에 돈을 보내지 마세요. 보증금을 먼저 요구하거나, 열쇠를 택배로 보내겠다거나, 계좌 이체만 고집하는 글은 사기일 수 있습니다.",
          "의심되는 글은 운영자 메일로 알려 주세요.",
        ],
      },
      {
        heading: "게시물 규칙",
        paragraphs: [
          "허위 매물, 타인의 사진·글 도용, 차별·혐오 표현, 불법적인 내용은 게시할 수 없습니다. 운영자는 이런 글을 사전 통지 없이 숨기거나 삭제할 수 있습니다.",
          "게시물에 대한 책임은 작성자에게 있습니다.",
        ],
      },
      {
        heading: "수수료와 변경",
        paragraphs: [
          "세입자에게 수수료를 받지 않습니다. 게시판 기능과 약관은 바뀔 수 있고, 중요한 변경은 이 페이지에 먼저 적습니다.",
          "서비스는 있는 그대로 제공되며, 중단이나 오류로 생긴 손해에 대해 운영자는 책임을 지지 않습니다.",
        ],
      },
    ],
  },
  en: {
    title: "Terms",
    intro:
      "Using Zwihome means agreeing to these terms. The board collects and shows information; it is not a party to any contract.",
    sections: [
      {
        heading: "What the board is",
        paragraphs: [
          "Zwihome connects the person offering a room with the person looking for one, through information. It does not broker, refer or guarantee, and handles no payments or deposits.",
          "The operator does not guarantee that a room is real, that photos or prices are accurate, or that the dates work. Check before you sign.",
        ],
      },
      {
        heading: "Safety",
        paragraphs: [
          "Do not send money before you have seen the room. A deposit demanded first, keys offered by post, or a demand for bank transfer only can be a scam.",
          "Report a suspicious post to the operator's email.",
        ],
      },
      {
        heading: "Posting rules",
        paragraphs: [
          "No fake listings, no stolen photos or text, no discrimination or hate, no illegal content. The operator may hide or remove such posts without notice.",
          "The poster is responsible for what they post.",
        ],
      },
      {
        heading: "Fees and changes",
        paragraphs: [
          "Tenants pay no fee. Features and these terms may change, and important changes are written on this page first.",
          "The service is provided as it is; the operator is not liable for losses caused by an outage or an error.",
        ],
      },
    ],
  },
};

function byLang(doc: Partial<Record<LegalLang, LegalDoc>>): Record<LegalLang, LegalDoc> {
  return Object.fromEntries(
    LANGS.map((lang) => [lang, doc[lang] ?? (doc.en as LegalDoc)]),
  ) as Record<LegalLang, LegalDoc>;
}

export const LEGAL: Record<LegalPage, Record<LegalLang, LegalDoc>> = {
  impressum: byLang(impressum),
  privacy: byLang(privacy),
  terms: byLang(terms),
};

/** The language shown as the authoritative text under a translated page. */
export const AUTHORITATIVE: LegalLang = "ko";

/** The Korean text, whatever language the reader chose. */
export function legalDoc(page: LegalPage, lang: Lang): LegalDoc {
  return LEGAL[page][lang];
}
