-- Warm every live room's translations for the eight board languages added in
-- commit 53b3916 (ja, es, fr, it, vi, tr, pt, hi), so a visitor reading the
-- board in any of the twelve languages sees a translated title instead of the
-- original. Generated once for the rooms that existed on 2026-12-11; new rooms
-- translate themselves through translateListing on publish.
--
-- Additive and safe to run twice: an existing translation is left alone.

insert into public.listing_translations (listing_id, lang, title, description)
values
  ('125f16c8-3367-4448-9e8b-aa8b37cb1235'::uuid, 'ja', '即入居可能な23㎡の1人部屋、3月までの短期 Zwischenmiete', '友人の引っ越しに伴い、即入居して2027年3月まで滞在できる方を探しています。約23㎡の1人部屋で、家賃は720ユーロから650ユーロに調整可能です。Kautionは300ユーロです。バルコニーで喫煙可能で、ジムがあります。正確な退去日とAnmeldungの可否については確認が必要です。'),
  ('125f16c8-3367-4448-9e8b-aa8b37cb1235'::uuid, 'es', 'Habitación individual de 23㎡ lista para entrar, Zwischenmiete hasta marzo', 'Debido a la mudanza de un amigo, buscamos a alguien que pueda entrar de inmediato y quedarse hasta marzo de 2027. Es una habitación individual de unos 23㎡ y el Warmmiete se puede ajustar de 720€ a 650€. La Kaution es de 300€. Se puede fumar en el balcón y hay un gimnasio. Es necesario confirmar la fecha exacta de salida y la posibilidad de Anmeldung.'),
  ('125f16c8-3367-4448-9e8b-aa8b37cb1235'::uuid, 'fr', 'Chambre individuelle de 23㎡ emmén. immédiat, Zwischenmiete jusqu''en mars', 'Suite au déménagement d''un ami, nous cherchons quelqu''un pour emménager immédiatement et rester jusqu''en mars 2027. C''est une chambre individuelle d''environ 23㎡ et le Warmmiete est négociable de 720€ à 650€. La Kaution est de 300€. Il est possible de fumer sur le balcon et il y a une salle de sport. La date de départ exacte et la possibilité d''Anmeldung doivent être vérifiées.'),
  ('125f16c8-3367-4448-9e8b-aa8b37cb1235'::uuid, 'it', 'Stanza singola di 23㎡ pronta da abitare, Zwischenmiete fino a marzo', 'A causa del trasloco di un amico, cerchiamo qualcuno che possa entrare subito e rimanere fino a marzo 2027. È una stanza singola di circa 23㎡ e il Warmmiete è trattabile da 720€ a 650€. La Kaution è di 300€. È permesso fumare sul balcone e c''è una palestra. La data esatta di uscita e la possibilità di Anmeldung devono essere verificate.'),
  ('125f16c8-3367-4448-9e8b-aa8b37cb1235'::uuid, 'vi', 'Phòng đơn 23㎡ dọn vào ở ngay, Zwischenmiete đến tháng 3', 'Do bạn tôi chuyển nhà, chúng tôi tìm người dọn vào ở ngay và ở lại đến tháng 3 năm 2027. Đây là phòng đơn khoảng 23㎡ và Warmmiete có thể thương lượng từ 720 euro xuống 650 euro. Kaution là 300 euro. Có thể hút thuốc ở ban công và có phòng gym. Cần xác nhận lại ngày trả phòng chính xác và khả năng làm Anmeldung.'),
  ('125f16c8-3367-4448-9e8b-aa8b37cb1235'::uuid, 'tr', 'Hemen taşınmaya uygun 23㎡ tek kişilik oda, Mart ayına kadar Zwischenmiete', 'Arkadaşımın taşınması nedeniyle hemen taşınıp 2027 Mart ayına kadar kalacak birini arıyoruz. Yaklaşık 23㎡ büyüklüğünde tek kişilik bir odaydır ve Warmmiete 720 eurodan 650 euroya düşürülebilir. Kaution 300 eurodur. Balkonda sigara içilebilir ve spor salonu mevcuttur. Kesin çıkış tarihi ve Anmeldung yapılıp yapılamayacağı teyit edilmelidir.'),
  ('125f16c8-3367-4448-9e8b-aa8b37cb1235'::uuid, 'pt', 'Quarto individual de 23㎡ com entrada imediata, Zwischenmiete até março', 'Devido à mudança de um amigo, procuramos alguém para entrar imediatamente e ficar até março de 2027. É um quarto individual de cerca de 23㎡ e o Warmmiete pode ser ajustado de 720€ para 650€. A Kaution é de 300€. É permitido fumar na varanda e há uma academia. A data exata de saída e a possibilidade de Anmeldung precisam ser confirmadas.'),
  ('125f16c8-3367-4448-9e8b-aa8b37cb1235'::uuid, 'hi', 'तुरंत रहने के लिए 23㎡ का सिंगल रूम, मार्च तक Zwischenmiete', 'एक दोस्त के जाने के कारण, हम किसी ऐसे व्यक्ति की तलाश कर रहे हैं जो तुरंत आ सके और मार्च 2027 तक रह सके। यह लगभग 23㎡ का सिंगल रूम है और Warmmiete 720 यूरो से घटाकर 650 यूरो किया जा सकता है। Kaution 300 यूरो है। बालकनी में धूम्रपान की अनुमति है और जिम है। सटीक चेक-आउट तिथि और Anmeldung की संभावना की पुष्टि करनी होगी।'),
  ('9be97a70-9f90-4dbf-9eb1-8e2d175622f5'::uuid, 'ja', '[サンプル] クロイツベルクの日当たりの良い1ルーム WG · Anmeldung可能', '[マッププレビュー用のサンプルリスティング] ベルクマン通り近くの明るい家具付きルーム、洗濯機、食洗機、オールイン。

これは、ベルリンの部屋がボードやマップ上でどのように見えるかを示すためにZwiチームが作成したサンプルリスティングです。この部屋は実在せず、問い合わせに対する返信もありません。'),
  ('9be97a70-9f90-4dbf-9eb1-8e2d175622f5'::uuid, 'es', '[Muestra] Soleada WG de 1 habitación en Kreuzberg · Anmeldung posible', '[Anuncio de muestra para vista previa del mapa] Habitación amueblada y luminosa cerca de Bergmannstraße, lavadora, lavavajillas, todo incluido.

Este es un anuncio de muestra creado por el equipo de Zwi para mostrar cómo se ve una habitación en Berlín en el tablero y en el mapa. La habitación no existe y nadie responde a las consultas sobre ella.'),
  ('9be97a70-9f90-4dbf-9eb1-8e2d175622f5'::uuid, 'fr', '[Exemple] WG 1 pièce ensoleillée à Kreuzberg · Anmeldung possible', '[Annonce d''exemple pour l''aperçu de la carte] Chambre meublée lumineuse près de Bergmannstraße, machine à laver, lave-vaisselle, tout compris.

Ceci est un exemple d''annonce créé par l''équipe Zwi pour montrer à quoi ressemble une chambre berlinoise sur le tableau et la carte. La chambre n''existe pas et personne ne répond aux demandes la concernant.'),
  ('9be97a70-9f90-4dbf-9eb1-8e2d175622f5'::uuid, 'it', '[Campione] Luminoso WG di 1 stanza a Kreuzberg · Anmeldung possibile', '[Annuncio campione per l''anteprima della mappa] Stanza arredata e luminosa vicino a Bergmannstraße, lavatrice, lavastoviglie, tutto incluso.

Questo è un annuncio campione creato dal team di Zwi per mostrare come appare una stanza a Berlino sulla bacheca e sulla mappa. La stanza non esiste e nessuno risponde alle richieste al riguardo.'),
  ('9be97a70-9f90-4dbf-9eb1-8e2d175622f5'::uuid, 'vi', '[Mẫu] Phòng WG 1 phòng ngủ đầy nắng ở Kreuzberg · Có thể Anmeldung', '[Tin đăng mẫu để xem trước bản đồ] Phòng đầy đủ nội thất sáng sủa gần Bergmannstraße, máy giặt, máy rửa bát, trọn gói.

Đây là tin đăng mẫu do đội ngũ Zwi tạo ra để minh họa cách một căn phòng ở Berlin hiển thị trên bảng tin và bản đồ. Căn phòng không có thật và không ai trả lời các thắc mắc về nó.'),
  ('9be97a70-9f90-4dbf-9eb1-8e2d175622f5'::uuid, 'tr', '[Örnek] Kreuzberg''de Güneşli 1 Odalı WG · Anmeldung mümkün', '[Harita önizlemesi için örnek ilan] Bergmannstraße yakınında aydınlık, eşyalı oda, çamaşır makinesi, bulaşık makinesi, her şey dahil.

Bu, Berlin''deki bir odanın ilan tahtasında ve haritada nasıl göründüğünü göstermek için Zwi ekibi tarafından oluşturulmuş örnek bir ilandır. Oda mevcut değildir ve bununla ilgili sorulara kimse yanıt vermez.'),
  ('9be97a70-9f90-4dbf-9eb1-8e2d175622f5'::uuid, 'pt', '[Amostra] WG ensolarado de 1 quarto em Kreuzberg · Anmeldung possível', '[Anúncio de amostra para visualização do mapa] Quarto mobiliado e iluminado perto da Bergmannstraße, máquina de lavar, lava-louças, tudo incluído.

Este é um anúncio de amostra criado pela equipe Zwi para mostrar como um quarto em Berlim aparece no mural e no mapa. O quarto não existe e ninguém responde a perguntas sobre ele.'),
  ('9be97a70-9f90-4dbf-9eb1-8e2d175622f5'::uuid, 'hi', '[नमूना] Kreuzberg में धूप वाला 1-कमरे का WG · Anmeldung संभव', '[मानचित्र पूर्वाمع लिए नमूना लिस्टिंग] Bergmannstraße के पास चमकीला सुसज्जित कमरा, वॉशिंग मशीन, डिशवॉशर, सब-शामिल।

यह बर्लिन के कमरे को बोर्ड और मानचित्र पर कैसा दिखता है, यह दिखाने के लिए Zwi टीम द्वारा बनाई गई एक नमूना लिस्टिंग है। कमरा मौजूद नहीं है और इसके बारे में पूछताछ का कोई जवाब नहीं देता है।'),
  ('864019af-6d97-46d7-850c-e5735ded65d7'::uuid, 'ja', '[サンプル] サヴィニープラッツ近くの2部屋のアパート · 楽器演奏OK', '[マッププレビュー用サンプルリスティング] UdK/サヴィニープラッツ近くの広々とした2部屋のアパート、家具付き、静かな中庭。

これは、ベルリンの部屋がボードやマップ上でどのように表示されるかを示すためにZwiチームが作成したサンプルリスティングです。この部屋は実際には存在せず、問い合わせに対する返信もありません。'),
  ('864019af-6d97-46d7-850c-e5735ded65d7'::uuid, 'es', '[Muestra] Piso de 2 habitaciones cerca de Savignyplatz · Práctica musical OK', '[Anuncio de muestra para vista previa del mapa] Amplio apartamento de 2 habitaciones cerca de UdK/Savignyplatz, amueblado, patio tranquilo.

Este es un anuncio de muestra creado por el equipo de Zwi para mostrar cómo se ve una habitación en Berlín en el tablón y en el mapa. La habitación no existe y nadie responde a las consultas sobre ella.'),
  ('864019af-6d97-46d7-850c-e5735ded65d7'::uuid, 'fr', '[Exemple] Appartement 2 pièces près de Savignyplatz · Musique autorisée', '[Exemple d''annonce pour l''aperçu de la carte] Spacieux appartement de 2 pièces près d''UdK/Savignyplatz, meublé, cour calme.

Ceci est un exemple d''annonce créé par l''équipe Zwi pour montrer à quoi ressemble une chambre berlinoise sur le tableau et la carte. La chambre n''existe pas et personne ne répond aux demandes la concernant.'),
  ('864019af-6d97-46d7-850c-e5735ded65d7'::uuid, 'it', '[Campione] Appartamento di 2 locali vicino a Savignyplatz · Pratica musicale OK', '[Annuncio campione per l''anteprima della mappa] Spazioso appartamento di 2 locali vicino a UdK/Savignyplatz, arredato, cortile silenzioso.

Questo è un annuncio campione creato dal team Zwi per mostrare come appare una stanza a Berlino sulla bacheca e sulla mappa. La stanza non esiste e nessuno risponde alle richieste a riguardo.'),
  ('864019af-6d97-46d7-850c-e5735ded65d7'::uuid, 'vi', '[Mẫu] Căn hộ 2 phòng gần Savignyplatz · Cho phép tập nhạc', '[Danh sách mẫu để xem trước bản đồ] Căn hộ 2 phòng rộng rãi gần UdK/Savignyplatz, có nội thất, sân trong yên tĩnh.

Đây là danh sách mẫu do nhóm Zwi tạo ra để hiển thị phòng ở Berlin trông như thế nào trên bảng thông tin và bản đồ. Phòng này không có thật và không ai trả lời các thắc mắc về nó.'),
  ('864019af-6d97-46d7-850c-e5735ded65d7'::uuid, 'tr', '[Örnek] Savignyplatz yakınında 2 odalı daire · Müzik çalışmaya uygun', '[Harita önizlemesi için örnek ilan] UdK/Savignyplatz yakınında geniş 2 odalı daire, eşyalı, sessiz avlu.

Bu, Berlin''deki bir odanın ilan tahtasında ve haritada nasıl göründüğünü göstermek için Zwi ekibi tarafından oluşturulmuş örnek bir ilandır. Oda mevcut değildir ve bununla ilgili sorulara kimse yanıt vermez.'),
  ('864019af-6d97-46d7-850c-e5735ded65d7'::uuid, 'pt', '[Amostra] Apartamento de 2 assoalhadas perto de Savignyplatz · Prática musical OK', '[Anúncio de amostra para pré-visualização do mapa] Espaçoso apartamento de 2 assoalhadas perto de UdK/Savignyplatz, mobilado, pátio sossegado.

Este é um anúncio de amostra criado pela equipa Zwi para mostrar como é um quarto em Berlim no painel e no mapa. O quarto não existe e ninguém responde a consultas sobre o mesmo.'),
  ('864019af-6d97-46d7-850c-e5735ded65d7'::uuid, 'hi', '[नमूना] सविनीप्लात्ज़ के पास 2-कमरे का फ्लैट · संगीत अभ्यास ठीक है', '[मानचित्र पूर्वावलोकन के लिए नमूना सूची] UdK/सविनीप्लात्ज़ के पास विशाल 2-कमरे का अपार्टमेंट, सुसज्जित, शांत आंगन।

यह ज़्वी टीम द्वारा यह दिखाने के लिए बनाई गई एक नमूना सूची है कि बोर्ड और मानचित्र पर बर्लिन का कमरा कैसा दिखता है। कमरा मौजूद नहीं है और इसके बारे में पूछताछ का कोई जवाब नहीं देता है।'),
  ('d4ea321c-4eb9-4253-bd61-5789349bebea'::uuid, 'ja', '[サンプル] プレンツラウアー・ベルクの居心地の良いスタジオ・オールイン', '[マッププレビュー用のサンプルリスティング] ヘルムホルツプラッツ近くの静かな家具付きスタジオ、バルコニー付き、高速Wi-Fi。

これは、ベルリンの部屋がボードやマップ上でどのように見えるかを示すためにZwiチームが作成したサンプルリスティングです。この部屋は存在せず、問い合わせに対して誰も返答しません。'),
  ('d4ea321c-4eb9-4253-bd61-5789349bebea'::uuid, 'es', '[Muestra] Estudio acogedor en Prenzlauer Berg · Todo incluido', '[Anuncio de muestra para vista previa del mapa] Estudio amueblado y tranquilo cerca de Helmholtzplatz, balcón, Wi-Fi rápido.

Este es un anuncio de muestra creado por el equipo de Zwi para mostrar cómo se ve una habitación en Berlín en el tablero y en el mapa. La habitación no existe y nadie responde a las consultas sobre ella.'),
  ('d4ea321c-4eb9-4253-bd61-5789349bebea'::uuid, 'fr', '[Exemple] Studio cosy à Prenzlauer Berg · Tout compris', '[Exemple d''annonce pour l''aperçu de la carte] Studio meublé et calme près de Helmholtzplatz, balcon, Wi-Fi rapide.

Ceci est un exemple d''annonce créé par l''équipe Zwi pour montrer à quoi ressemble une chambre à Berlin sur le tableau et la carte. La chambre n''existe pas et personne ne répond aux demandes la concernant.'),
  ('d4ea321c-4eb9-4253-bd61-5789349bebea'::uuid, 'it', '[Campione] Monolocale accogliente a Prenzlauer Berg · Tutto incluso', '[Annuncio campione per l''anteprima della mappa] Monolocale arredato e tranquillo vicino a Helmholtzplatz, balcone, Wi-Fi veloce.

Questo è un annuncio campione creato dal team Zwi per mostrare come appare una stanza a Berlino sulla bacheca e sulla mappa. La stanza non esiste e nessuno risponde alle richieste al riguardo.'),
  ('d4ea321c-4eb9-4253-bd61-5789349bebea'::uuid, 'vi', '[Mẫu] Studio ấm cúng ở Prenzlauer Berg · Trọn gói', '[Tin đăng mẫu để xem trước bản đồ] Studio đầy đủ nội thất yên tĩnh gần Helmholtzplatz, ban công, Wi-Fi nhanh.

Đây là tin đăng mẫu do đội ngũ Zwi tạo ra để minh họa phòng ở Berlin trông như thế nào trên bảng thông báo và bản đồ. Phòng này không có thật và không ai trả lời các thắc mắc về nó.'),
  ('d4ea321c-4eb9-4253-bd61-5789349bebea'::uuid, 'tr', '[Örnek] Prenzlauer Berg''de Şirin Stüdyo · Her şey dahil', '[Harita önizlemesi için örnek ilan] Helmholtzplatz yakınında sessiz, eşyalı stüdyo, balkon, hızlı Wi-Fi.

Bu, Berlin''deki bir odanın pano ve haritada nasıl göründüğünü göstermek için Zwi ekibi tarafından oluşturulmuş örnek bir ilandır. Oda mevcut değildir ve bununla ilgili sorgulara kimse yanıt vermez.'),
  ('d4ea321c-4eb9-4253-bd61-5789349bebea'::uuid, 'pt', '[Amostra] Estúdio aconchegante em Prenzlauer Berg · Tudo incluído', '[Anúncio de amostra para visualização do mapa] Estúdio mobiliado e silencioso perto de Helmholtzplatz, varanda, Wi-Fi rápido.

Este é um anúncio de amostra criado pela equipe da Zwi para mostrar como um quarto em Berlim se parece no mural e no mapa. O quarto não existe e ninguém responde a consultas sobre ele.'),
  ('d4ea321c-4eb9-4253-bd61-5789349bebea'::uuid, 'hi', '[नमूना] Prenzlauer Berg में आरामदायक स्टूडियो · ऑल-इन', '[मानचित्र पूर्वाمع (map preview) के लिए नमूना लिस्टिंग] Helmholtzplatz के पास शांत सुसज्जित स्टूडियो, बालकनी, तेज़ वाई-फाई।

यह Zwi टीम द्वारा यह दिखाने के लिए बनाई गई एक नमूना लिस्टिंग है कि बर्लिन का कमरा बोर्ड और मानचित्र पर कैसा दिखता है। कमरा मौजूद नहीं है और इसके बारे में पूछताछ का कोई जवाब नहीं देता है।'),
  ('0c7b1b20-51bb-40ce-8cc9-ae077edbef4b'::uuid, 'ja', 'ケルン近郊ブリュールのシェアフラット（WG）の部屋 · 2027年2月1日から', '皆さんこんにちは！引っ越しをするため、ブリュールにあるシェアフラット（WG）の私の部屋を引き継いでくれる方を探しています。

ロケーション：ブリュール、ケルンへの交通アクセス良好。
入居可能日：2027年2月1日。
月額家賃：820ユーロ。これがWarmmiete（共益費込家賃）か冷家賃かは記載されていません。

ケルンまたはその周辺で働き、または学んでいる学生や社会人に最適です。
ニッチな情報や写真をご希望の方は、お気軽にプライベートメッセージを送ってください。内見の手配も可能です。

元の投稿に記載されていない事項：部屋のサイズ、Kaution（敷金）、Anmeldung（住民登録）、終了日 — Aidaに直接お尋ねください。'),
  ('0c7b1b20-51bb-40ce-8cc9-ae077edbef4b'::uuid, 'es', 'Habitación en piso compartido (WG) en Brühl, cerca de Colonia · A partir del 1 de febrero de 2027', '¡Hola a todos! Como me voy a mudar, busco a alguien para que ocupe mi habitación en un piso compartido (WG) en Brühl.

Ubicación: Brühl, con buenas conexiones de transporte hacia Colonia.
Disponible desde: 1 de febrero de 2027.
Alquiler mensual: 820 €. La publicación no especifica si se trata de Warmmiete o alquiler sin gastos.

Ideal para estudiantes o profesionales que trabajen o estudien en Colonia o sus alrededores.

Si estás interesado/a, no dudes en enviarme un mensaje privado para más información y fotos. También se pueden organizar visitas.

No se indica en la publicación original: tamaño de la habitación, Kaution, Anmeldung ni la fecha de finalización; por favor, pregúntale directamente a Aida.'),
  ('0c7b1b20-51bb-40ce-8cc9-ae077edbef4b'::uuid, 'fr', 'Chambre en colocation (WG) à Brühl près de Cologne · à partir du 1er février 2027', 'Salut tout le monde ! Comme je déménage, je cherche quelqu''un pour reprendre ma chambre dans une colocation (WG) à Brühl.

Emplacement : Brühl, avec des liaisons de transport vers Cologne.
Disponible à partir du : 1er février 2027.
Loyer mensuel : 820 €. L''annonce ne précise pas s''il s''agit du Warmmiete ou d''un loyer hors charges.

Idéal pour les étudiants ou les professionnels travaillant ou étudiant à Cologne ou dans les environs.

Si vous êtes intéressé(e), n''hésitez pas m''envoyer un message privé pour plus d''informations et de photos. Des visites peuvent également être organisées.

Non mentionné dans l''annonce originale : superficie de la chambre, Kaution, Anmeldung et date de fin — veuillez demander directement à Aida.'),
  ('0c7b1b20-51bb-40ce-8cc9-ae077edbef4b'::uuid, 'it', 'Stanza in appartamento condiviso (WG) a Brühl vicino a Colonia · dal 1° febbraio 2027', 'Ciao a tutti! Dato che mi trasferisco, cerco qualcuno che subentri nella mia stanza in un appartamento condiviso (WG) a Brühl.

Posizione: Brühl, con collegamenti di trasporto per Colonia.
Disponibile dal: 1° febbraio 2027.
Affitto mensile: 820 €. Il post non specifica se si tratta di Warmmiete o affitto escluso.

Ideale per studenti o professionisti che lavorano o studiano a Colonia o nelle vicinanze.

Se siete interessati, non esitate a inviarmi un messaggio privato per maggiori informazioni e foto. È possibile anche organizzare visite.

Non specificato nel post originale: dimensioni della stanza, Kaution, Anmeldung e data di fine — si prega di chiedere direttamente ad Aida.'),
  ('0c7b1b20-51bb-40ce-8cc9-ae077edbef4b'::uuid, 'vi', 'Phòng trong căn hộ chia sẻ (WG) tại Brühl gần Cologne · từ ngày 1 tháng 2 năm 2027', 'Chào mọi người! Vì tôi sắp chuyển đi, tôi đang tìm người nhận lại phòng của mình trong một căn hộ chia sẻ (WG) ở Brühl.

Vị trí: Brühl, có các tuyến giao thông kết nối tới Cologne.
Có sẵn từ: Ngày 1 tháng 2 năm 2027.
Tiền thuê hàng tháng: €820. Bài đăng không nói rõ đây là Warmmiete hay tiền thuê chưa bao gồm phí.

Lý tưởng cho sinh viên hoặc người đi làm đang làm việc hoặc học tập tại Cologne hoặc khu vực lân cận.

Nếu bạn quan tâm, hãy thoải mái gửi tin nhắn riêng cho tôi để biết thêm thông tin và hình ảnh. Cũng có thể sắp xếp các buổi xem phòng.

Không được nêu trong bài đăng gốc: diện tích phòng, Kaution, Anmeldung và ngày kết thúc — vui lòng hỏi trực tiếp Aida.'),
  ('0c7b1b20-51bb-40ce-8cc9-ae077edbef4b'::uuid, 'tr', 'Köln yakınında Brühl''de paylaşımlı dairede (WG) oda · 1 Şubat 2027''den itibaren', 'Herkese merhaba! Taşındığım için Brühl''deki paylaşımlı dairede (WG) bulunan odamı devralacak birini arıyorum.

Konum: Brühl, Köln''e ulaşım bağlantıları ile birlikte.
Müsait olduğu tarih: 1 Şubat 2027.
Aylık kira: 820 €. Gönderide bunun Warmmiete mi yoksa soğuk kira mı olduğu belirtilmemiştir.

Köln''de veya çevresinde çalışan ya da okuyan öğrenciler veya profesyoneller için idealdir.

İlgileniyorsanız, daha fazla bilgi ve fotoğraf için bana özel mesaj göndermekten çekinmeyin. Görüntülemeler de ayarlanabilir.

Orijinal gönderide belirtilmeyenler: oda boyutu, Kaution, Anmeldung ve bitiş tarihi — lütfen doğrudan Aida''ya sorun.'),
  ('0c7b1b20-51bb-40ce-8cc9-ae077edbef4b'::uuid, 'pt', 'Quarto em apartamento compartilhado (WG) em Brühl, perto de Colónia · a partir de 1 de fevereiro de 2027', 'Olá a todos! Como me vou mudar, procuro alguém para ocupar o meu quarto num apartamento compartilhado (WG) em Brühl.

Localização: Brühl, com ligações de transporte para Colónia.
Disponível a partir de: 1 de fevereiro de 2027.
Renda mensal: 820 €. A publicação não refere se se trata de Warmmiete ou renda base.

Ideal para estudantes ou profissionais que trabalham ou estudam em Colónia ou nos arredores.

Se estiveres interessado/a, podes enviar-me uma mensagem privada para mais informações e fotos. Também podem ser agendadas visitas.

Não mencionado na publicação original: tamanho do quarto, Kaution, Anmeldung e data de fim — por favor, perguntem diretamente à Aida.'),
  ('0c7b1b20-51bb-40ce-8cc9-ae077edbef4b'::uuid, 'hi', 'कोलोन के पास ब्रühl में शेयर फ़्लैट (WG) में कमरा · 1 फरवरी 2027 से', 'नमस्ते सभी को! चूँकि मैं बाहर जा रहा हूँ, मैं ब्रühl में एक शेयर फ़्लैट (WG) में मेरा कमरा संभालने के लिए किसी की तलाश कर रहा हूँ।

स्थान: ब्रühl, कोलोन के लिए परिवहन संपर्कों के साथ।
उपलब्ध: 1 फरवरी, 2027 से।
मासिक किराया: €820। पोस्ट में यह नहीं बताया गया है कि यह Warmmiete है या नहीं।

कोलोन या आसपास के क्षेत्र में काम करने या अध्ययन करने वाले छात्रों या कामकाजी लोगों के लिए आदर्श।

यदि आप रुचि रखते हैं, तो अधिक जानकारी और तस्वीरों के लिए मुझे एक निजी संदेश भेजने के लिए स्वतंत्र महसूस करें। देखने की व्यवस्था भी की जा सकती है।

मूल पोस्ट में नहीं बताया गया: कमरे का आकार, Kaution, Anmeldung और समाप्त होने की तिथि — कृपया सीधे Aida से पूछें।'),
  ('fb5c38e4-a439-490c-aab0-d43e9808d26e'::uuid, 'ja', '10㎡のプライベート個室（家具付き・3人WG）· ドレスデン・ドブリッツ (01257) · 2027年1月1日～6月30日', '01257ドレスデンの3部屋のアパート（WG）にあるお部屋 — ホストがフラットメイトを募集しています。

📍 立地
• ドブリッツ駅から徒歩わずか5分
• ネットー（スーパー）までわずか1分

🛏 お部屋の詳細
• 約10㎡のプライベート個室
• セミ家具付きアパート
• Anmeldung 可能

期間：1月1日からの6ヶ月間。

ご興味のある方、またはご質問のある方は、元の投稿からホストにメッセージをお送りください。'),
  ('fb5c38e4-a439-490c-aab0-d43e9808d26e'::uuid, 'es', 'Habitación privada de 10㎡ en WG de 3 habitaciones semiamueblada · Dresden Dobritz (01257) · 1 ene – 30 jun 2027', 'Habitación en un piso de 3 habitaciones (WG) en 01257 Dresden — el anfitrión busca unx compañero/a de piso.

📍 Ubicación
• A solo 5 minutos a pie de la estación de Dobritz
• Supermercado Netto a solo 1 minuto

🛏 Detalles de la habitación
• Habitación privada de aprox. 10 m²
• Apartamento semiamueblado
• Anmeldung posible

Duración: 6 meses a partir del 1 de enero.

Si estás interesado/a o tienes alguna pregunta, envía un mensaje al anfitrión a través de la publicación original.'),
  ('fb5c38e4-a439-490c-aab0-d43e9808d26e'::uuid, 'fr', 'Chambre privée de 10㎡ dans une WG 3 pièces semi-meublée · Dresden Dobritz (01257) · 1er jan – 30 juin 2027', 'Chambre dans un appartement de 3 pièces (WG) à 01257 Dresden — l''hôte recherche un colocataire.

📍 Emplacement
• À seulement 5 minutes à pied de la gare de Dobritz
• Supermarché Netto à seulement 1 minute

🛏 Détails de la chambre
• Chambre privée d''env. 10 m²
• Appartement semi-meublé
• Anmeldung possible

Durée : 6 mois à partir du 1er janvier.

Si vous êtes intéressé(e) ou avez des questions, envoyez un message à l''hôte via la publication originale.'),
  ('fb5c38e4-a439-490c-aab0-d43e9808d26e'::uuid, 'it', 'Stanza privata di 10㎡ in WG di 3 locali semi-arredata · Dresden Dobritz (01257) · 1 gen – 30 giu 2027', 'Stanza in un appartamento di 3 locali (WG) a 01257 Dresden — l''host cerca un coinquilino.

📍 Posizione
• A soli 5 minuti a piedi dalla stazione di Dobritz
• Supermercato Netto a solo 1 minuto di distanza

🛏 Dettagli della stanza
• Stanza privata di circa 10 m²
• Appartamento semi-arredato
• Anmeldung possibile

Durata: 6 mesi a partire dal 1° gennaio.

Se sei interessato/a o hai domande, invia un messaggio all''host tramite il post originale.'),
  ('fb5c38e4-a439-490c-aab0-d43e9808d26e'::uuid, 'vi', 'Phòng riêng 10㎡ trong căn hộ WG 3 phòng bán nội thất · Dresden Dobritz (01257) · 1 Th1 – 30 Th6 2027', 'Phòng trong căn hộ 3 phòng (WG) tại 01257 Dresden — chủ nhà đang tìm bạn cùng nhà.

📍 Vị trí
• Chỉ 5 phút đi bộ đến ga Dobritz
• Siêu thị Netto cách đó chỉ 1 phút

🛏 Chi tiết phòng
• Phòng riêng khoảng 10 m²
• Căn hộ bán nội thất
• Có thể Anmeldung

Thời gian: 6 tháng bắt đầu từ ngày 1 tháng 1.

Nếu bạn quan tâm hoặc có thắc mắc, hãy nhắn tin cho chủ nhà qua bài đăng gốc.'),
  ('fb5c38e4-a439-490c-aab0-d43e9808d26e'::uuid, 'tr', 'Dresden Dobritz''de (01257) yarı eşyalı 3 odalı WG''de 10㎡ özel oda · 1 Oca – 30 Haz 2027', '01257 Dresden''deki 3 odalı bir dairede (WG) oda — ev sahibi bir ev arkadaşı arıyor.

📍 Konum
• Dobritz istasyonuna sadece 5 dakika yürüme mesafesinde
• Netto süpermarket sadece 1 dakika uzaklıkta

🛏 Oda detayları
• Yaklaşık 10 m² özel oda
• Yarı eşyalı daire
• Anmeldung mümkündür

Süre: 1 Ocak''tan itibaren 6 ay.

İlgileniyorsanız veya herhangi bir sorunuz varsa, orijinal ilan üzerinden ev sahibine mesaj gönderin.'),
  ('fb5c38e4-a439-490c-aab0-d43e9808d26e'::uuid, 'pt', 'Quarto privado de 10㎡ em WG de 3 assoalhadas semimobiliada · Dresden Dobritz (01257) · 1 jan – 30 jun 2027', 'Quarto num apartamento de 3 assoalhadas (WG) em 01257 Dresden — o anfitrião procura um colega de quarto.

📍 Localização
• A apenas 5 minutos a pé da estação de Dobritz
• Supermercado Netto a apenas 1 minuto de distância

🛏 Detalhes do quarto
• Quarto privado com aprox. 10 m²
• Apartamento semimobiliado
• Anmeldung possível

Duração: 6 meses a partir de 1 de janeiro.

Se estiveres interessado/a ou tiveres alguma dúvida, envia uma mensagem ao anfitrião através da publicação original.'),
  ('fb5c38e4-a439-490c-aab0-d43e9808d26e'::uuid, 'hi', 'ड्रेसडेन डोब्रिट्स (01257) में अर्ध-सुसज्जित 3-कमरे के WG में 10㎡ का निजी कमरा · 1 जन - 30 जून 2027', '01257 ड्रेसडेन में 3-कमरे के अपार्टमेंट (WG) में कमरा — होस्ट एक फ़्लैटमेट की तलाश कर रहा है।

📍 स्थान
• डोब्रिट्स स्टेशन से केवल 5 मिनट की पैदल दूरी पर
• नेटो सुपरमार्केट केवल 1 मिनट की दूरी पर

🛏 कमरे का विवरण
• लगभग 10 वर्ग मीटर का निजी कमरा
• अर्ध-सुसज्जित अपार्टमेंट
• Anmeldung संभव है

अवधि: 1 जनवरी से शुरू होने वाले 6 महीने।

यदि आप रुचि रखते हैं या कोई प्रश्न हैं, तो मूल पोस्ट के माध्यम से होस्ट को संदेश भेजें।'),
  ('dd65f4cd-0e87-4057-99db-75b897391c9f'::uuid, 'ja', 'ベルリン・ヴェディング地区の部屋の短期賃貸', 'ベルリンのヴェディング（Wedding）地区、U6 SeestraßeおよびRehberge駅の近くに位置する広い部屋の短期賃貸です。家全体の約70㎡のうち、約30㎡の部屋をご利用いただき、家具と家電製品が完備されています。期間は2026年12月21日から2027年2月28日までで、相談可能です。家賃（Warmmiete）は月600ユーロ、Kaution（保証金）は200ユーロです。'),
  ('dd65f4cd-0e87-4057-99db-75b897391c9f'::uuid, 'es', 'Subletting de habitación a corto plazo en el barrio de Wedding, Berlín', 'Subletting a corto plazo de una habitación amplia situada cerca de las estaciones U6 Seestraße y Rehberge en el barrio de Wedding, Berlín. Utilizarás aprox. 30㎡ de una superficie total de aprox. 70㎡, y la casa está completamente amueblada y equipada con electrodomésticos. El periodo es del 21 de diciembre de 2026 al 28 de febrero de 2027, negociable. El alquiler (Warmmiete) es de 600 euros al mes y la Kaution (fianza) es de 200 euros.'),
  ('dd65f4cd-0e87-4057-99db-75b897391c9f'::uuid, 'fr', 'Sous-location à court terme d''une chambre dans le quartier de Wedding, Berlin', 'Sous-location à court terme d''une grande chambre située près des stations U6 Seestraße et Rehberge dans le quartier de Wedding à Berlin. Vous occuperez environ 30㎡ sur une surface totale d''environ 70㎡, et le logement est entièrement meublé et équipé d''appareils électroménagers. La période va du 21 décembre 2026 au 28 février 2027, négociable. Le loyer (Warmmiete) est de 600 euros par mois et la Kaution (caution) est de 200 euros.'),
  ('dd65f4cd-0e87-4057-99db-75b897391c9f'::uuid, 'it', 'Subaffitto a breve termine di una camera a Wedding, Berlino', 'Subaffitto a breve termine di una spaziosa camera situata vicino alle stazioni U6 Seestraße e Rehberge nel quartiere Wedding di Berlino. Utilizzerai circa 30㎡ su una superficie totale di circa 70㎡, e la casa è completamente arredata e dotata di elettrodomestici. Il periodo va dal 21 dicembre 2026 al 28 febbraio 2027, negoziabile. L''affitto (Warmmiete) è di 600 euro al mese e la Kaution (cauzione) è di 200 euro.'),
  ('dd65f4cd-0e87-4057-99db-75b897391c9f'::uuid, 'vi', 'Cho thuê ngắn hạn phòng tại khu Wedding, Berlin', 'Cho thuê ngắn hạn phòng rộng rãi nằm gần các ga U6 Seestraße và Rehberge ở khu Wedding, Berlin. Bạn sẽ sử dụng khoảng 30㎡ trong tổng diện tích khoảng 70㎡ của cả căn nhà, nhà đầy đủ đồ đạc và thiết bị điện gia dụng. Thời gian từ ngày 21 tháng 12 năm 2026 đến ngày 28 tháng 2 năm 2027, có thể thương lượng. Tiền thuê nhà (Warmmiete) là 600 euro/tháng và Kaution (tiền đặt cọc) là 200 euro.'),
  ('dd65f4cd-0e87-4057-99db-75b897391c9f'::uuid, 'tr', 'Berlin Wedding bölgesinde kısa süreli oda kiralama', 'Berlin Wedding bölgesinde, U6 Seestraße ve Rehberge istasyonlarının yakınında bulunan geniş bir odanın kısa süreli kiralamasıdır. Yaklaşık 70㎡ olan evin yaklaşık 30㎡''lik kısmını kullanacaksınız ve ev mobilyalar ile ev aletleriyle tamamen donatılmıştır. Dönem 21 Aralık 2026 - 28 Şubat 2027 arasındadır ve müzakere edilebilir. Kira (Warmmiete) ayda 600 euro, Kaution (depozito) 200 euro''dur.'),
  ('dd65f4cd-0e87-4057-99db-75b897391c9f'::uuid, 'pt', 'Subarrendamento de quarto de curto prazo no bairro de Wedding, Berlim', 'Subarrendamento de curto prazo de um quarto espaçoso localizado perto das estações U6 Seestraße e Rehberge no bairro de Wedding, em Berlim. Você usará aprox. 30㎡ de uma área total de aprox. 70㎡, e a casa está totalmente mobilada e equipada com eletrodomésticos. O período é de 21 de dezembro de 2026 a 28 de fevereiro de 2027, negociável. A renda (Warmmiete) é de 600 euros por mês e a Kaution (caução) é de 200 euros.'),
  ('dd65f4cd-0e87-4057-99db-75b897391c9f'::uuid, 'hi', 'बर्लिन के वेडिग क्षेत्र में कमरे की अल्पकालिक किराए पर उप-लीज', 'बर्लिन के वेडिग (Wedding) क्षेत्र में U6 Seestraße और Rehberge स्टेशनों के पास स्थित एक विशाल कमरे की अल्पकालिक उप-लीज। आप कुल लगभग 70㎡ घर में से लगभग 30㎡ का उपयोग करते हैं, और घर पूरी तरह से सुसज्जित है जिसमें फर्नीचर और घरेलू उपकरण शामिल हैं। अवधि 21 दिसंबर 2026 से 28 फरवरी 2027 तक है और इस पर बातचीत की जा सकती है। किराया (Warmmiete) 600 यूरो प्रति माह है और Kaution (जमा राशि) 200 यूरो है।'),
  ('f1c5dd8e-61ba-4a51-a7b4-0eb3aaf88901'::uuid, 'ja', 'ベルリンU8 Leinestr.駅から徒歩1分 バルコニー・バスタブ付きワンルーム (48㎡)', 'ベルリンのU8 Leinestraße駅から徒歩1分のワンルーム（47.83㎡）を、2027年1月25日から4月23日まで Zwischenmiete として提供します。
全期間埋まるのが理想ですが、最低1ヶ月からの短期も可能です。
料金は1名の場合、月額 €900 です。（2名の場合 €1000 / Kaution は家賃の20%で別途 €180）
独立したキッチンがあり、バルコニーとバスタブ付きです。徒歩2分のところに ALDI、アジアスーパー、Biomarkt があります。
韓国へ一時帰国する間の短期貸し出しのため、Anmeldung はできません。
ご興味のある方は uselessstuffofficial@gmail.com までご連絡ください。ご希望があれば写真を追加でお送りします。'),
  ('f1c5dd8e-61ba-4a51-a7b4-0eb3aaf88901'::uuid, 'es', 'Estudio (48㎡) con balcón y bañera a 1 min de U8 Leinestr., Berlín', 'Ofrezco en Zwischenmiete un estudio (47.83㎡) a 1 minuto de la estación U8 Leinestraße en Berlín, del 25 de enero al 23 de abril de 2027.
Sería ideal alquilar todo el periodo, pero también es posible un mínimo de 1 mes.
El precio es de €900 al mes para 1 persona. (2 personas €1000 / Kaution: 20% del alquiler mensual aparte, €180)
Tiene cocina independiente, balcón y bañera. A 2 minutos a pie hay un ALDI, un supermercado asiático y un Biomarkt.
Como es un alquiler temporal mientras estoy en Corea, no es posible la Anmeldung.
Si estás interesado/a, contacta a uselessstuffofficial@gmail.com. Si lo deseas, puedo enviarte más fotos.'),
  ('f1c5dd8e-61ba-4a51-a7b4-0eb3aaf88901'::uuid, 'fr', 'Studio (48㎡) avec balcon et baignoire à 1 min du métro U8 Leinestr., Berlin', 'Je propose en Zwischenmiete un studio (47.83㎡) situé à 1 minute de la station U8 Leinestraße à Berlin, du 25 janvier au 23 avril 2027.
Il est préférable de louer toute la période, mais un minimum d''un mois est également possible.
Le prix est de 900 € par mois pour 1 personne. (2 personnes 1 000 € / Kaution de 20 % du loyer en sus, soit 180 €)
Il dispose d''une cuisine indépendante, d''un balcon et d''une baignoire. À 2 minutes à pied se trouvent un ALDI, une épicerie asiatique et un Biomarkt.
Étant donné qu''il s''agit d''une sous-location de courte durée pendant mon voyage en Corée, l''Anmeldung n''est pas possible.
Si vous êtes intéressé(e), veuillez me contacter à uselessstuffofficial@gmail.com. Je peux vous envoyer plus de photos si vous le souhaitez.'),
  ('f1c5dd8e-61ba-4a51-a7b4-0eb3aaf88901'::uuid, 'it', 'Monolocale (48㎡) con balcone e vasca a 1 min da U8 Leinestr., Berlino', 'Propongo in Zwischenmiete un monolocale (47.83㎡) a 1 minuto dalla fermata U8 Leinestraße a Berlino, dal 25 gennaio al 23 aprile 2027.
Preferibilmente per l''intero periodo, ma è possibile anche un soggiorno minimo di 1 mese.
Il prezzo è di 900 € al mese per 1 persona. (2 persone 1.000 € / Kaution del 20% dell''affitto a parte, 180 €)
Dispone di cucina indipendente, balcone e vasca da bagno. A 2 minuti a piedi si trovano ALDI, un negozio asiatico e Biomarkt.
Trattandosi di un subaffitto a breve termine mentre sono in Corea, non è possibile fare l''Anmeldung.
Se interessati, contattate uselessstuffofficial@gmail.com. Su richiesta posso inviare altre foto.'),
  ('f1c5dd8e-61ba-4a51-a7b4-0eb3aaf88901'::uuid, 'vi', 'Căn hộ 1 phòng ngủ (48㎡) có ban công & bồn tắm, cách ga U8 Leinestr. 1 phút, Berlin', 'Tôi cho thuê Zwischenmiete căn hộ studio (47.83㎡) cách ga U8 Leinestraße ở Berlin 1 phút đi bộ, từ ngày 25 tháng 1 đến ngày 23 tháng 4 năm 2027.
Ưu tiên thuê toàn bộ thời gian nhưng tối thiểu 1 tháng cũng được.
Giá thuê là €900/tháng cho 1 người. (2 người €1000 / Kaution bằng 20% tiền nhà tính riêng, €180)
Có bếp riêng, ban công và bồn tắm. Cách 2 phút đi bộ là ALDI, chợ Châu Á và Biomarkt.
Vì đây là cho thuê ngắn hạn trong thời gian tôi về Hàn Quốc nên không thể Anmeldung.
Ai quan tâm vui lòng liên hệ uselessstuffofficial@gmail.com. Nếu muốn, tôi có thể gửi thêm ảnh.'),
  ('f1c5dd8e-61ba-4a51-a7b4-0eb3aaf88901'::uuid, 'tr', 'Berlin U8 Leinestr. İstasyonuna 1 Dk Mesafede Balkonlu ve Küvetli Stüdyo (48㎡)', 'Berlin''de U8 Leinestraße istasyonuna 1 dakika mesafede bulunan stüdyo dairemizi (47.83㎡) 25 Ocak 2027 - 23 Nisan 2027 tarihleri arasında Zwischenmiete olarak veriyoruz.
Tüm dönemi kapsaması tercih edilir ancak en az 1 ay da mümkündür.
Fiyat 1 kişi için aylık €900''dür. (2 kişi €1000 / Kaution kira bedelinin %20''si kadar ayrı olarak €180)
Ayrı mutfağı, balkonu ve küveti vardır. Yürüme mesafesinde 2 dakikalık uzaklıkta ALDI, Asya marketi ve Biomarkt bulunmaktadır.
Kore''ye gideceğim süre için kısa süreliğine verdiğimden Anmeldung yapılması mümkün değildir.
İlgilenenler uselessstuffofficial@gmail.com adresinden iletişime geçebilir. İsterseniz daha fazla fotoğraf gönderebilirim.'),
  ('f1c5dd8e-61ba-4a51-a7b4-0eb3aaf88901'::uuid, 'pt', 'Estúdio (48㎡) com varanda e banheira a 1 min da estação U8 Leinestr., Berlim', 'Ofereço em Zwischenmiete um estúdio (47.83㎡) a 1 minuto da estação U8 Leinestraße, em Berlim, de 25 de janeiro a 23 de abril de 2027.
O ideal é alugar o período completo, mas um período mínimo de 1 mês também é possível.
O preço é de €900 por mês para 1 pessoa. (2 pessoas €1000 / Kaution de 20% do aluguel à parte, €180)
Possui cozinha independente, varanda e banheira. A 2 minutos a pé há um ALDI, um mercado asiático e um Biomarkt.
Como é um aluguel de curto prazo enquanto estou na Coreia, não é possível fazer o Anmeldung.
Se tiver interesse, entre em contato pelo e-mail uselessstuffofficial@gmail.com. Posso enviar mais fotos se desejar.'),
  ('f1c5dd8e-61ba-4a51-a7b4-0eb3aaf88901'::uuid, 'hi', 'बर्लिन U8 Leinestr. स्टेशन से 1 मिनट की दूरी पर बालकनी और बाथटब वाला वन-रूम अपार्टमेंट (48㎡)', 'बर्लिन में U8 Leinestraße स्टेशन से 1 मिनट की दूरी पर स्थित स्टूडियो अपार्टमेंट (47.83㎡) 25 जनवरी 2027 से 23 अप्रैल 2027 तक Zwischenmiete के लिए उपलब्ध है।
पूरी अवधि के लिए किराए पर लेना आदर्श है, लेकिन न्यूनतम 1 महीने के लिए भी संभव है।
1 व्यक्ति के लिए कीमत €900 प्रति माह है। (2 व्यक्ति €1000 / Kaution किराए का 20% अलग से, €180)
इसमें एक स्वतंत्र रसोईघर, बालकनी और बाथटब है। पैदल 2 मिनट की दूरी पर ALDI, एशियन मार्केट और Biomarkt हैं।
कोरिया जाने के दौरान यह अल्पकालिक उप-किराए पर है, इसलिए Anmeldung संभव नहीं है।
जो लोग रुचि रखते हैं, कृपया uselessstuffofficial@gmail.com पर संपर्क करें। यदि आप चाहें तो मैं और तस्वीरें भेज सकता हूँ।'),
  ('2de0fa6d-bfbd-4d05-822e-889c9068cb13'::uuid, 'ja', '3ルームアパートの部屋 · ノルデルシュテット 22846（ハンブルク近郊） · €500 + €500 Kaution', 'ハンブルクのすぐ郊外、ノルデルシュテット 22846にある3ルームアパートの部屋が利用可能です。

家賃：月額€500、および€500のKaution。

Anmeldung：不可。

写真は、ベッド、チェスト、ランプのある家具付きの部屋、および収納室、洗濯機付きのシステムキッチン、バスタブ付きのバスルームを示しています。

部屋の広さ、正確な入居日、または期間については記載されていません。Martynasにお問い合わせください。

内見を手配するには、MessengerでMartynasにメッセージを送ってください。'),
  ('2de0fa6d-bfbd-4d05-822e-889c9068cb13'::uuid, 'es', 'Habitación en piso de 3 habitaciones · Norderstedt 22846 (cerca de Hamburgo) · 500 € + 500 € Kaution', 'Hay una habitación disponible en un piso de 3 habitaciones en Norderstedt, 22846, justo en las afueras de Hamburgo.

Alquiler: 500 € al mes, más una Kaution de 500 €.

Anmeldung: no es posible.

Las fotos muestran una habitación amueblada con una cama, una cómoda y una lámpara, además de un trastero, una cocina equipada con lavadora y un baño con bañera.

El tamaño de la habitación, la fecha exacta de mudanza o la duración no se indican. Por favor, pregunta a Martynas para más detalles.

Envía un mensaje a Martynas en Messenger para organizar una visita.'),
  ('2de0fa6d-bfbd-4d05-822e-889c9068cb13'::uuid, 'fr', 'Chambre dans un 3 pièces · Norderstedt 22846 (près de Hambourg) · 500 € + 500 € de Kaution', 'Une chambre est disponible dans un appartement de 3 pièces à Norderstedt, 22846 — juste à la périphérie de Hambourg.

Loyer : 500 € par mois, plus une Kaution de 500 €.

Anmeldung : impossible.

Les photos montrent une chambre meublée avec un lit, une commode et une lampe, ainsi qu''un débarras, une cuisine équipée avec un lave-linge et une salle de bain avec baignoire.

La taille de la chambre, la date exacte d''emménagement ou la durée ne sont pas indiquées. Veuillez demander ces détails à Martynas.

Envoyez un message à Martynas sur Messenger pour organiser une visite.'),
  ('2de0fa6d-bfbd-4d05-822e-889c9068cb13'::uuid, 'it', 'Stanza in appartamento di 3 locali · Norderstedt 22846 (vicino ad Amburgo) · 500 € + 500 € di Kaution', 'È disponibile una stanza in un appartamento di 3 locali a Norderstedt, 22846, appena fuori Amburgo.

Affitto: 500 € al mese, più una Kaution di 500 €.

Anmeldung: non possibile.

Le foto mostrano una stanza arredata con un letto, una cassettiera e una lampada, oltre a un ripostiglio, una cucina componibile con lavatrice e un bagno con vasca.

Le dimensioni della stanza, la data esatta di trasferimento o la durata non sono specificate. Si prega di chiedere a Martynas per questi dettagli.

Invia un messaggio a Martynas su Messenger per organizzare una visita.'),
  ('2de0fa6d-bfbd-4d05-822e-889c9068cb13'::uuid, 'vi', 'Phòng trong căn hộ 3 phòng · Norderstedt 22846 (gần Hamburg) · €500 + €500 Kaution', 'Có sẵn một phòng trong căn hộ 3 phòng ở Norderstedt, 22846 — ngay bên ngoài Hamburg.

Tiền thuê: €500 mỗi tháng, cộng với Kaution €500.

Anmeldung: không thể.

Các bức ảnh cho thấy một căn phòng có nội thất với giường, tủ đựng đồ và đèn, cùng với phòng kho, bếp lắp sẵn có máy giặt và phòng tắm có bồn tắm.

Kích thước phòng, ngày chuyển vào chính xác hoặc thời gian thuê không được cung cấp. Vui lòng hỏi Martynas để biết thêm chi tiết.

Nhắn tin cho Martynas trên Messenger để sắp xếp xem phòng.'),
  ('2de0fa6d-bfbd-4d05-822e-889c9068cb13'::uuid, 'tr', '3 odalı dairede oda · Norderstedt 22846 (Hamburg yakınında) · 500 € + 500 € Kaution', 'Norderstedt, 22846''da Hamburg''un hemen dışında 3 odalı bir dairede bir oda mevcuttur.

Kira: Ayda 500 €, ayrıca 500 € Kaution.

Anmeldung: mümkün değil.

Fotoğraflar yatak, şifonyer ve lambalı mobilyalı bir odanın yanı sıra bir kiler, çamaşır makineli ankastre mutfak ve küvetli bir banyo göstermektedir.

Odanın boyutu, kesin taşınma tarihi veya ne kadar süreyle müsait olduğu belirtilmemiştir. Lütfen bu detayları Martynas''a sorun.

Bir görüntüleme ayarlamak için Messenger üzerinden Martynas''a mesaj gönderin.'),
  ('2de0fa6d-bfbd-4d05-822e-889c9068cb13'::uuid, 'pt', 'Quarto em apartamento de 3 assoalhadas · Norderstedt 22846 (perto de Hamburgo) · 500 € + 500 € de Kaution', 'Está disponível um quarto num apartamento de 3 assoalhadas em Norderstedt, 22846 — mesmo à saída de Hamburgo.

Renda: 500 € por mês, mais uma Kaution de 500 €.

Anmeldung: não é possível.

As fotos mostram um quarto mobilado com uma cama, uma cómoda e um candeeiro, além de uma arrecadação, uma cozinha equipada com máquina de lavar roupa e uma casa de banho com banheira.

O tamanho do quarto, a data exata de entrada ou a duração não são fornecidos. Por favor, pergunte a Martynas por estes detalhes.

Envie uma mensagem a Martynas no Messenger para agendar uma visita.'),
  ('2de0fa6d-bfbd-4d05-822e-889c9068cb13'::uuid, 'hi', '3-कमर के फ्लैट में कमरा · नॉरडरस्टेड 22846 (हैम्बर्ग के पास) · €500 + €500 Kaution', 'नॉरडरस्टेड, 22846 में हैम्बर्ग के ठीक बाहर एक 3-कमरे के फ्लैट में एक कमरा उपलब्ध है।

किराया: प्रति माह €500, साथ ही €500 Kaution।

Anmeldung: संभव नहीं है।

फ़ोटो में बिस्तर, एक ड्रेसर और एक लैंप के साथ एक सुसज्जित कमरा, साथ ही एक स्टोर रूम, वॉशिंग मशीन के साथ एक फिटेड किचन और बाथटब वाला बाथरूम दिखाया गया है।

कमरे का आकार, सटीक प्रवेश तिथि या यह कितने समय के लिए उपलब्ध है, इसकी जानकारी नहीं दी गई है। कृपया इन विवरणों के लिए Martynas से पूछें।

देखने की व्यवस्था करने के लिए Messenger पर Martynas को संदेश भेजें।'),
  ('37e2b60f-0065-4b6b-bcdb-311decfdb7c0'::uuid, 'ja', 'Großziethenの女性限定WG（メゾネット）· Anmeldung可能', 'Großziethen（ブランデンブルク州、ベルリンのすぐ南）のメゾネット屋根裏アパート（女性限定WG）にある、広くて明るく静かな部屋。月額550ユーロ（全込み、追加費用なし）。Kaution：家賃2ヶ月分（1,100ユーロ）。Anmeldung可能。喫煙はバルコニーのみ。猫好きな女性のUntermieteを募集しています。
（注：元の投稿には「Ab 1. Februar 2026」と記載されていますが、おそらく2027年の誤りです。入居日はホストに直接ご確認ください。）'),
  ('37e2b60f-0065-4b6b-bcdb-311decfdb7c0'::uuid, 'es', 'WG de mujeres en Großziethen (Maisonette) · Anmeldung posible', 'Habitación grande, luminosa y tranquila en un piso abuhardillado tipo dúplex (WG de mujeres) en Großziethen, Brandeburgo (al sur de Berlín). 550 €/mes con todo incluido, sin costes ocultos. Kaution: 2 meses de alquiler (1.100 €). Anmeldung posible. Fumar solo en el balcón. Se busca una subinquilina que adore a los gatos.
(Nota: la publicación original indica "Ab 1. Februar 2026", probablemente refiriéndose a 2027; por favor, confirma la fecha de mudanza directamente con el anfitrión.)'),
  ('37e2b60f-0065-4b6b-bcdb-311decfdb7c0'::uuid, 'fr', 'WG de filles à Großziethen (Maisonette) · Anmeldung possible', 'Grande chambre lumineuse et calme dans un appartement mansardé en duplex (WG de filles) à Großziethen, Brandebourg (juste au sud de Berlin). 550 €/mois tout compris, pas de frais cachés. Kaution : 2 mois de loyer (1 100 €). Anmeldung possible. Fumer uniquement sur le balcon. Recherche une sous-locataire qui aime les chats.
(Remarque : l''annonce originale indique « Ab 1. Februar 2026 », ce qui signifie probablement 2027 — veuillez confirmer la date d''emménagement directement auprès de l''hôte.)'),
  ('37e2b60f-0065-4b6b-bcdb-311decfdb7c0'::uuid, 'it', 'WG per solo donne a Großziethen (Maisonette) · Anmeldung possibile', 'Ampia, luminosa e tranquilla stanza in un appartamento mansardato su due livelli (WG per sole donne) a Großziethen, Brandeburgo (appena a sud di Berlino). 550 €/mese tutto compreso, nessun costo nascosto. Kaution: 2 mesi di affitto (1.100 €). Anmeldung possibile. Fumare solo sul balcone. Si cerca una subinquilina che ami i gatti.
(Nota: il post originale indica "Ab 1. Februar 2026", probabilmente intendendo il 2027; si prega di confermare la data di ingresso direttamente con il locatore.)'),
  ('37e2b60f-0065-4b6b-bcdb-311decfdb7c0'::uuid, 'vi', 'WG nữ ở Großziethen (Maisonette) · Có thể Anmeldung', 'Phòng rộng, sáng sủa và yên tĩnh trong căn hộ áp mái thông tầng (WG nữ) ở Großziethen, Brandenburg (ngay phía nam Berlin). 550 €/tháng trọn gói, không có chi phí ẩn. Kaution: 2 tháng tiền thuê (1.100 €). Anmeldung có thể. Chỉ hút thuốc ở ban công. Tìm một bạn nữ ở ghép thích mèo.
(Lưu ý: bài đăng gốc ghi "Ab 1. Februar 2026", có khả năng là năm 2027 — vui lòng xác nhận ngày chuyển vào trực tiếp với chủ nhà.)'),
  ('37e2b60f-0065-4b6b-bcdb-311decfdb7c0'::uuid, 'tr', 'Großziethen''de Kadın WG''si (Maisonette) · Anmeldung mümkün', 'Großziethen, Brandenburg''da (Berlin''in hemen güneyinde) çatı katı dubleks dairede (kadın WG''si) büyük, aydınlık, sakin oda. Ayda 550 € her şey dahil, gizli masraf yok. Kaution: 2 aylık kira (1.100 €). Anmeldung mümkün. Sadece balkonda sigara içilir. Kedileri seven bir kadın alt kiracı aranıyor.
(Not: Orijinal gönderide "Ab 1. Februar 2026" yazmaktadır, muhtemelen 2027 kastedilmektedir — lütfen taşınma tarihini doğrudan ev sahibiyle teyit edin.)'),
  ('37e2b60f-0065-4b6b-bcdb-311decfdb7c0'::uuid, 'pt', 'WGfeminino em Großziethen (Maisonete) · Anmeldung possível', 'Quarto grande, iluminado e silencioso em um apartamento cobertura duplex (WGfeminino) em Großziethen, Brandemburgo (ao sul de Berlim). 550 €/mês com tudo incluído, sem custos ocultos. Kaution: 2 meses de aluguel (1.100 €). Anmeldung possível. Fumar apenas na varanda. Procurando por uma sublocatária que ame gatos.
(Nota: a postagem original indica "Ab 1. Februar 2026", provavelmente significando 2027 — confirme a data de mudança diretamente com o anfitrião.)'),
  ('37e2b60f-0065-4b6b-bcdb-311decfdb7c0'::uuid, 'hi', 'ग्रॉसज़ीथेन में महिलाओं का WG (मेसोनेट) · Anmeldung संभव', 'ग्रॉसज़ीथेन, ब्रांडेबर्ग (बर्लिन के ठीक दक्षिण में) में एक मेसोनेट अटारी अपार्टमेंट (महिलाओं का WG) में बड़ा, उज्ज्वल, शांत कमरा। €550/माह सब-शामिल, कोई छिपा हुआ खर्च नहीं। Kaution: 2 महीने का किराया (€1,100)। Anmeldung संभव। केवल बालकनी में धूम्रपान की अनुमति है। बिल्ली प्रेमियों की तलाश है।
(नोट: मूल पोस्ट में "Ab 1. Februar 2026" लिखा है, जिसका मतलब संभवतः 2027 है — कृपया होस्ट से सीधे मूव-इन की तारीख की पुष्टि करें।)'),
  ('95d8fd43-31fa-48f7-a4e9-27eec85c9713'::uuid, 'ja', 'ノイケルンの明るい73㎡の全館貸切アパート · バルコニー＋スタジオ · 2027年1月～3月', 'ノイケルン（クロイツケルン）、U8シェーンラインシュトラッセのすぐそばという素晴らしい立地にある、広々とした明るい73㎡のアパートです。

年の最初の3ヶ月間利用可能：2027年1月4日～3月27日。
月額1,200ユーロ。

南向きのバルコニーと作業用（絵画）スタジオが付いています。アパートは写真の通り家具付きです。

ご興味のある方は、詳細についてFacebookでホストに直接メッセージをお送りください。'),
  ('95d8fd43-31fa-48f7-a4e9-27eec85c9713'::uuid, 'es', 'Piso entero luminoso de 73㎡ en Neukölln · balcón + estudio · ene–mar 2027', 'Espacioso y luminoso apartamento de 73 m² en Neukölln (Kreuzkölln), una excelente ubicación justo al lado de la U8 Schönleinstrasse.

Disponible durante los primeros tres meses del año: 4 de enero – 27 de marzo de 2027.
1.200 € al mes.

Se incluye un balcón orientado al sur y un estudio de trabajo (pintura). El piso está amueblado como se muestra en las fotos.

Si estás interesado, envía un mensaje directamente al anfitrión en Facebook para obtener detalles.'),
  ('95d8fd43-31fa-48f7-a4e9-27eec85c9713'::uuid, 'fr', 'Appartement entier lumineux de 73㎡ à Neukölln · balcon + studio · janv–mars 2027', 'Appartement spacieux et lumineux de 73 m² à Neukölln (Kreuzkölln), un super emplacement juste à côté du métro U8 Schönleinstrasse.

Disponible pour les trois premiers mois de l''année : 4 janvier – 27 mars 2027.
1 200 € par mois.

Un balcon orienté sud et un studio de travail (peinture) sont inclus. L''appartement est meublé comme indiqué sur les photos.

Si vous êtes intéressé, envoyez directement un message à l''hôte sur Facebook pour plus de détails.'),
  ('95d8fd43-31fa-48f7-a4e9-27eec85c9713'::uuid, 'it', 'Luminoso appartamento intero di 73㎡ a Neukölln · balcone + studio · gen–mar 2027', 'Spazioso e luminoso appartamento di 73 m² a Neukölln (Kreuzkölln), ottima posizione proprio vicino alla fermata U8 Schönleinstrasse.

Disponibile per i primi tre mesi dell''anno: 4 gennaio – 27 marzo 2027.
1.200 € al mese.

Sono inclusi un balcone esposto a sud e uno studio di lavoro (pittura). L''appartamento è arredato come mostrato nelle foto.

Se sei interessato, manda un messaggio direttamente all''host su Facebook per i dettagli.'),
  ('95d8fd43-31fa-48f7-a4e9-27eec85c9713'::uuid, 'vi', 'Căn hộ nguyên căn 73㎡ ngập tràn ánh sáng tại Neukölln · ban công + studio · Tháng 1–Tháng 3 2027', 'Căn hộ rộng rãi và sáng sủa rộng 73 m² tại Neukölln (Kreuzkölln), một vị trí tuyệt vời ngay cạnh ga U8 Schönleinstrasse.

Có sẵn trong ba tháng đầu năm: 4 tháng 1 – 27 tháng 3 năm 2027.
1.200 € mỗi tháng.

Bao gồm ban công hướng nam và studio làm việc (vẽ tranh). Căn hộ được trang bị đầy đủ nội thất như trong hình.

Nếu bạn quan tâm, hãy nhắn tin trực tiếp cho chủ nhà trên Facebook để biết thêm chi tiết.'),
  ('95d8fd43-31fa-48f7-a4e9-27eec85c9713'::uuid, 'tr', 'Neukölln''de aydınlık 73㎡ daire · balkon + stüdyo · Oca–Mar 2027', 'Neukölln''de (Kreuzkölln), U8 Schönleinstrasse''nin hemen yanında harika bir konumda geniş ve aydınlık 73 m² daire.

Yılın ilk üç ayı için müsait: 4 Ocak – 27 Mart 2027.
Aylık 1.200 €.

Güney cepheli balkon ve çalışma (resim) stüdyosu dahildir. Daire fotoğraflarda gösterildiği gibi eşyaladır.

İlgileniyorsanız, detaylar için doğrudan Facebook üzerinden ev sahibiyle mesajlaşın.'),
  ('95d8fd43-31fa-48f7-a4e9-27eec85c9713'::uuid, 'pt', 'Apartamento inteiro luminoso de 73㎡ em Neukölln · varanda + estúdio · jan–mar 2027', 'Apartamento espaçoso e luminoso de 73 m² em Neukölln (Kreuzkölln), excelente localização bem perto da U8 Schönleinstrasse.

Disponível para os primeiros três meses do ano: 4 de janeiro – 27 de março de 2027.
1.200 € por mês.

Inclui uma varanda orientada a sul e um estúdio de trabalho (pintura). O apartamento está mobilado conforme mostrado nas fotos.

Se estiver interessado, envie uma mensagem diretamente ao anfitrião no Facebook para mais detalhes.'),
  ('95d8fd43-31fa-48f7-a4e9-27eec85c9713'::uuid, 'hi', 'Neukölln में चमकदार 73㎡ पूरा फ्लैट · बालकनी + स्टुडियो · जन-मार्च 2027', 'Neukölln (Kreuzkölln) में विशाल और चमकदार 73 m² अपार्टमेंट, U8 Schönleinstrasse के ठीक बगल में एक बेहतरीन स्थान।

वर्ष के पहले तीन महीनों के लिए उपलब्ध: 4 जनवरी - 27 मार्च 2027।
€1,200 प्रति माह।

दक्षिण की ओर मुख वाली बालकनी और एक कार्यशील (पेंटिंग) स्टुडियो शामिल हैं। फ्लैट तस्वीरों में दिखाए अनुसार सुसज्जित है।

यदि आप रुचि रखते हैं, तो विवरण के लिए सीधे फेसबुक पर होस्ट को संदेश भेजें।')
on conflict (listing_id, lang) do nothing;
