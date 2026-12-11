// Gizlilik politikası: Play Store / App Store, uygulamanın topladığı verileri açıklayan herkese açık bir sayfa ister.
// Girişsiz açılır.

export const metadata = { title: "Gizlilik Politikası — Two Of Us" };

function H({ children }: { children: React.ReactNode }) {
  return <h2 className="mt-7 mb-2 text-xl">{children}</h2>;
}

export default function PrivacyPage() {
  return (
    <main className="safe-top mx-auto max-w-2xl px-5 pb-16 text-[15px] leading-relaxed font-medium">
      <div className="mt-6 text-xs font-semibold tracking-[0.2em] text-muted uppercase">Two Of Us</div>
      <h1 className="mt-1 text-3xl">Gizlilik Politikası</h1>
      <p className="mt-1 text-sm text-muted">Son güncelleme: 11 Aralık 2026</p>

      <p className="mt-5">
        Two Of Us, iki kişinin (bir çiftin) ortak görevlerini, takvimini ve anılarını paylaştığı özel bir uygulamadır.
        Uygulama yalnızca bu iki kişi tarafından kullanılır; herkese açık kayıt yoktur. Bu sayfa hangi verilerin neden
        tutulduğunu açıklar.
      </p>

      <H>Tutulan veriler</H>
      <ul className="list-disc space-y-1.5 pl-5">
        <li>
          <b>Profil:</b> ad, seçilen emoji veya profil fotoğrafı, tema tercihi. Giriş PIN&apos;i yalnızca tek yönlü
          şifrelenmiş (hash) olarak saklanır.
        </li>
        <li>
          <b>Uygulama içeriği:</b> görevler ve tamamlanma kayıtları, puanlar, ödüller, takvim etkinlikleri, alışveriş
          listesi, hayaller, sorulara verilen cevaplar, yorumlar, paylaşılan şarkılar.
        </li>
        <li>
          <b>Fotoğraflar:</b> yalnızca kullanıcının kendisinin seçip paylaştığı fotoğraflar (ör. Sensiz, anılar).
          Uygulama galeriye kendiliğinden erişmez.
        </li>
        <li>
          <b>Konum:</b> yalnızca kullanıcı konum paylaşımını açtığında ve uygulama açıkken alınır; partnere göstermek
          için sadece son konum saklanır. Paylaşım kapatılınca konum silinir. Arka planda konum alınmaz.
        </li>
        <li>
          <b>Bildirim anahtarı:</b> telefona bildirim gönderebilmek için cihazın bildirim anahtarı (Firebase Cloud
          Messaging / Web Push).
        </li>
      </ul>

      <H>Verilerin kullanımı</H>
      <p>
        Veriler yalnızca uygulamanın çalışması için kullanılır: iki kişinin birbirinin görevlerini, takvimini ve
        paylaşımlarını görmesi, hatırlatma ve bildirim gönderilmesi, ana ekran widget&apos;ının güncellenmesi. Reklam
        yoktur, analiz/izleme aracı yoktur, veriler satılmaz ve üçüncü kişilerle paylaşılmaz.
      </p>

      <H>Hizmet sağlayıcılar</H>
      <p>Uygulama şu altyapı hizmetleri üzerinde çalışır; veriler bunların sunucularında saklanır veya iletilir:</p>
      <ul className="mt-2 list-disc space-y-1.5 pl-5">
        <li>
          <b>Vercel</b> — web sunucusu
        </li>
        <li>
          <b>Supabase</b> — veritabanı (fotoğraflar dahil tüm uygulama verisi)
        </li>
        <li>
          <b>Google Firebase Cloud Messaging</b> — Android bildirimleri
        </li>
        <li>
          <b>OpenStreetMap</b> — konum haritası görselleri (yalnızca harita açıldığında)
        </li>
        <li>
          <b>Spotify, YouTube, Apple Music, SoundCloud</b> — paylaşılan bir şarkı çalınmak istendiğinde o hizmetin
          oynatıcısı açılır; bu oynatıcılar kendi gizlilik politikalarına tabidir
        </li>
      </ul>
      <p className="mt-2">Tüm bağlantılar şifrelidir (HTTPS).</p>

      <H>Saklama ve silme</H>
      <p>
        Veriler, kullanıcılar uygulamayı kullandığı sürece saklanır. Kullanıcılar görevlerini, etkinliklerini,
        fotoğraflarını ve paylaşımlarını uygulama içinden istedikleri zaman silebilir; konum paylaşımını kapatarak
        konumu silebilir. Hesabın ve tüm verilerin tamamen silinmesi için uygulamanın sahibine (Play Store
        sayfasındaki geliştirici iletişim adresi) yazmak yeterlidir; tüm veriler 30 gün içinde kalıcı olarak silinir.
      </p>

      <H>Çocuklar</H>
      <p>Uygulama çocuklara yönelik değildir ve 13 yaşından küçüklerden bilerek veri toplamaz.</p>

      <H>Değişiklikler</H>
      <p>Bu politika değişirse güncel hali bu sayfada yayınlanır.</p>
    </main>
  );
}
