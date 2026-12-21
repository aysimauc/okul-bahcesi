# Okul Bahçesi

**El feneri olmayan bir öğrenci gölge deneyini nasıl yapabilir?** Okul Bahçesi’nde öğrenci masa lambası, karton ve duvarı seçtiğinde Deney Masası ona bu malzemelerle uygulayabileceği bir deney önerir. Öğrenci önce tahminini yazar, ardından kartonu lambaya yaklaştırarak gölgenin nasıl değiştiğini gözlemler.

Okul Bahçesi, okul öncesinden ortaokula kadar çocukların ders materyallerine ve bireysel desteğe erişimini kolaylaştırmayı amaçlayan bir web uygulamasıdır. Özellikle internet bağlantısı sınırlı olan ve deney araçlarına ulaşmakta zorlanan öğrencileri hedefler.

![Okul Bahçesi ana menüsündeki beş etkinlik alanı](ana-menu.png)

## Çalıştırma

1. Depoyu ZIP olarak indirip aç veya klonla. Dosyaları aynı klasörde tut.
2. Temel etkinlikleri denemek için `index.html` dosyasını güncel bir tarayıcıda aç.
3. POFİK’in yerel sunucu seçeneğini kullanmak için Python 3 ile `python bahce_sunucu.py` komutunu çalıştır. Uygulama tarayıcıda açılır. Ollama veya yapılandırılmış OpenAI API erişimi varsa sohbet sunucu üzerinden çalışabilir; model olmadan temel etkinlikler çalışmaya devam eder. API anahtarını depoya veya tarayıcı koduna ekleme.

## Öğrenme Alanları

| Bölüm | Öğrenci ne yapar? |
| --- | --- |
| Okul Öncesi | Noktaları birleştirir, resimleri boyar, eşleri bulur ve örüntüleri tamamlar. |
| İlkokul | POFİK’in çizimini izler, büyük ve küçük harfleri yan yana çalışır. Ekrandaki harflerle sözcük oluşturur veya kendi yazısını yazar. |
| Ortaokul | 5, 6, 7 veya 8. sınıfı seçer. Matematik, Türkçe, fen bilimleri, sosyal bilgiler ve İngilizce konularını örneklerle çalışır. Doğa Sineması’nda kısa animasyonlar izler. |
| Laboratuvar | Eldeki malzemelerle deney planlar. Sanal sarkaçta ölçümlerini karşılaştırır ve çalışma kâğıdını PDF olarak indirir. |
| Oyunlar | Matematik ve dil etkinliklerinde öğrendiklerini oyunlarla pekiştirir. |

| Parça Parça Boyama | POFİK ile Harf Çizimi |
| --- | --- |
| ![Renk paletiyle boyanmış oyuncak ayı](boyama.png) | ![POFİK büyük A ve küçük a harflerinin çizimini gösteriyor](harfler.png) |

## Deney Masası Nasıl Çalışır?

1. Öğrenci elindeki malzemeleri işaretler.
2. Uygulama, seçimi her deney için önceden tanımlanmış malzeme listeleriyle karşılaştırır. Tüm gereksinimleri karşılanan deneyleri gösterir.
3. Eksik malzeme varsa kayıtlı alternatifleri ve tek bir ek malzemeyle yapılabilecek deneyleri listeler.
4. Öğrenci bir deney seçer, yönergeleri izler ve gözlemini tahminiyle karşılaştırır.

Bu eşleştirme tarayıcıda çalışır ve dil modeli gerektirmez.

![Masa lambası, duvar ve karton seçildiğinde önerilen ışık ve gölge deneyi](deney-masasi.png)

## Yazılım Mimarisi

Uygulamanın temel işlevleri tarayıcıda çalışır. Dersler, oyunlar ve deneyler için sunucuya istek gönderilmez. POFİK, cihazda uygun bir model varsa doğrudan tarayıcıdan yanıt üretebilir. Diğer model seçenekleri için yerel bir Python sunucusu devreye girer.

| Bileşen | Teknoloji | Görevi |
| --- | --- | --- |
| Arayüz | HTML5 ve CSS | Etkinlik kartlarını, çalışma alanlarını ve farklı ekran boyutlarına uyum sağlayan düzeni tanımlar. |
| Uygulama mantığı | JavaScript, DOM ve Canvas | Kullanıcı etkileşimlerini işler, çizimleri değerlendirir ve deneyleri simüle eder. |
| Yerel kayıt | Web Storage API (`localStorage`) | Son etkinliği, günlük görevleri ve boyamaları aynı tarayıcı profilinde saklar. |
| Görüntü ve ses | WebM, Web Audio API ve Web Speech API | Animasyonları oynatır, müziği üretir ve cihazdaki uygun sesle metinleri okur. |
| İsteğe bağlı sunucu | Python 3, `http.server` ve `urllib` | Yerel HTTP isteklerini işler ve model servisleriyle iletişimi yönetir. |

### Çizim ve Simülasyon

**Harf çizimi.** JavaScript, öğrencinin çizdiği izi kılavuz çizgiyle karşılaştırır. Büyük ve küçük harfleri ayrı ayrı değerlendirir. Geri bildirim, serbest el yazısını okumak yerine çizimin şablona ne kadar yaklaştığını gösterir.

**Sarkaç.** Uygulama, küçük açılarda ideal bir sarkacın periyodunu `T = 2π√(L/g)` bağıntısıyla hesaplar. Burada `L` metre cinsinden ip uzunluğu, `g` ise 9,81 m/s² olarak alınan yer çekimi ivmesidir. Öğrenci aynı uzunlukta farklı kütleleri deneyerek modelde periyodun değişmediğini görebilir.

### POFİK Nasıl Yanıt Üretir?

Öğrenci “İpi uzatınca ne değişir?” diye sorduğunda uygulama, soruyla birlikte o anki etkinlik bilgilerini de modele iletir. Böylece model, açıklamasını öğrencinin üzerinde çalıştığı deneye göre oluşturabilir.

- **Cihazdaki model** desteklenen tarayıcılarda `LanguageModel` API’si üzerinden çalışır. İlk kullanımda modelin indirilmesi gerekebilir.
- **Yerel sunucu** `/api/status` üzerinden kullanılabilir modeli bildirir. `/api/chat` isteklerinde önce uygun bir Ollama modeli arar. Uygun model yoksa ve API anahtarı tanımlanmışsa OpenAI hizmetini kullanır.
- **Sesli yanıt** için öğrenci “Dinle” seçeneğini kullanabilir veya otomatik okumayı açabilir. İsteğe bağlı bulut seslendirmesi `/api/voice` üzerinden çalışır.

### Çevrim Dışı Kullanım ve Gizlilik

Uygulama dosyaları cihazda bulunduğunda temel etkinlikler çevrim dışı kullanılabilir. Harici bağlantılar ve bulut hizmetleri internet gerektirir. OpenAI seçildiğinde sohbet içeriği ve etkinlik bilgileri, bulut seslendirmesi açıldığında ise okunacak metin ilgili hizmete gönderilir.

Aynı tarayıcı profilini kullanan öğrenciler kayıtlı ilerlemeyi paylaşır. Tarayıcının site verileri silinirse bu kayıtlar da silinir.
