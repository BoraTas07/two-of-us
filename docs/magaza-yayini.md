# Two Of Us — Mağazada yayınlama

Uygulama mağazalarda **yalnızca ikimiz için** yayınlanır:
- Play Store'da **dahili test**: en fazla 100 kişi, yalnızca eklenen e-postalar görür; 12 test kişisi veya 14 gün şartı yok.
- App Store'da **TestFlight**: uygulamanın sayfası herkese açık değildir.

Hazır dosyalar (`.aab` dosyasını `android/build.sh` üretir, depoya konmaz):

| Dosya | Ne için |
|---|---|
| `dist/two-of-us.aab` | Play Console'a yüklenecek paket (Android 16 / API 36 hedefli) |
| `docs/magaza/simge-512.png` | Uygulama simgesi 512×512 |
| `docs/magaza/one-cikan-gorsel-1024x500.png` | Öne çıkan görsel |
| `docs/magaza/ekran-*.png` | Telefon ekran görüntüleri 1080×1920 |
| https://two-of-us-tau.vercel.app/gizlilik | Gizlilik politikası adresi |

## Google Play — adım adım

1. **Geliştirici hesabı:** https://play.google.com/console → "Kişisel" hesap.
   - Ücret: tek seferlik 25 $.
   - Kimlik doğrulaması istenir: kimlik fotoğrafı ve telefon numarası. Onay birkaç gün sürebilir.
2. **Uygulama oluştur:**
   - Ad: *Two Of Us*.
   - Varsayılan dil: Türkçe.
   - Uygulama veya oyun: Uygulama.
   - Ücretsiz.
   - Beyan kutularını işaretle.
3. **Test et ve yayınla → Test → Dahili test:**
   - **Test kullanıcıları:** bir e-posta listesi oluştur ve ikinizin Google hesabını ekle.
   - **Yeni sürüm oluştur:**
     - Uygulama imzalama sorulursa **"Google tarafından oluşturulan anahtarı kullan"** (önerilen) seç.
     - `two-of-us.aab` dosyasını yükle.
     - Sürüm notu: "İlk sürüm".
   - **Kaydet → İncele → Dahili teste yayınla.**
4. **Uygulama içeriği** (Play isterse; ayrıntılar aşağıdaki cevaplarda):
   - Gizlilik politikası
   - Uygulama erişimi
   - Reklamlar
   - İçerik derecelendirmesi
   - Hedef kitle
   - Veri güvenliği
5. **Telefona kurulum:**
   - Dahili test sayfasındaki **"Katılma bağlantısını kopyala"** ile linki ikinizin telefonuna gönder.
   - Linkten **Katıl** de, sonra Play Store'dan **Yükle**.
   - Önce elle kurulan eski uygulamayı kaldırın; imza farklı olduğu için üstüne kurulmaz.
   - Bir kez PIN ile giriş yapın; widget kendiliğinden bağlanır.
   - Bundan sonra güncellemeler Play Store'dan gelir.
6. **Firebase:**
   - Play'in imzası farklı olduğu için ek bir ayar gerekmez; bildirimler paket adına bağlı.
   - Yine de bildirim gelmezse Profil → Bildirimler'den durum kontrol edilir.

## Play Console soruları — hazır cevaplar

- **Gizlilik politikası:** https://two-of-us-tau.vercel.app/gizlilik
- **Uygulama erişimi:** "Tüm işlevler özel erişim gerektiriyor".
  - Talimat: "Özel aile uygulamasıdır; yalnızca iki kayıtlı kişi PIN ile giriş yapar."
  - Dahili testte inceleme olmadığı için PIN vermek gerekmez.
- **Reklam:** Hayır.
- **İçerik derecelendirmesi:**
  - Kategori: "Yardımcı Program, Verimlilik, İletişim veya Diğer".
  - Şiddet/cinsellik/kumar vb. hepsine Hayır.
  - "Kullanıcılar birbiriyle iletişim kurabilir / içerik paylaşabilir": **Evet**.
  - "Konum paylaşımı": **Evet**.
- **Hedef kitle:** 18 yaş ve üzeri.
- **Veri güvenliği:**
  - Veri toplanıyor mu: Evet. Aktarımda şifreli: Evet.
  - Silme isteği: Evet (gizlilik sayfasındaki yol).
  - Toplanan veriler:

    | Veri | İşaretlenecek seçenek |
    |---|---|
    | Konum — Hassas konum | İsteğe bağlı, uygulama işlevi |
    | Kişisel bilgi — Ad | Uygulama işlevi |
    | Fotoğraflar | İsteğe bağlı, uygulama işlevi |
    | Uygulama etkinliği — Diğer kullanıcı içeriği (görevler, takvim, yorumlar) | Uygulama işlevi |
    | Cihaz kimlikleri — bildirim anahtarı | Uygulama işlevi |

  - Hiçbiri üçüncü kişilerle **paylaşılmıyor**; reklam veya analiz yok.
- **Kategori:** Yaşam Tarzı. **E-posta:** kendi e-postan (mağazada görünür).

## Mağaza metinleri

- **Kısa açıklama (80):** İkimizin görevleri, ortak takvimi, anıları ve küçük ödülleri tek yerde.
- **Tam açıklama:**

  > Two Of Us, iki kişinin günlük hayatını birlikte düzenlediği sıcak bir uygulama.
  >
  > • Görevler ve alışkanlıklar: birbirinize görev verin, tamamladıkça havuç kazanın, seri yapın.
  > • Ortak takvim: etkinlikler, çalışma saatleri ve günü renklendiren "vibe"lar.
  > • Mağaza: kazandığınız havuçlarla birbirinizden küçük ödüller isteyin.
  > • Biz köşesi: günün sorusu, hayaller, alışveriş listesi, anılar ve "Sensiz" fotoğrafları.
  > • Anında bildirimler ve ana ekran widget'ı.
  > • Mevsime göre değişen temalar.

## App Store (sonra) — gerekenler

1. **Apple Developer Program:** yıllık 99 $. Kimlik doğrulaması Apple Developer uygulamasından yapılır.
2. **iOS uygulaması yazılmalı.** Şu anki Android uygulaması iPhone'da çalışmaz. Gerekenler:
   - Swift ile sayfayı gösteren bir uygulama,
   - **WidgetKit** ile ana ekran widget'ı,
   - bildirimler için APNs (Firebase'e Apple anahtarı yüklenir),
   - kamera, galeri ve konum izinleri.
3. **Derleme için Mac gerekir.** Bu çalışma ortamı Linux. Seçenekler:
   - GitHub Actions'ın macOS makineleri, App Store Connect API anahtarıyla otomatik yükler,
   - ya da bir Mac'te Xcode.
4. **TestFlight dahili test:**
   - Partnerin App Store Connect ekibine kullanıcı olarak eklenir.
   - Dahili testçiler için Apple incelemesi gerekmez.
   - Her derleme 90 gün geçerli, düzenli yeni sürüm gerekir.
5. **Herkese açık App Store yayını istenirse:**
   - Apple, yalnızca web sayfası gösteren uygulamaları reddedebilir (kural 4.2). Widget ve bildirimler bunu aşmaya yardımcı olur.
   - Hesap açılan uygulamalarda uygulama içinden hesap silme zorunlu.
   - İnceleme için demo hesap gerekir.
   - Gizlilik etiketleri doldurulmalı.

## Not: imza anahtarı

`android/twoofus.keystore` herkese açık GitHub deposunda duruyor:
- Play'de Google kendi gizli anahtarıyla imzalar; bizimki yalnızca "yükleme anahtarı" olur. Play Console şifresi olmadan kimse bir şey yükleyemez.
- Elle kurulan APK için ise bu anahtar herkesin elinde demek. Play'e geçince elle kurulan APK'yı bırakmak daha güvenli.
