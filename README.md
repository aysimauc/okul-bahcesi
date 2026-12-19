# Okul Bahçesi

Eğitimden Eşitliğe: Yapay Zekâ hackathonu için geliştirilen, okul öncesinden ortaokula uzanan etkileşimli öğrenme uygulaması. Öğrenciler evdeki malzemelerle yapabilecekleri deneyleri bulabilir, yazı çalışabilir ve dersleri çevrimdışı inceleyebilir.

## VS Code ile çalıştırma

Klasörü VS Code ile açın. `index.html`, `style.css` ve `app.js` aynı dizinde kalmalıdır. İsteğe bağlı sohbet sunucusu Python 3 ile çalışır.

## Başlangıç

`index.html` dosyasını Chrome'da aç. Beş resimli karttan birini seç. Okul öncesindeki simgeler nokta birleştirme, boyama, eşleştirme, örüntü ve çimlenme etkinliklerini açar. Ortaokulda sınıf, ders ve konu sırasıyla ilerle. Laboratuvarda önce malzemelerini seç. Sağ alttaki Pofik simgesi sohbeti açar.

İlk etkinliği açtıktan sonra ana sayfada Kaldığım yerden devam et görünür. Son etkinlik ve günlük üç görev aynı tarayıcıda saklanır. Ortak bilgisayarda aynı tarayıcı profilini kullanan öğrenciler bu bilgileri paylaşır. Tarayıcı verilerini silmek ilerlemeyi kaldırır.

## Pofik ile sohbet

Sohbet alanında **Sohbeti etkinleştir** düğmesine bas. Chrome'un cihazdaki dil modeli kullanılabiliyorsa Pofik bu modele bağlanır. Chrome, desteklenen cihazlarda modeli ilk kullanımda indirebilir.

Ollama veya OpenAI API ile kullanmak için terminalde şu komutu çalıştır:

```powershell
python bahce_sunucu.py
```

Sunucu yalnızca bu bilgisayardaki `127.0.0.1:8766` adresini dinler. Ollama açıksa kurulu bir metin modeli kullanır. `OLLAMA_MODEL` ortam değişkeniyle belirli bir modeli seçebilirsin. OpenAI kullanacaksan aşağıdaki komut anahtarı ekranda göstermeden sorar ve sadece sunucu çalışırken bellekte tutar. Yerel Ollama modeli varsa sunucu önce onu kullanır.

```powershell
python bahce_sunucu.py --api-key-prompt
```

Pofik'e gönderilen mesaj ve oyun durumu seçilen dil modeline iletilir. Tarayıcıdaki model seçeneğinde bu işlem cihazda gerçekleşir. Öğrencilerle kullanmadan önce model yanıtlarını ve okulunuzun veri paylaşımı tercihlerini gözden geçirin.


Günlük görevler, son etkinlik ve boyamalar bu tarayıcıda yerel olarak saklanır. Deney Verisi Atölyesi örnek ölçümler kullanır. Oyunları ve basılı kartları kullanmak için model bağlantısı gerekmez.

Fen Laboratuvarı ideal sarkaç modelini kullanır. İp uzunluğu ve kütle seçebilir, ölçümleri karşılaştırabilir ve çalışma kâğıdını ölçüm tablosuyla birlikte PDF olarak indirebilirsin. PDF, tarayıcıda Türkçe karakterler korunarak oluşturulur. Seçilebilir metin gerektiren PDF'ler için Yazdır seçeneği de bulunur.

Dersler bölümünde 20 sınıf-ders birleşimi ve 151 özgün kısa konu anlatımı bulunur. 5–7. sınıflarda 2026–2027 Maarif Modeli, 8. sınıfta uygulanmakta olan önceki program esas alınmıştır. Konu sayfalarında açık MEB/MEBİ bağlantıları yer alır. Bunlar tam ders kitabı veya kazanım başına kapsamlı ders değildir. Oyunlar ayrı menüdedir. Arka plan müziği isteğe bağlıdır ve cihazda ses sentezler.

İlkokul yazı çalışmalarında çizgi, harf, sözcük ve paragraf etkinlikleri vardır. Ortaokulda 151 konu kartının her birinde adım adım anlatım, örnek veya uygulama ve sık karıştırılan nokta bulunur. Laboratuvar, malzeme seçimine göre önceden hazırlanmış deney varyantlarını filtreler. Bu uygulamada deneyin sonucu fiziksel denemeden gelir.

Yazı atölyesinde rehber çizgiler, Türk alfabesinin büyük harfleri, sözcük bankası ve resimli yazma konuları bulunur. Çizim geri bildirimi şablon yakınlığına dayanır; el yazısını bağımsız olarak tanımaz. Kesir dersi, yeni boyama çizimleri ve gölge deneyi eklenmiştir.

Her büyük harfin yanında Türkçeye göre eşlenmiş küçük harf bulunur. Çizimler rehbere uyum açısından iki ayrı bölümde kontrol edilir. Bahçe Sonatı özgün bir klasik piyano melodisidir ve uygulamanın kendi ses ayarıyla açılıp kapanabilir.

## Sesli yanıtlar
Dinle düğmesi tek yanıtı okur. Otomatik oku açıkken Pofik yeni yanıtları seslendirir. Durdur ile okumayı kesebilirsiniz.
Doğrudan açılan HTML, tarayıcıdaki Türkçe sesleri kullanır. Kadın sesine öncelik verir.
Yumuşak kadın sesiyle yapay zekâ seslendirmesi için paketi çıkarın ve klasörde `python bahce_sunucu.py --api-key-prompt --cloud-voice` çalıştırın. Bu durumda okunacak metin OpenAI’a gönderilir. İnternet ve ücretli API erişimi gerekir.
