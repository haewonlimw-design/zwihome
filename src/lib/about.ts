/**
 * What `/about` and `/contact` say, in the fifteen board languages.
 *
 * Only facts are written down — who runs Zwihome, why it exists, what it does
 * not do — because an about page that oversells is the first thing a suspicious
 * student stops trusting. The Seoul board is new: it opens with sample rooms,
 * charges no tenant fee, shows the utilities-included total and says whether
 * 전입신고 / 외국인등록 is possible on each room.
 *
 * The operator writes under "W", not a real name and not an instrument: the
 * legal notice carries the legal name, and the about page is a person talking
 * to students, not an identity document. Keep it that way in every language.
 */
import { LANGS, type Lang } from "./i18n";
import { OPERATOR } from "./legal";

export type InfoSection = { heading: string; paragraphs: string[] };

export type InfoDoc = {
  title: string;
  intro: string;
  sections: InfoSection[];
  /** The last line, signed by the operator; printed after the sections. */
  outro?: string;
};

/** The one address Zwihome answers on. */
export const CONTACT_EMAIL = OPERATOR.email;

const about: Record<Lang, InfoDoc> = {
  ko: {
    title: "쯔비홈 소개",
    intro:
      "쯔비홈은 서울의 단기 전대 매물을 한곳에 모은 무료 게시판입니다. 회사가 아니라 유학생 한 사람이 직접 만들고 운영합니다.",
    outro: "여러분의 서울 생활이 조금 더 수월해지면 좋겠습니다. 감사합니다. W",
    sections: [
      {
        heading: "만든 사람",
        paragraphs: [
          "안녕하세요, 베를린에서 음악을 공부하는 W입니다. 몇 달 살 방을 구하는 데 연습만큼 많은 시간을 썼고, 같은 어려움을 서울에서 겪는 친구들을 보며 이 게시판을 만들었습니다.",
          "쯔비홈에는 사무실도 팀도 없습니다. 기획하고 만들고 운영하는 일을 제가 혼자 합니다. 사이트가 작고 규칙이 짧은 것도 그래서입니다.",
        ],
      },
      {
        heading: "왜 만들었나",
        paragraphs: [
          "서울에 몇 달 살 방을 구하려면 커뮤니티 여러 곳을 동시에 읽고, 아직 익숙하지 않은 언어로 글을 쓰고, 화면 너머의 사람이 정말 그 사람인지 짐작해야 합니다. 같은 방이 여러 곳에 올라오고, 괜찮은 글은 새 글에 밀려 사라집니다.",
          "쯔비홈은 그 글들을 게시판 하나에 모읍니다. 세입자에게는 수수료를 받지 않고, 방을 내놓는 사람과 들어가는 사람이 중개인 없이 직접 만나도록 합니다.",
          "매물은 열다섯 개 언어로 번역되어 읽는 사람의 언어로 보입니다. 월세는 관리비까지 포함한 총액으로 보여 주고, 전입신고·외국인등록이 가능한지도 매물마다 표시합니다.",
        ],
      },
      {
        heading: "쯔비홈이 하지 않는 일",
        paragraphs: [
          "쯔비홈은 부동산 중개인이 아니고 어떤 계약의 당사자도 아닙니다. 수수료나 보증금을 받지 않고, 방값 결제를 대신 처리하지도 않으며, 집을 직접 확인하거나 매물을 보증하지도 않습니다. 계약은 방을 내놓는 사람과 들어가는 사람 사이에서만 정해집니다.",
          "누구에게든 돈을 보내기 전에 안전 수칙을 꼭 읽어 주세요. 보증금을 먼저 보내라는 요구, 집을 보기 전의 결제, 택배로 열쇠를 보내겠다는 말은 대표적인 사기 수법입니다.",
        ],
      },
    ],
  },
  en: {
    title: "About Zwihome",
    intro:
      "Zwihome is a free notice board for short-term sublets in Seoul, built and run by one student rather than a company.",
    outro: "I hope this makes your time in Seoul a little easier. Thank you! — W",
    sections: [
      {
        heading: "Who stands behind Zwihome",
        paragraphs: [
          "Hi, I'm W. I study music in Berlin, and finding a room for a few months has taken as much of my time as practising ever did. Watching friends hit the same wall in Seoul is why this board exists.",
          "Zwihome has no office and no team. I planned it, built it and keep it running myself — which is also why the site is small and the rules are short.",
        ],
      },
      {
        heading: "Why it exists",
        paragraphs: [
          "Finding a room for a few months in Seoul means reading several communities at once, writing in a language you are still learning, and guessing whether the person behind the screen is who they say they are. The same room is posted in several places, and good posts vanish under new ones.",
          "Zwihome puts those posts on one board. Tenants pay no fee, and the person offering the room meets the person taking it directly, with no broker in between.",
          "Every room is translated into fifteen languages and shown in the reader's own. The rent is the all-in monthly total, utilities included, and each room says whether residence registration (전입신고) and alien registration are possible.",
        ],
      },
      {
        heading: "What Zwihome does not do",
        paragraphs: [
          "Zwihome is not a broker and not a party to any contract. We take no fee and no deposit, never handle rent payments, and do not inspect rooms or guarantee a listing. The agreement is between the person offering the room and the person taking it.",
          "Please read the safety rules before sending anyone money. A deposit demanded first, payment before you have seen the room, and keys promised by post are the usual scams.",
        ],
      },
    ],
  },
  zh: {
    title: "关于 Zwihome",
    intro: "Zwihome 是一个免费的首尔短租转租信息板，由一名学生而非公司运营。",
    outro: "希望它能让你的首尔生活轻松一点。谢谢！— W",
    sections: [
      {
        heading: "谁在做 Zwihome",
        paragraphs: [
          "你好，我是 W，在柏林学音乐。找几个月的房子花掉了我练琴之外最多的时间，看到朋友们在首尔遇到同样的难题，于是做了这个信息板。",
          "Zwihome 没有办公室，也没有团队，从规划到运营都是我一个人，所以网站很小，规则也很短。",
        ],
      },
      {
        heading: "为什么做",
        paragraphs: [
          "在首尔找几个月的房子，要同时看好几个社区、用还不熟练的语言写消息，还要猜屏幕那边的人是不是本人。同一间房出现在好几个地方，好的帖子很快被新帖淹没。",
          "Zwihome 把这些帖子集中到一个信息板。租客不需要付手续费，房东和租客直接联系，没有中间人。",
          "每条房源都会翻译成十五种语言，并用读者的语言显示。租金显示为含管理费的每月总额，每条房源都标注能否办理迁入申报和外国人登录。",
        ],
      },
      {
        heading: "Zwihome 不做什么",
        paragraphs: [
          "Zwihome 不是中介，也不是任何合同的一方。我们不收手续费和押金，不代收租金，也不实地查看或担保房源。合同只在房东和租客之间成立。",
          "给任何人汇款之前，请先阅读安全须知。先要押金、看房前付款、说把钥匙寄给你，都是常见的诈骗手法。",
        ],
      },
    ],
  },
  de: {
    title: "Über Zwihome",
    intro:
      "Zwihome ist ein kostenloses schwarzes Brett für kurze Untermieten in Seoul — von einem Studenten gebaut und betrieben, nicht von einer Firma.",
    outro: "Ich hoffe, es macht deine Zeit in Seoul ein wenig leichter. Danke! — W",
    sections: [
      {
        heading: "Wer hinter Zwihome steht",
        paragraphs: [
          "Hallo, ich bin W und studiere Musik in Berlin. Ein Zimmer für ein paar Monate zu finden hat mich so viel Zeit gekostet wie das Üben. Dass Freunde in Seoul vor derselben Wand stehen, ist der Grund für dieses Board.",
          "Zwihome hat kein Büro und kein Team. Ich habe es geplant, gebaut und halte es selbst am Laufen — deshalb ist die Seite klein und die Regeln sind kurz.",
        ],
      },
      {
        heading: "Warum es das gibt",
        paragraphs: [
          "Ein Zimmer für ein paar Monate in Seoul zu finden heißt: mehrere Communities gleichzeitig lesen, in einer Sprache schreiben, die man noch lernt, und raten, ob die Person hinter dem Bildschirm die ist, für die sie sich ausgibt.",
          "Zwihome legt diese Anzeigen auf ein Board. Mieter zahlen keine Gebühr, und wer das Zimmer anbietet, trifft die Person, die es nimmt, direkt — ohne Makler dazwischen.",
          "Jedes Zimmer wird in fünfzehn Sprachen übersetzt und in der Sprache der Leserin gezeigt. Die Miete ist der Monatsbetrag inklusive Nebenkosten, und jedes Zimmer sagt, ob Wohnsitzmeldung (전입신고) und Ausländerregistrierung möglich sind.",
        ],
      },
      {
        heading: "Was Zwihome nicht tut",
        paragraphs: [
          "Zwihome ist kein Makler und keine Vertragspartei. Wir nehmen keine Gebühr und keine Kaution, wickeln keine Mietzahlungen ab und prüfen keine Zimmer. Der Vertrag entsteht allein zwischen Vermieter und Mieter.",
          "Bitte lies die Sicherheitsregeln, bevor du jemandem Geld schickst. Kaution im Voraus, Zahlung vor der Besichtigung und Schlüssel per Post sind die üblichen Betrugsmuster.",
        ],
      },
    ],
  },
  ja: {
    title: "Zwihome について",
    intro:
      "Zwihome はソウルの短期サブレットを一か所に集めた無料の掲示板です。会社ではなく、一人の学生が作って運営しています。",
    outro: "ソウルでの暮らしが少し楽になればうれしいです。ありがとうございます。— W",
    sections: [
      {
        heading: "運営している人",
        paragraphs: [
          "こんにちは、W です。ベルリンで音楽を勉強しています。数か月だけ住む部屋を探すのに、練習と同じくらいの時間を使いました。ソウルで同じ壁にぶつかる友人を見て、この掲示板を作りました。",
          "Zwihome に事務所もチームもありません。企画・制作・運営を一人でしています。サイトが小さく、ルールが短いのもそのためです。",
        ],
      },
      {
        heading: "なぜ作ったか",
        paragraphs: [
          "ソウルで数か月の部屋を探すには、複数のコミュニティを同時に読み、まだ慣れない言語で書き、画面の向こうの人が本人かどうかを推し量る必要があります。同じ部屋がいくつもの場所に載り、良い投稿は新しい投稿に埋もれます。",
          "Zwihome はそれらの投稿を一つの掲示板にまとめます。借りる人は手数料なし、貸す人と借りる人が仲介者なしで直接やり取りします。",
          "各物件は十五言語に翻訳され、読む人の言語で表示されます。家賃は管理費込みの毎月総額で、転入届・外国人登録が可能かどうかも物件ごとに表示します。",
        ],
      },
      {
        heading: "Zwihome がしないこと",
        paragraphs: [
          "Zwihome は不動産業者ではなく、契約の当事者でもありません。手数料や保証金を受け取らず、家賃の決済も代行せず、部屋の確認や物件の保証もしません。契約は貸す人と借りる人の間だけで成立します。",
          "誰かにお金を送る前に、安全のルールを必ず読んでください。先に保証金を求められた、内見前の支払い、鍵を郵送するという話は典型的な詐欺です。",
        ],
      },
    ],
  },
  es: {
    title: "Sobre Zwihome",
    intro:
      "Zwihome es un tablón gratuito de subarriendos cortos en Seúl, creado y mantenido por un estudiante, no por una empresa.",
    outro: "Espero que te haga la vida en Seúl un poco más fácil. ¡Gracias! — W",
    sections: [
      {
        heading: "Quién está detrás",
        paragraphs: [
          "Hola, soy W y estudio música en Berlín. Encontrar una habitación por unos meses me costó tanto tiempo como practicar. Ver a amigos con el mismo problema en Seúl es la razón de este tablón.",
          "Zwihome no tiene oficina ni equipo: lo planeé, lo construí y lo mantengo yo solo. Por eso el sitio es pequeño y las reglas son breves.",
        ],
      },
      {
        heading: "Por qué existe",
        paragraphs: [
          "Buscar una habitación por unos meses en Seúl significa leer varias comunidades a la vez, escribir en un idioma que aún estás aprendiendo y adivinar si la persona al otro lado es quien dice ser.",
          "Zwihome reúne esos anuncios en un solo tablón. Quien alquila no paga comisión y quien ofrece la habitación habla directamente con quien la toma, sin intermediarios.",
          "Cada anuncio se traduce a quince idiomas y se muestra en el idioma del lector. La renta es el total mensual con gastos incluidos y cada anuncio indica si es posible el registro de residencia (전입신고) y el de extranjeros.",
        ],
      },
      {
        heading: "Lo que Zwihome no hace",
        paragraphs: [
          "Zwihome no es una agencia ni forma parte de ningún contrato. No cobramos comisión ni depósito, no gestionamos pagos y no inspeccionamos ni garantizamos los anuncios.",
          "Lee las normas de seguridad antes de enviar dinero: depósito por adelantado, pago antes de ver la habitación y llaves por correo son los fraudes habituales.",
        ],
      },
    ],
  },
  fr: {
    title: "À propos de Zwihome",
    intro:
      "Zwihome est un tableau gratuit de sous-locations courtes à Séoul, créé et tenu par un étudiant, pas par une entreprise.",
    outro: "J'espère que cela rendra ton séjour à Séoul un peu plus simple. Merci ! — W",
    sections: [
      {
        heading: "Qui est derrière Zwihome",
        paragraphs: [
          "Bonjour, je suis W et j'étudie la musique à Berlin. Trouver une chambre pour quelques mois m'a pris autant de temps que mes répétitions. Voir mes amis à Séoul buter sur le même problème est à l'origine de ce tableau.",
          "Zwihome n'a ni bureau ni équipe : je l'ai conçu, construit et je le fais tourner seul. C'est aussi pourquoi le site est petit et les règles courtes.",
        ],
      },
      {
        heading: "Pourquoi il existe",
        paragraphs: [
          "Chercher une chambre pour quelques mois à Séoul, c'est lire plusieurs communautés en même temps, écrire dans une langue qu'on apprend encore et deviner si la personne derrière l'écran est bien celle qu'elle prétend être.",
          "Zwihome réunit ces annonces sur un seul tableau. Le locataire ne paie pas de frais et la personne qui propose la chambre rencontre directement celle qui la prend, sans intermédiaire.",
          "Chaque annonce est traduite en quinze langues et s'affiche dans la langue du lecteur. Le loyer est le total mensuel, charges comprises, et chaque annonce indique si la déclaration de résidence (전입신고) et l'enregistrement des étrangers sont possibles.",
        ],
      },
      {
        heading: "Ce que Zwihome ne fait pas",
        paragraphs: [
          "Zwihome n'est ni une agence ni une partie au contrat. Nous ne prenons ni frais ni caution, ne traitons aucun paiement et ne vérifions pas les logements.",
          "Lis les règles de sécurité avant d'envoyer de l'argent : caution demandée d'avance, paiement avant la visite et clés envoyées par la poste sont les arnaques habituelles.",
        ],
      },
    ],
  },
  it: {
    title: "Informazioni su Zwihome",
    intro:
      "Zwihome è una bacheca gratuita per subaffitti brevi a Seul, creata e gestita da uno studente, non da un'azienda.",
    outro: "Spero che ti renda il soggiorno a Seul un po' più semplice. Grazie! — W",
    sections: [
      {
        heading: "Chi c'è dietro Zwihome",
        paragraphs: [
          "Ciao, sono W e studio musica a Berlino. Trovare una stanza per qualche mese mi è costato quanto le ore di studio. Vedere amici a Seul con lo stesso problema è il motivo di questa bacheca.",
          "Zwihome non ha ufficio né team: l'ho ideata, costruita e la porto avanti da solo. Per questo il sito è piccolo e le regole sono brevi.",
        ],
      },
      {
        heading: "Perché esiste",
        paragraphs: [
          "Cercare una stanza per qualche mese a Seul significa leggere più community insieme, scrivere in una lingua che stai ancora imparando e indovinare se chi sta dall'altra parte è davvero chi dice di essere.",
          "Zwihome raccoglie quegli annunci in un'unica bacheca. Chi affitta non paga commissioni e chi offre la stanza incontra direttamente chi la prende, senza intermediari.",
          "Ogni annuncio è tradotto in quindici lingue e mostrato nella lingua del lettore. L'affitto è il totale mensile spese incluse e ogni stanza indica se sono possibili la registrazione di residenza (전입신고) e quella per stranieri.",
        ],
      },
      {
        heading: "Cosa Zwihome non fa",
        paragraphs: [
          "Zwihome non è un'agenzia né una parte del contratto. Non prendiamo commissioni né cauzioni, non gestiamo pagamenti e non verifichiamo gli alloggi.",
          "Leggi le regole di sicurezza prima di inviare denaro: cauzione in anticipo, pagamento prima della visita e chiavi per posta sono le truffe più comuni.",
        ],
      },
    ],
  },
  pt: {
    title: "Sobre o Zwihome",
    intro:
      "O Zwihome é um mural gratuito de sublocação curta em Seul, criado e mantido por um estudante, não por uma empresa.",
    outro: "Espero que deixe sua vida em Seul um pouco mais fácil. Obrigado! — W",
    sections: [
      {
        heading: "Quem está por trás",
        paragraphs: [
          "Olá, sou W e estudo música em Berlim. Encontrar um quarto por alguns meses me custou tanto tempo quanto estudar. Ver amigos em Seul com o mesmo problema é o motivo deste mural.",
          "O Zwihome não tem escritório nem equipe: planejei, construí e mantenho tudo sozinho. Por isso o site é pequeno e as regras são curtas.",
        ],
      },
      {
        heading: "Por que existe",
        paragraphs: [
          "Procurar um quarto por alguns meses em Seul significa ler várias comunidades ao mesmo tempo, escrever num idioma que ainda está aprendendo e adivinhar se a pessoa do outro lado é quem diz ser.",
          "O Zwihome reúne esses anúncios num só mural. Quem aluga não paga taxa e quem oferece o quarto fala direto com quem vai morar, sem intermediário.",
          "Cada anúncio é traduzido para quinze idiomas e exibido no idioma do leitor. O aluguel é o total mensal com despesas incluídas e cada quarto indica se é possível o registro de residência (전입신고) e o de estrangeiros.",
        ],
      },
      {
        heading: "O que o Zwihome não faz",
        paragraphs: [
          "O Zwihome não é agência nem parte de contrato. Não cobramos taxa nem caução, não processamos pagamentos e não verificamos os imóveis.",
          "Leia as regras de segurança antes de enviar dinheiro: caução adiantada, pagamento antes da visita e chaves pelo correio são os golpes comuns.",
        ],
      },
    ],
  },
  tr: {
    title: "Zwihome hakkında",
    intro:
      "Zwihome, Seul'deki kısa süreli kiralamaları bir araya getiren ücretsiz bir ilan panosudur; bir şirket değil, bir öğrenci tarafından yapılıp yönetiliyor.",
    outro: "Seul'deki zamanını biraz kolaylaştırmasını umuyorum. Teşekkürler! — W",
    sections: [
      {
        heading: "Zwihome'nin arkasında kim var",
        paragraphs: [
          "Merhaba, ben W, Berlin'de müzik okuyorum. Birkaç aylık bir oda bulmak bana çalışmak kadar zaman kaybettirdi. Seul'de aynı duvara çarpan arkadaşlarımı görünce bu panoyu kurdum.",
          "Zwihome'nin ofisi de ekibi de yok: planladım, yaptım ve tek başıma yönetiyorum. Site bu yüzden küçük, kurallar kısa.",
        ],
      },
      {
        heading: "Neden var",
        paragraphs: [
          "Seul'de birkaç aylık oda aramak, aynı anda birkaç topluluğu okumak, hâlâ öğrendiğin bir dilde yazmak ve ekranın öbür tarafındakinin gerçekten o kişi olup olmadığını tahmin etmek demek.",
          "Zwihome bu ilanları tek bir panoda toplar. Kiracı ücret ödemez; odayı veren ile alan aracısız doğrudan görüşür.",
          "Her ilan on beş dile çevrilir ve okuyanın dilinde görünür. Kira, aidat dahil aylık toplamdır ve her oda ikamet kaydı (전입신고) ile yabancı kaydının mümkün olup olmadığını söyler.",
        ],
      },
      {
        heading: "Zwihome ne yapmaz",
        paragraphs: [
          "Zwihome bir emlakçı değil, hiçbir sözleşmenin tarafı değil. Ücret ya da depozito almıyoruz, kira ödemesi almıyoruz, odayı denetlemiyor ve ilanı garanti etmiyoruz.",
          "Birine para göndermeden önce güvenlik kurallarını okuyun: peşin depozito, odayı görmeden ödeme ve anahtarı kargo ile gönderme sözü en yaygın dolandırıcılıklardır.",
        ],
      },
    ],
  },
  vi: {
    title: "Về Zwihome",
    intro:
      "Zwihome là bảng tin miễn phí cho thuê lại ngắn hạn ở Seoul, do một sinh viên tự làm và vận hành, không phải công ty.",
    outro: "Mong rằng nó giúp thời gian ở Seoul của bạn nhẹ nhàng hơn một chút. Cảm ơn! — W",
    sections: [
      {
        heading: "Ai đứng sau Zwihome",
        paragraphs: [
          "Chào bạn, mình là W, đang học nhạc ở Berlin. Tìm một căn phòng vài tháng tốn của mình nhiều thời gian như lúc luyện tập. Thấy bạn bè ở Seoul gặp cùng khó khăn là lý do mình làm bảng tin này.",
          "Zwihome không có văn phòng cũng không có đội ngũ: mình tự lên kế hoạch, làm và vận hành. Vì thế trang nhỏ và luật ngắn.",
        ],
      },
      {
        heading: "Vì sao có Zwihome",
        paragraphs: [
          "Tìm phòng vài tháng ở Seoul nghĩa là đọc nhiều cộng đồng cùng lúc, viết bằng ngôn ngữ còn đang học và đoán xem người phía bên kia có đúng là họ không.",
          "Zwihome gom những tin đó vào một bảng. Người thuê không mất phí, người cho thuê gặp trực tiếp người thuê, không qua trung gian.",
          "Mỗi tin được dịch sang mười lăm ngôn ngữ và hiển thị theo ngôn ngữ người đọc. Tiền thuê là tổng mỗi tháng đã gồm phí quản lý, và mỗi phòng ghi rõ có thể đăng ký cư trú (전입신고) và đăng ký người nước ngoài hay không.",
        ],
      },
      {
        heading: "Zwihome không làm gì",
        paragraphs: [
          "Zwihome không phải môi giới và không phải bên của hợp đồng. Chúng mình không thu phí hay tiền cọc, không xử lý thanh toán và không kiểm tra nhà.",
          "Hãy đọc quy tắc an toàn trước khi chuyển tiền: đòi cọc trước, trả tiền trước khi xem nhà và hứa gửi chìa khóa qua bưu điện là những chiêu lừa phổ biến.",
        ],
      },
    ],
  },
  hi: {
    title: "Zwihome के बारे में",
    intro:
      "Zwihome सियोल में छोटी अवधि के सबलेट के लिए एक मुफ़्त नोटिस बोर्ड है, जिसे किसी कंपनी ने नहीं, एक छात्र ने बनाया और चलाया है।",
    outro: "उम्मीद है यह सियोल में आपका समय थोड़ा आसान बनाएगा। धन्यवाद! — W",
    sections: [
      {
        heading: "Zwihome के पीछे कौन है",
        paragraphs: [
          "नमस्ते, मैं W हूँ और बर्लिन में संगीत पढ़ता हूँ। कुछ महीनों के लिए कमरा ढूँढने में मुझे रियाज़ जितना समय लगा। सियोल में दोस्तों को वही परेशानी होते देखकर यह बोर्ड बनाया।",
          "Zwihome का न दफ़्तर है न टीम: योजना, निर्माण और संचालन मैं अकेले करता हूँ। इसलिए साइट छोटी है और नियम कम।",
        ],
      },
      {
        heading: "यह क्यों है",
        paragraphs: [
          "सियोल में कुछ महीनों का कमरा ढूँढने का मतलब है कई समुदायों को एक साथ पढ़ना, ऐसी भाषा में लिखना जो अभी सीख रहे हैं, और अंदाज़ा लगाना कि स्क्रीन के पार वाला व्यक्ति वही है जो कहता है।",
          "Zwihome उन पोस्टों को एक बोर्ड पर लाता है। किरायेदार को कोई शुल्क नहीं, और कमरा देने वाला सीधे लेने वाले से बात करता है, बीच में कोई दलाल नहीं।",
          "हर कमरा पंद्रह भाषाओं में अनूदित होकर पढ़ने वाले की भाषा में दिखता है। किराया मेंटेनेंस सहित मासिक कुल है, और हर कमरा बताता है कि निवास पंजीकरण (전입신고) और विदेशी पंजीकरण संभव है या नहीं।",
        ],
      },
      {
        heading: "Zwihome क्या नहीं करता",
        paragraphs: [
          "Zwihome दलाल नहीं है और किसी अनुबंध का पक्ष नहीं। हम शुल्क या जमानत नहीं लेते, किराया भुगतान नहीं करते, कमरे नहीं देखते और लिस्टिंग की गारंटी नहीं देते।",
          "किसी को पैसा भेजने से पहले सुरक्षा नियम पढ़ें: पहले जमानत माँगना, कमरा देखने से पहले भुगतान और डाक से चाबी भेजने का वादा आम धोखाधड़ी हैं।",
        ],
      },
    ],
  },
  uz: {
    title: "Zwihome haqida",
    intro:
      "Zwihome — Seuldagi qisqa muddatli qisman ijaraga beriladigan uylar uchun bepul eʼlonlar taxtasi boʻlib, kompaniya tomonidan emas, bir talaba tomonidan yasalgan va yuritiladi.",
    outro: "Umid qilamanki, bu Seuldagi vaqtingizni biroz osonlashtiradi. Rahmat! — W",
    sections: [
      {
        heading: "Zwihome ortida kim turibdi",
        paragraphs: [
          "Salom, men W. Berlinda musiqa yoʻnalishida oʻqiyman, bir necha oyga xona topishga ketgan vaqt musiqa mashgʻulotlarimchalik koʻp vaqtimni oldi. Doʻstlarimning Seulda xuddi shunday muammoga duch kelishini koʻrganim uchun ham bu eʼlonlar taxtasi yaratilgan.",
          "Zwihomeʼning ofisi ham, jamoasi ham yoʻq. Uni oʻzim rejalashtirdim, yasadim va oʻzim yuritib turibman — sayt kichik va qoidalari qisqa ekanligining sababi ham shunda.",
        ],
      },
      {
        heading: "U nima maqsadda yaratilgan",
        paragraphs: [
          "Seulda bir necha oyga xona topish bir vaqtning oʻzida bir nechta jamoat sahifalarini oʻqishni, hali oʻrganayotgan tilingizda yozishni va ekran ortidagi odam oʻzi aytgan kishi ekanligini taxmin qilishni anglatadi. Xuddi shu xona bir nechta joyga joylashtiriladi va yaxshi eʼlonlar yangilari ostida koʻrinmay qoladi.",
          "Zwihome bu eʼlonlarni bitta taxtaga toʻplaydi. Ijarachilar hech qanday haq toʻlamaydi va xonani taklif qilayotgan kishi uni olayotgan kishi bilan vositachisiz, toʻgʻridan-toʻgʻri uchrashadi.",
          "Har bir xona oʻn besh tilga tarjima qilinib, oʻquvchining oʻz tilida koʻrsatiladi. Ijara haqi — kommunal xizmatlar qoʻshilgan holda oylik umumiy summa boʻlib, har bir xonada turar joyni roʻyxatdan oʻtkazish (전입신고) va chet ellik sifatida roʻyxatdan oʻtish mumkinligi koʻrsatilgan.",
        ],
      },
      {
        heading: "Zwihome nima qilmaydi",
        paragraphs: [
          "Zwihome vositachi ham emas, biron bir shartnomaning tarafi ham emas. U hech qanday haq yoki depozit olmaydi, ijara toʻlovlarini hech qachon boshqarmaydi, xonalarni tekshirmaydi va eʼlonlarga kafolat bermaydi. Kelishuv faqat xonani taklif qiluvchi va uni oluvchi shaxs oʻrtasida boʻladi.",
          "Iltimos, kimgadir pul yuborishdan oldin xavfsizlik qoidalarini oʻqing. Oldindan talab qilinadigan depozit, xonani koʻrmasdan turib toʻlov qilish va pochta orqali vaʼda qilingan kalitlar odatiy firibgarliklardir.",
        ],
      },
    ],
  },
  ne: {
    title: "Zwihome को बारेमा",
    intro:
      "Zwihome सियोलमा छोटो अवधिको सबलेट को लागि एउटा नि:शुल्क नोटिस बोर्ड हो, जसलाई कुनै कम्पनीले नभई एक विद्यार्थीले बनाएर सञ्चालन गरेका हुन्।",
    outro: "यसले सियोलमा तपाईंको समय केही सजिलो बनाउनेछ भन्ने आशा गर्छु। धन्यवाद! — W",
    sections: [
      {
        heading: "Zwihome को पछाडि को हुनुहुन्छ",
        paragraphs: [
          "नमस्कार, म W हुँ। म बर्लिनमा संगीत अध्ययन गर्छु, र केही महिनाको लागि कोठा खोज्दा अभ्यास गरे जत्तिकै समय लाग्यो। सियोलमा साथीहरूले पनि उस्तै समस्या भोगिरहेको देखेर यो बोर्ड बनेको हो।",
          "Zwihome को कुनै अफिस र टिम छैन। मैले नै यसको योजना बनाएको हुँ, बनाएको हुँ र आफैं चलाइरहेको छु — त्यसैले यो साइट सानो छ र नियमहरू पनि छोटकरी छन्।",
        ],
      },
      {
        heading: "यो किन छ",
        paragraphs: [
          "सियोलमा केही महिनाको लागि कोठा खोज्नु भनेको एकैपटक धेरै समुदायहरू पढ्नु, तपाईंले सिकिरहनुभएको भाषामा लेख्नु र पर्दा पछाडिको मान्छे उसले भने जस्तै हो कि होइन भनेर अनुमान गर्नु हो। एउटै कोठा धेरै ठाउँमा पोस्ट गरिएको हुन्छ, र राम्रा पोस्टहरू नयाँ पोस्टहरूको तल हराउँछन्।",
          "Zwihome ले ती पोस्टहरूलाई एउटै बोर्डमा राख्छ। भाडामा बस्नेहरूले कुनै शुल्क तिर्नुपर्दैन, र कोठा दिने व्यक्तिले कोठा लिने व्यक्तिलाई बीचमा कोही दलाल बिना सीधै भेट्छ।",
          "प्रत्येक कोठा पन्ध्रवटा भाषामा अनुवाद गरिएको हुन्छ र पाठकको आफ्नै भाषामा देखाइन्छ। भाडा भनेको युटिलिटीसहितको कुल मासिक रकम हो, र प्रत्येक कोठामा बसोबास दर्ता (전입신고) र विदेशी दर्ता सम्भव छ कि छैन भनेर उल्लेख गरिएको हुन्छ।",
        ],
      },
      {
        heading: "Zwihome ले के गर्दैन",
        paragraphs: [
          "Zwihome कुनै दलाल होइन र कुनै पनि सम्झौताको पक्ष पनि होइन। यसले कुनै शुल्क वा धरौटी लिँदैन, भाडाको भुक्तानी कहिल्यै ह्यान्डल गर्दैन, र कोठा निरीक्षण गर्ने वा लिस्टing को ग्यारेन्टी गर्ने काम गर्दैन। सम्झौता कोठा प्रस्ताव गर्ने व्यक्ति र यसलाई लिने व्यक्तिबीच हुन्छ।",
          "कसैलाई पनि पैसा पठाउनु अघि कृपया सुरक्षा नियमहरू पढ्नुहोस्। पहिले धरौटी मागिनु, कोठा नदेखी पैसा तिर्नु, र हुलाकबाट साँचो पठाइन्छ भन्नु सामान्य ठगीहरू हुन्।",
        ],
      },
    ],
  },
  mn: {
    title: "Zwihome-ийн тухай",
    intro:
      "Zwihome бол Сөүл дэх богино хугацааны түрээсийн зар түгээх үнэгүй самбар юм. Компани биш, ганц оюутан өөрөө хийж ажиллуулдаг.",
    outro:
      "Энэ нь Сөүлд өнгөрүүлэх цагийг тань бага ч гэсэн хөнгөвчилнө гэж найдаж байна. Баярлалаа! — W",
    sections: [
      {
        heading: "Zwihome-ийн ард хэн байдаг вэ",
        paragraphs: [
          "Сайн байна уу, би W байна. Би Берлинд хөгжим судалдаг юм. Хэдхэн сарын байр олох гэдэг хөгжим давтсанаас ч илүү цаг авдаг байсан. Сөүлд найзууд маань яг ижилхэн асуудалтай тулгарч байгааг хараад энэ самбарыг үүсгэсэн юм.",
          "Zwihome ямар ч оффис, баг хамт олон байхгүй. Би өөрөө төлөвлөж, хийж, мөн өөрөө ажиллуулдаг. Тийм учраас сайт нь жижигхэн, дүрэм нь ч цөөхөн байдаг юм.",
        ],
      },
      {
        heading: "Яагаад энэ бий болсон бэ",
        paragraphs: [
          "Сөүлд хэдхэн сарын хугацаатай байр олохын тулд хэд хэдэн олон нийтийн бүлгэмд зэрэг нэвтэрч, дөнгөж сурч байгаа хэлээрээ бичиж, дэлгэцийн цаана байгаа хүн үнэхээр хэлсэн хүн нь мөн эсэхийг таах хэрэгтэй болдог. Нэг ижил байрыг олон газар байршуулдаг бөгөөд сайн зарууд шинэ заруудын дор дарагдаад алга болчихдог.",
          "Zwihome эдгээр зарууд нэг самбарт цуглуулдаг. Түрээслэгч ямар ч шимтгэл төлөхгүй бөгөөд байр санал болгож буй хүн түрээслэгчтэйгээ ямар ч зуучлагчгүйгээр шууд холбогддог.",
          "Өрөө бүрийг арван таван хэл рүү орчуулж, уншигч өөрийнхөө хэлээр үзэх боломжтой. Түрээс нь ашиглалтын зардал багтсан сарын нийт дүн байх ба өрөө бүр дээр оршин суугчдын бүртгэл (전입신고) болон гадаадын иргэний бүртгэл хийлгэх боломжтой эсэхийг бичсэн байдаг.",
        ],
      },
      {
        heading: "Zwihome-ийн хийдэггүй зүйлс",
        paragraphs: [
          "Zwihome бол зуучлагч биш бөгөөд ямар нэгэн гэрээний оролцогч тал биш юм. Ямар ч шимтгэл, барьцаа авдаггүй, түрээсийн төлбөрийг хэзээ ч зохицуулдаггүй бөгөөд өрөөг шалгаж үздэггүй, жагсаалтыг баталгаажуулдаггүй. Тохиролцоо нь зөвхөн байр санал болгож буй хүн болон түүнийг авч буй хүний хооронд явагдана.",
          "Хэнд ч мөнгө явуулахаасаа өмнө аюулгүй байдлын дүрэмтэй танилцана уу. Урьдчилан барьцаа нэхэх, байрыг нь хараагүй байхад төлбөр төлүүлэх, түлхүүрийг шуудангаар явуулна гэж амлах зэрэг нь ердийн л залилангийн арга байдаг.",
        ],
      },
    ],
  },
};

const contact: Partial<Record<Lang, InfoDoc>> = {
  ko: {
    title: "쯔비홈에 연락하기",
    intro:
      "궁금한 점, 잘못된 매물, 불편한 점을 메일로 알려 주세요. 혼자 운영하지만 가능한 한 빨리 답장합니다.",
    sections: [
      {
        heading: "메일",
        paragraphs: [`운영자 메일: ${OPERATOR.email}`],
      },
      {
        heading: "이런 메일을 보내 주세요",
        paragraphs: [
          "매물이 사라졌는데 글이 남아 있는 경우, 사기로 의심되는 글, 번역이 이상한 경우, 개인정보 삭제 요청을 받습니다.",
          "메일에는 매물 주소(링크)를 함께 적어 주시면 훨씬 빨리 확인할 수 있습니다.",
        ],
      },
    ],
  },
  en: {
    title: "Contact Zwihome",
    intro:
      "Write if something is wrong, unclear or missing. It is run by one person, but every mail gets an answer as soon as possible.",
    sections: [
      { heading: "Email", paragraphs: [`Operator email: ${OPERATOR.email}`] },
      {
        heading: "What to write about",
        paragraphs: [
          "A room that is gone but still listed, a post that looks like a scam, a translation that reads oddly, or a request to delete your data.",
          "Include the room's link when you can — it makes checking much faster.",
        ],
      },
    ],
  },
};

export const ABOUT: Record<Lang, InfoDoc> = about;

/**
 * Every language has a contact page: Korean and English are written out, and
 * the other languages read the English one until their own text is written.
 */
export const CONTACT: Record<Lang, InfoDoc> = Object.fromEntries(
  LANGS.map((lang) => [lang, contact[lang] ?? (contact.en as InfoDoc)]),
) as Record<Lang, InfoDoc>;
