<div align="center">

<img src="icons/icon128.png" width="84" height="84" alt="Better Chrome Downloads" />

# Better Chrome Downloads

**Chrome'un kendi Material 3 (GM3) görünümünü bozmadan eksik olan tüm indirme özelliklerini geri getiren hafif, %100 yerel Manifest V3 eklentisi.**

*A lightweight, zero-telemetry Manifest V3 extension that upgrades Chrome's native Download Bubble and `chrome://downloads` UI with 1-click URL copying, source tracking, smart filters, and full control.*

[![Download Latest ZIP](https://img.shields.io/badge/%E2%AC%87%EF%B8%8F_Download_Latest_(ZIP)-1a73e8?style=for-the-badge)](https://github.com/HolyZephyros/better-chrome-downloads/releases/latest/download/better-chrome-downloads.zip)
[![Manifest V3](https://img.shields.io/badge/Manifest-V3-34a853?style=for-the-badge)](manifest.json)
[![Languages: 14](https://img.shields.io/badge/Languages-14-4285f4?style=for-the-badge)](_locales)
[![License: MIT](https://img.shields.io/badge/License-MIT-fbbc04?style=for-the-badge)](LICENSE)

</div>

---

## 🇬🇧 English

### Features
- **Authentic Chrome Material 3 (GM3) Design:** Matches Chrome's native *Recent downloads* bubble and `chrome://downloads` page in both Dark and Light modes, with responsive layouts for narrow windows and full RTL support.
- **1-Click Copy Download Link:** Exposes the full direct download URL hidden by modern Chrome (plus a separate redirected CDN URL option when different) and copies it with a single click.
- **Referrer Page Tracking:** Displays the source domain (`← site.com`) — click to copy the source URL, or `Shift + Click` to open the page.
- **Live Speed, Progress & Auto-Open Bubble:** Real-time speed, remaining time estimate, live `%` toolbar badge, and optional auto-open popup when a download completes.
- **Category, Status Filters & Sorting:** Filter by `All`, `Active`, `Failed`, `Deleted`, `Archives`, `Apps`, `Media`, `Images`, `Documents`, and `Other` (extension + MIME detection), instant search (`/`), drag-to-scroll chips bar, and sort by date, size, or name.
- **Full Control, Bulk Actions & Export:** Pause, resume, retry, bulk pause/resume/cancel active downloads, multi-select (`Shift + Click` range support) to copy links or export `.txt` / `.csv`, and safe disk deletion with confirmation dialogs.
- **Security & Error Alerts:** Visual warning/danger highlights plus optional desktop notifications for failed downloads or files requiring safety review.
- **Optional `Ctrl+J` Redirect:** Optionally redirect `chrome://downloads` to the full manager tab via optional `tabs` permission.
- **14 Languages Built-in:** Automatically matches your Chrome language — **English, Türkçe, Deutsch, Español, Français, Português (Brasil), Italiano, Русский, Polski, Nederlands, 日本語, 한국어, 简体中文, العربية (RTL)** *(falls back to English for all other locales)*.
- **Suppresses Default Bubble:** Automatically hides Chrome's limited built-in download bubble via `chrome.downloads.setUiOptions` *(configurable in settings)*.
- **Zero Dependencies & 100% Local:** Pure vanilla JS/CSS with zero telemetry or network requests.

### Installation (Load Unpacked)
1. Click **[⬇️ Download Latest ZIP](https://github.com/HolyZephyros/better-chrome-downloads/releases/latest/download/better-chrome-downloads.zip)** above and extract it to a permanent folder *(or `git clone https://github.com/HolyZephyros/better-chrome-downloads.git`)*.
2. Open `chrome://extensions` in Chrome / Chromium and enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select the extracted folder.
4. Pin the extension icon to your toolbar from the Extensions (`🧩`) menu.

**Shortcuts:** `Alt + J` (Open popup) • `Alt + Shift + J` (Open full tab) • `/` (Search)

---

## 🇹🇷 Türkçe

### Özellikler
- **Birebir Chrome Material 3 (GM3) Arayüzü:** Hem sağ üstteki *Son indirmeler* balonu hem de tam sekme görünümü Chrome'un koyu/açık temasıyla birebir aynı görünür; dar pencerelere uyumlu ve tam RTL desteklidir.
- **Tek Tıkla İndirme Bağlantısı Kopyalama:** Chrome'un gizlediği tam indirme URL'sini (ve farklıysa yönlendirilen CDN bağlantısını) tek tıkla panoya kopyalar.
- **Kaynak Sayfa (Referrer) Takibi:** Dosyanın hangi siteden indirildiğini gösterir; tıklayınca kaynak URL'yi kopyalar, `Shift + Tık` ile sayfayı yeni sekmede açar.
- **Canlı Hız, Kalan Süre & Bitince Otomatik Açılma:** Anlık hız, inen/toplam boyut, kalan süre, araç çubuğu simgesinde canlı `%` rozeti ve indirme bitince balonu otomatik açma seçeneği.
- **Kategori, Durum Filtreleri & Sıralama:** `Tümü`, `Aktif`, `Başarısız`, `Silinmiş`, `Arşiv`, `Uygulama`, `Medya`, `Görsel`, `Belge`, `Diğer` filtreleri (uzantı + MIME tabanlı), fareyle sürüklenebilir kategori barı, hızlı arama (`/`) ve tarih/boyut/ad sıralaması.
- **Tam Kontrol, Toplu İşlemler & Dışa Aktarma:** Duraklat, devam et, iptal et, tekrar indir, tüm aktif indirmeleri toplu duraklat/devam ettir/iptal et, çoklu seçimle (`Shift + Tık` aralık seçimi) linkleri toplu kopyala veya `.txt` / `.csv` olarak dışa aktar.
- **Güvenlik & Hata Uyarıları:** Tehlikeli/engelli/hatalı indirmelerde renkli görsel vurgu ve isteğe bağlı hata/güvenlik masaüstü bildirimleri.
- **İsteğe Bağlı `Ctrl+J` Yönlendirmesi:** Ayarlardan `chrome://downloads` sayfasını doğrudan tam yönetici sekmesine yönlendirebilirsin.
- **14 Yerleşik Dil Desteği:** Chrome diline göre otomatik açılır — **Türkçe, English, Deutsch, Español, Français, Português (Brasil), Italiano, Русский, Polski, Nederlands, 日本語, 한국어, 简体中文, العربية (RTL)** *(diğer tüm dillerde İngilizce açılır)*.
- **Varsayılan Balonu Gizleme:** Chrome'un kısıtlı varsayılan indirme balonunu otomatik devre dışı bırakır *(ayarlardan değiştirilebilir)*.
- **%100 Çevrimdışı & Şeffaf:** Harici kütüphane, takip kodu veya sunucu bağlantısı yoktur; tüm kod doğrudan tarayıcıda çalışır.

### Kurulum (30 Saniye)
1. Yukarıdaki **[⬇️ Download Latest ZIP](https://github.com/HolyZephyros/better-chrome-downloads/releases/latest/download/better-chrome-downloads.zip)** butonuna tıklayıp indir ve `.zip` dosyasını kalıcı bir klasöre çıkart *(veya `git clone https://github.com/HolyZephyros/better-chrome-downloads.git` çalıştır)*.
2. Chrome adres çubuğuna `chrome://extensions` yazıp gir ve sağ üstten **Geliştirici modu** anahtarını aç.
3. Sol üstteki **Paketlenmemiş öğe yükle** butonuna tıklayıp çıkarttığın klasörü seç.
4. Sağ üstteki yapboz (`🧩`) simgesinden eklentiyi araç çubuğuna sabitle (📌).

**Kısayollar:** `Alt + J` (Balonu aç) • `Alt + Shift + J` (Tam sayfa aç) • `/` (Ara)

---

## License
Released under the [MIT License](LICENSE).
