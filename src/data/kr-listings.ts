/**
 * The rooms Zwihome opens with.
 *
 * There is no separate Seoul database yet, so the board reads this file: five
 * realistic Seoul sublets, marked `[샘플]` in every language, so the first
 * screen is not empty while real rooms are collected. Each room carries the
 * fields a live row would carry, including the 관리비 포함 total and whether
 * 전입신고 / 외국인등록 is possible, and translations in the languages the
 * board speaks.
 *
 * When the Seoul database is connected, `loadListings` in `listings.server.ts`
 * swaps this list for the table and nothing else changes.
 */
import type { Listing } from "@/lib/listings";

const PHOTO = (id: string) => `https://images.unsplash.com/photo-${id}?w=1200&h=900&fit=crop&q=80`;

function translations(
  language: Listing["language"],
  rows: { lang: Listing["language"]; title: string; description: string }[],
) {
  return rows.filter((row) => row.lang !== language);
}

const hongdae: Listing = {
  id: "1f0c4a38-6d21-4e0a-9a3f-2b7c5d1e0a01",
  owner_id: "8a7d3c21-4b55-4f0e-8d92-6c1a2f3e4b01",
  owner_name: "샘플 호스트",
  owner_verified: "student",
  owner_org: "Hongik University",
  title: "[샘플] 홍대입구역 3분 · 채광 좋은 풀옵션 원룸 (관리비 포함)",
  description:
    "홍대입구역에서 걸어서 3분, 채광 좋은 원룸입니다. 월세에 관리비와 인터넷이 모두 포함되어 있고, 전입신고와 외국인등록이 가능합니다. 침대·책상·냉장고·세탁기·에어컨까지 갖춰져 바로 입주할 수 있습니다. 2027년 1월부터 6월까지 단기로 계약합니다.",
  city: "Mapo · Hongdae/Sinchon",
  district: "서교동",
  move_in: "2027-01-05",
  move_out: "2027-06-30",
  move_out_kind: "fixed",
  rent_warm: 650000,
  price_unit: "month",
  rent_kalt: null,
  deposit: 5000000,
  size_sqm: 20,
  external_contact: null,
  anmeldung: "yes",
  furnished: true,
  room_type: "studio",
  language: "ko",
  visibility: "all",
  only_original_language: false,
  status: "active",
  view_count: 128,
  contact_click_count: 0,
  favorite_count: 0,
  featured_until: null,
  lat: 37.5546,
  lng: 126.9233,
  photos: [
    PHOTO("1522708323590-d24dbb6b0267"),
    PHOTO("1502672260266-1c1ef2d93688"),
    PHOTO("1484154218962-a197022b5858"),
  ],
  created_at: "2026-12-11T09:20:00Z",
  fees_included: true,
  sample: true,
  translations: translations("ko", [
    {
      lang: "en",
      title: "[Sample] Bright studio 3 min from Hongdae Station, fully furnished (utilities included)",
      description:
        "A bright studio three minutes on foot from Hongdae Station. The monthly rent includes utilities and internet, and residence registration (전입신고) and alien registration are possible. Bed, desk, fridge, washing machine and air conditioning are all there, so you can move in right away. Short lease from January to June 2027.",
    },
    {
      lang: "zh",
      title: "[示例] 弘大入口站步行3分钟 · 采光好、家电齐全的单间（含管理费）",
      description:
        "距离弘大入口站步行3分钟，采光良好的单间。月租已包含管理费和网费，可办理迁入申报和外国人登录。床、书桌、冰箱、洗衣机、空调齐全，可立即入住。2027年1月至6月短期出租。",
    },
    {
      lang: "ja",
      title: "[サンプル] 弘大入口駅から徒歩3分・日当たり良好、家具家電付きワンルーム（管理費込み）",
      description:
        "弘大入口駅から徒歩3分、日当たりの良いワンルームです。家賃に管理費とインターネット代が含まれ、転入届と外国人登録が可能です。ベッド・机・冷蔵庫・洗濯機・エアコン完備ですぐ入居できます。2027年1月から6月までの短期契約です。",
    },
    {
      lang: "de",
      title: "[Beispiel] Helles, möbliertes Studio, 3 Min. vom Bahnhof Hongdae (Nebenkosten inklusive)",
      description:
        "Helles Studio, drei Gehminuten vom Bahnhof Hongdae. Die Miete enthält Nebenkosten und Internet; Wohnsitzmeldung (전입신고) und Ausländerregistrierung sind möglich. Bett, Schreibtisch, Kühlschrank, Waschmaschine und Klimaanlage sind dabei. Kurzzeitmiete von Januar bis Juni 2027.",
    },
    {
      lang: "es",
      title: "[Ejemplo] Estudio luminoso y amueblado a 3 min de la estación de Hongdae (gastos incluidos)",
      description:
        "Estudio luminoso a tres minutos a pie de la estación de Hongdae. La renta incluye gastos e internet, y se puede hacer el registro de residencia y el de extranjeros. Incluye cama, escritorio, nevera, lavadora y aire acondicionado. Alquiler corto de enero a junio de 2027.",
    },
    {
      lang: "fr",
      title: "[Exemple] Studio lumineux et meublé à 3 min de la station Hongdae (charges comprises)",
      description:
        "Studio lumineux à trois minutes à pied de la station Hongdae. Le loyer comprend les charges et internet ; la déclaration de résidence et l'enregistrement des étrangers sont possibles. Lit, bureau, réfrigérateur, machine à laver et climatisation inclus. Location courte de janvier à juin 2027.",
    },
    {
      lang: "it",
      title: "[Esempio] Studio luminoso e arredato a 3 min dalla stazione di Hongdae (spese incluse)",
      description:
        "Studio luminoso a tre minuti a piedi dalla stazione di Hongdae. L'affitto include spese e internet; sono possibili la registrazione di residenza e quella per stranieri. Letto, scrivania, frigo, lavatrice e aria condizionata inclusi. Affitto breve da gennaio a giugno 2027.",
    },
    {
      lang: "pt",
      title: "[Exemplo] Estúdio luminoso e mobiliado a 3 min da estação de Hongdae (despesas incluídas)",
      description:
        "Estúdio luminoso a três minutos a pé da estação de Hongdae. O aluguel inclui despesas e internet, e é possível fazer o registro de residência e o de estrangeiros. Cama, mesa, geladeira, máquina de lavar e ar-condicionado incluídos. Aluguel curto de janeiro a junho de 2027.",
    },
    {
      lang: "tr",
      title: "[Örnek] Hongdae istasyonuna 3 dk, aydınlık ve eşyalı stüdyo (aidat dahil)",
      description:
        "Hongdae istasyonuna yürüyerek 3 dakika, aydınlık bir stüdyo. Kirada aidat ve internet dahil; ikamet kaydı ve yabancı kaydı yapılabilir. Yatak, masa, buzdolabı, çamaşır makinesi ve klima dahil. Ocak–Haziran 2027 arası kısa süreli kiralık.",
    },
    {
      lang: "vi",
      title: "[Mẫu] Studio sáng sủa, đầy đủ nội thất cách ga Hongdae 3 phút (đã gồm phí quản lý)",
      description:
        "Studio sáng sủa, cách ga Hongdae 3 phút đi bộ. Tiền thuê đã gồm phí quản lý và internet; có thể đăng ký cư trú và đăng ký người nước ngoài. Có giường, bàn, tủ lạnh, máy giặt và điều hòa. Cho thuê ngắn hạn từ tháng 1 đến tháng 6 năm 2027.",
    },
    {
      lang: "hi",
      title: "[नमूना] होन्गदे स्टेशन से 3 मिनट, रोशनीदार और पूरी तरह सुसज्जित स्टूडियो (मेंटेनेंस शामिल)",
      description:
        "होंगदे स्टेशन से पैदल 3 मिनट पर रोशनीदार स्टूडियो। किराए में मेंटेनेंस और इंटरनेट शामिल हैं, और निवास पंजीकरण तथा विदेशी पंजीकरण संभव है। बेड, डेस्क, फ्रिज, वॉशिंग मशीन और एयर कंडीशनर शामिल हैं। जनवरी से जून 2027 तक छोटी अवधि का किराया।",
    },
  ]),
};

const anam: Listing = {
  id: "2b1d5e49-7f32-4a1b-8c04-3d8e6f2a1b02",
  owner_id: "9b8e4d32-5c66-4a1f-9ea3-7d2b3a4f5c02",
  owner_name: "샘플 호스트",
  owner_verified: "student",
  owner_org: "Korea University",
  title: "[샘플] 고려대 정문 5분 · 보증금 낮은 학생 원룸 (관리비 포함)",
  description:
    "고려대 정문에서 걸어서 5분, 조용한 주택가의 원룸입니다. 보증금 300만 원에 월 48만 원, 관리비와 수도·인터넷이 포함된 금액입니다. 전입신고 가능하고, 외국인등록도 함께 도와드립니다. 2027년 1월부터 8월까지 살 수 있습니다.",
  city: "Seongbuk · Anam/KU",
  district: "안암동",
  move_in: "2027-01-10",
  move_out: "2027-08-31",
  move_out_kind: "fixed",
  rent_warm: 480000,
  price_unit: "month",
  rent_kalt: null,
  deposit: 3000000,
  size_sqm: 16,
  external_contact: null,
  anmeldung: "yes",
  furnished: true,
  room_type: "studio",
  language: "ko",
  visibility: "all",
  only_original_language: false,
  status: "active",
  view_count: 86,
  contact_click_count: 0,
  favorite_count: 0,
  featured_until: null,
  lat: 37.5868,
  lng: 127.0294,
  photos: [PHOTO("1502672260266-1c1ef2d93688"), PHOTO("1554995207-c18c203602cb")],
  created_at: "2026-12-10T14:05:00Z",
  fees_included: true,
  sample: true,
  translations: translations("ko", [
    {
      lang: "en",
      title: "[Sample] Student studio 5 min from Korea University's main gate (utilities included)",
      description:
        "A studio in a quiet residential street, five minutes on foot from Korea University's main gate. Deposit ₩3,000,000 and ₩480,000 a month, with utilities, water and internet included. Residence registration is possible, and we help with alien registration too. Available from January to August 2027.",
    },
    {
      lang: "zh",
      title: "[示例] 高丽大学正门步行5分钟 · 押金低的学生单间（含管理费）",
      description:
        "位于安静住宅区，距高丽大学正门步行5分钟的单间。押金300万韩元，月租48万韩元，已含管理费、水费和网费。可办理迁入申报，也可协助办理外国人登录。2027年1月至8月可入住。",
    },
    {
      lang: "ja",
      title: "[サンプル] 高麗大学正門から徒歩5分・保証金が低めの学生向けワンルーム（管理費込み）",
      description:
        "静かな住宅街、高麗大学正門から徒歩5分のワンルームです。保証金300万ウォン、月48万ウォンで、管理費・水道・インターネット込みです。転入届が可能で、外国人登録もお手伝いします。2027年1月から8月まで入居できます。",
    },
  ]),
};

const gangnam: Listing = {
  id: "3c2e6f5a-8a43-4b2c-9d15-4e9f7a3b2c03",
  owner_id: "ac9f5e43-6d77-4b2a-8fb4-8e3c4b5a6d03",
  owner_name: "샘플 호스트",
  owner_verified: "work",
  owner_org: "Gangnam office",
  title: "[샘플] 강남역 도보 7분 · 풀옵션 오피스텔 (관리비 포함)",
  description:
    "강남역에서 도보 7분, 보안 데스크가 있는 오피스텔입니다. 월 95만 원에 관리비·인터넷·정수기가 포함되어 있고, 냉장고·세탁기·에어컨·침대가 모두 있습니다. 전입신고는 협의 가능하며, 2027년 1월부터 6월까지 단기 계약을 받습니다.",
  city: "Gangnam",
  district: "역삼동",
  move_in: "2027-01-02",
  move_out: "2027-06-30",
  move_out_kind: "fixed",
  rent_warm: 950000,
  price_unit: "month",
  rent_kalt: null,
  deposit: 10000000,
  size_sqm: 24,
  external_contact: null,
  anmeldung: "negotiable",
  furnished: true,
  room_type: "studio",
  language: "ko",
  visibility: "all",
  only_original_language: false,
  status: "active",
  view_count: 203,
  contact_click_count: 0,
  favorite_count: 0,
  featured_until: null,
  lat: 37.5004,
  lng: 127.0359,
  photos: [
    PHOTO("1560448204-e02f11c3d0e2"),
    PHOTO("1556909114-f6e7ad7d3136"),
    PHOTO("1556020685-ae41abfc9365"),
  ],
  created_at: "2026-12-12T02:40:00Z",
  fees_included: true,
  sample: true,
  translations: translations("ko", [
    {
      lang: "en",
      title: "[Sample] Fully furnished officetel 7 min from Gangnam Station (utilities included)",
      description:
        "An officetel with a security desk, seven minutes on foot from Gangnam Station. ₩950,000 a month includes utilities, internet and a water purifier, and there is a fridge, washing machine, air conditioning and bed. Residence registration is negotiable. Short lease from January to June 2027.",
    },
    {
      lang: "zh",
      title: "[示例] 江南站步行7分钟 · 家电齐全的写字楼公寓（含管理费）",
      description:
        "设有保安前台，距江南站步行7分钟的写字楼公寓。月租95万韩元，含管理费、网费和净水器，配有冰箱、洗衣机、空调和床。迁入申报可协商。2027年1月至6月短期出租。",
    },
    {
      lang: "ja",
      title: "[サンプル] 江南駅から徒歩7分・家具家電付きオフィステル（管理費込み）",
      description:
        "警備デスクのあるオフィステルで、江南駅から徒歩7分です。月95万ウォンに管理費・インターネット・浄水器が含まれ、冷蔵庫・洗濯機・エアコン・ベッドがあります。転入届は相談可能です。2027年1月から6月までの短期契約です。",
    },
    {
      lang: "de",
      title: "[Beispiel] Voll möbliertes Officetel, 7 Min. vom Bahnhof Gangnam (Nebenkosten inklusive)",
      description:
        "Ein Officetel mit Sicherheitsdesk, sieben Gehminuten vom Bahnhof Gangnam. ₩950.000 im Monat enthalten Nebenkosten, Internet und einen Wasserfilter; Kühlschrank, Waschmaschine, Klimaanlage und Bett sind vorhanden. Wohnsitzmeldung nach Absprache. Kurzzeitmiete von Januar bis Juni 2027.",
    },
    {
      lang: "es",
      title: "[Ejemplo] Officetel amueblado a 7 min de la estación de Gangnam (gastos incluidos)",
      description:
        "Officetel con recepción de seguridad a siete minutos a pie de la estación de Gangnam. ₩950.000 al mes incluyen gastos, internet y purificador de agua; hay nevera, lavadora, aire acondicionado y cama. Registro de residencia negociable. Alquiler corto de enero a junio de 2027.",
    },
    {
      lang: "fr",
      title: "[Exemple] Officetel meublé à 7 min de la station Gangnam (charges comprises)",
      description:
        "Officetel avec accueil de sécurité à sept minutes à pied de la station Gangnam. ₩950 000 par mois comprennent les charges, internet et un purificateur d'eau ; réfrigérateur, machine à laver, climatisation et lit inclus. Déclaration de résidence à négocier. Location courte de janvier à juin 2027.",
    },
    {
      lang: "it",
      title: "[Esempio] Officetel arredato a 7 min dalla stazione di Gangnam (spese incluse)",
      description:
        "Officetel con portineria a sette minuti a piedi dalla stazione di Gangnam. ₩950.000 al mese includono spese, internet e depuratore d'acqua; ci sono frigo, lavatrice, aria condizionata e letto. Registrazione di residenza da concordare. Affitto breve da gennaio a giugno 2027.",
    },
    {
      lang: "pt",
      title: "[Exemplo] Officetel mobiliado a 7 min da estação de Gangnam (despesas incluídas)",
      description:
        "Officetel com portaria a sete minutos a pé da estação de Gangnam. ₩950.000 por mês incluem despesas, internet e purificador de água; há geladeira, máquina de lavar, ar-condicionado e cama. Registro de residência a combinar. Aluguel curto de janeiro a junho de 2027.",
    },
    {
      lang: "tr",
      title: "[Örnek] Gangnam istasyonuna 7 dk, tam eşyalı officetel (aidat dahil)",
      description:
        "Güvenlik görevlisi bulunan bir officetel; Gangnam istasyonuna yürüyerek 7 dakika. Aylık ₩950.000'a aidat, internet ve su arıtıcısı dahil; buzdolabı, çamaşır makinesi, klima ve yatak var. İkamet kaydı görüşülebilir. Ocak–Haziran 2027 arası kısa süreli kiralık.",
    },
    {
      lang: "vi",
      title: "[Mẫu] Officetel đầy đủ nội thất cách ga Gangnam 7 phút (đã gồm phí quản lý)",
      description:
        "Officetel có lễ tân bảo vệ, cách ga Gangnam 7 phút đi bộ. ₩950.000 một tháng đã gồm phí quản lý, internet và máy lọc nước; có tủ lạnh, máy giặt, điều hòa và giường. Đăng ký cư trú có thể thương lượng. Cho thuê ngắn hạn từ tháng 1 đến tháng 6 năm 2027.",
    },
    {
      lang: "hi",
      title: "[नमूना] गैंगनम स्टेशन से 7 मिनट, पूरी तरह सुसज्जित ऑफिसटेल (मेंटेनेंस शामिल)",
      description:
        "सुरक्षा डेस्क वाला ऑफिसटेल, गैंगनम स्टेशन से पैदल 7 मिनट। ₩950,000 प्रति माह में मेंटेनेंस, इंटरनेट और वॉटर प्यूरीफायर शामिल हैं; फ्रिज, वॉशिंग मशीन, एयर कंडीशनर और बेड मौजूद हैं। निवास पंजीकरण पर बात की जा सकती है। जनवरी से जून 2027 तक छोटी अवधि का किराया।",
    },
  ]),
};

const seongsu: Listing = {
  id: "4d3f7a6b-9b54-4c3d-a026-5fa08b4c3d04",
  owner_id: "bd0a6f54-7e88-4c3b-9ac5-9f4d5c6b7e04",
  owner_name: "샘플 호스트",
  owner_verified: "none",
  owner_org: null,
  title: "[샘플] 성수 카페거리 · 리모델링한 스튜디오 (관리비 포함)",
  description:
    "성수동 카페거리 근처, 새로 리모델링한 스튜디오입니다. 월 78만 원에 관리비와 인터넷이 포함되어 있고, 빈티지 가구와 침대가 있습니다. 전입신고 가능하며 2027년 2월부터 7월까지 단기로 계약합니다.",
  city: "Seongdong · Seongsu",
  district: "성수동",
  move_in: "2027-02-01",
  move_out: "2027-07-31",
  move_out_kind: "fixed",
  rent_warm: 780000,
  price_unit: "month",
  rent_kalt: null,
  deposit: 5000000,
  size_sqm: 22,
  external_contact: null,
  anmeldung: "yes",
  furnished: true,
  room_type: "studio",
  language: "ko",
  visibility: "all",
  only_original_language: false,
  status: "active",
  view_count: 64,
  contact_click_count: 0,
  favorite_count: 0,
  featured_until: null,
  lat: 37.5439,
  lng: 127.0549,
  photos: [PHOTO("1493809842364-78817add7ffb"), PHOTO("1595526114035-0d45ed16cfbf")],
  created_at: "2026-12-09T11:30:00Z",
  fees_included: true,
  sample: true,
  translations: translations("ko", [
    {
      lang: "en",
      title: "[Sample] Renovated studio by Seongsu's café street (utilities included)",
      description:
        "A newly renovated studio near the café street in Seongsu-dong. ₩780,000 a month includes utilities and internet, with vintage furniture and a bed. Residence registration is possible. Short lease from February to July 2027.",
    },
    {
      lang: "zh",
      title: "[示例] 圣水咖啡街 · 全新装修的Studio（含管理费）",
      description:
        "位于圣水洞咖啡街附近，新装修的Studio。月租78万韩元，含管理费和网费，配有复古家具和床。可办理迁入申报。2027年2月至7月短期出租。",
    },
  ]),
};

const hyehwa: Listing = {
  id: "5e4a8b7c-0c65-4d4e-b137-60b19c5d4e05",
  owner_id: "ce1b7a65-8f99-4d4c-8bd6-a05e6d7c8f05",
  owner_name: "샘플 호스트",
  owner_verified: "student",
  owner_org: "Sungkyunkwan University",
  title: "[샘플] 혜화역 2분 · 3인 셰어하우스 1인실 (관리비 포함)",
  description:
    "혜화역에서 2분, 대학로 골목의 3인 셰어하우스 1인실입니다. 월 55만 원에 관리비·수도·인터넷이 포함되고, 공용 주방과 거실을 함께 씁니다. 전입신고는 협의 가능하며, 2027년 1월부터 6월까지 지낼 수 있습니다.",
  city: "Jongno · Hyehwa",
  district: "혜화동",
  move_in: "2027-01-15",
  move_out: "2027-06-30",
  move_out_kind: "fixed",
  rent_warm: 550000,
  price_unit: "month",
  rent_kalt: null,
  deposit: 2000000,
  size_sqm: 12,
  external_contact: null,
  anmeldung: "negotiable",
  furnished: true,
  room_type: "wg",
  language: "ko",
  visibility: "all",
  only_original_language: false,
  status: "active",
  view_count: 47,
  contact_click_count: 0,
  favorite_count: 0,
  featured_until: null,
  lat: 37.5824,
  lng: 127.0021,
  photos: [PHOTO("1554995207-c18c203602cb"), PHOTO("1616486338812-3dadae4b4ace")],
  created_at: "2026-12-08T08:15:00Z",
  fees_included: true,
  sample: true,
  translations: translations("ko", [
    {
      lang: "en",
      title: "[Sample] One room in a 3-person share house 2 min from Hyehwa Station (utilities included)",
      description:
        "One room in a three-person share house in a Daehangno side street, two minutes from Hyehwa Station. ₩550,000 a month includes utilities, water and internet, with a shared kitchen and living room. Residence registration is negotiable. Available January to June 2027.",
    },
    {
      lang: "zh",
      title: "[示例] 惠化站2分钟 · 三人合租公寓单间（含管理费）",
      description:
        "位于大学路小巷、距惠化站2分钟的三人合租公寓单间。月租55万韩元，含管理费、水费和网费，共用厨房和客厅。迁入申报可协商。2027年1月至6月可入住。",
    },
  ]),
};

const gwanak: Listing = {
  id: "6f5b9c8d-1d76-4e5f-c248-71c2ad6e5f06",
  owner_id: "df2c8b76-9a00-4e5d-9ce7-b16f7e8d9a06",
  owner_name: "샘플 호스트",
  owner_verified: "none",
  owner_org: null,
  title: "[샘플] 서울대입구역 6분 · 조용한 원룸 (관리비 포함)",
  description:
    "서울대입구역에서 6분, 관악구 주택가의 조용한 원룸입니다. 월 42만 원에 관리비와 인터넷이 포함되어 있습니다. 전입신고는 어렵지만 단기 체류에는 문제없고, 2027년 1월부터 3월까지 계약합니다.",
  city: "Gwanak · SNU",
  district: "봉천동",
  move_in: "2027-01-03",
  move_out: "2027-03-31",
  move_out_kind: "fixed",
  rent_warm: 420000,
  price_unit: "month",
  rent_kalt: null,
  deposit: 2000000,
  size_sqm: 14,
  external_contact: null,
  anmeldung: "no",
  furnished: false,
  room_type: "studio",
  language: "ko",
  visibility: "all",
  only_original_language: false,
  status: "active",
  view_count: 39,
  contact_click_count: 0,
  favorite_count: 0,
  featured_until: null,
  lat: 37.4819,
  lng: 126.9425,
  photos: [PHOTO("1556909114-f6e7ad7d3136"), PHOTO("1484154218962-a197022b5858")],
  created_at: "2026-12-07T16:45:00Z",
  fees_included: true,
  sample: true,
  translations: translations("ko", [
    {
      lang: "en",
      title: "[Sample] Quiet studio 6 min from Seoul National University Station (utilities included)",
      description:
        "A quiet studio in a Gwanak residential street, six minutes from Seoul National University Station. ₩420,000 a month includes utilities and internet. Residence registration is not possible, which is fine for a short stay. Lease from January to March 2027.",
    },
    {
      lang: "zh",
      title: "[示例] 首尔大入口站6分钟 · 安静的单间（含管理费）",
      description:
        "位于冠岳区住宅街、距首尔大入口站6分钟的安静单间。月租42万韩元，含管理费和网费。不可办理迁入申报，短期居住无妨。2027年1月至3月出租。",
    },
  ]),
};

/** Every room the Seoul board opens with. */
export const KR_LISTINGS: Listing[] = [gangnam, hongdae, anam, seongsu, hyehwa, gwanak];
