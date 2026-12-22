# typefight — iş analizi ve ürün dokümanı

> Kaynak: Notion "İş Analizi ve Ürün Dokümanları" alt sayfası (`425165d9bca981ae9784dd29d444e09a`), ana sayfa `39f165d9bca980798ed5ceecc5d4b449`. Bu dosya 2026-12-02 tarihinde Notion'dan repoya taşındı. Notion sayfaları salt okunur arşiv olarak kalır; bu dosya bundan sonra tek kaynaktır.

> Notion alt sayfası "İş Analizi ve Ürün Dokümanları" — kurucu yazmıştır. Güncel durum: 12.11.2026.
>
> Bu dosya herkese açık repoda durduğu için yerel yol, kişisel bilgi ve özel tasarım bağlantıları çıkarılmıştır; kalan içerik Notion'daki metinle aynıdır.

> Ghost Duel odaklı web yazma oyunu: kör yazma simülatörü, hayalet (ghost) rakiplerle düello, rating, liderlik tablosu, rozetler. Tamamen tarayıcıda çalışır, sunucu tarafı doğrulama ile hile kontrolü yapar.

## Özet

Oyun çekirdeği, simülatör, hayalet düello akışı (eşleşme, geri sayım, canlı HP, sonuç, rematch), Elo rating, liderlik tablosu, profil ve kurtarma kodu, rozet sistemi çalışıyor. Bu hafta Faz 13-17 işleri yapıldı: kozmetik cursor efektleri, 20 saniyelik onboarding düellosu, ses efektleri + mute, loading/error/boş durum ve klavye cilası, analytics ve metrikler, CrazyGames portal hazırlığı, duel E2E senaryoları. Gerçek glitch sistemi yalnızca motor paketinde var, arayüze ve API'ye bağlı değil (Faz 9 kartları cevap bekliyor). Son commit 12.10.2026; sonraki işler henüz commitlenmedi.

## Teknik

- Repo: TuranAymis/typefight (43 commit, `main`; son commit 23.10.2026)
- npm workspaces monorepo: `apps/web` (Vite + React + TypeScript strict, Zustand, düz CSS Modules), `apps/api` (Hono; lokalde Node + Docker PostgreSQL, yayında Cloudflare Worker + D1), `packages/engine` (saf ve deterministik oyun mantığı), `packages/texts` (içerik JSON'u: kelime havuzları, rozetler, cursor efektleri, onboarding, sesler, analytics şeması)
- Kurallar (AGENTS.md): UI kütüphanesi ve Tailwind yok, localStorage yok (istemci kalıcılığı IndexedDB), yeni npm paketi eklemeden önce sor, motorda zaman/rastgelelik enjekte edilir
- Testler: Vitest (motor, texts, web, api: toplam yaklaşık 310 birim test, motor coverage eşiği geçiyor) ve Playwright E2E (45 test, hem normal site hem portal build projesi)
- CI: GitHub Actions (format, lint, typecheck, test, coverage, E2E, build, CrazyGames build kontrolü)

## Bu hafta eklenenler

- **Analytics:** 7 anonim olay (game_open, sim_started/completed, duel_started/completed, rematch, glitch_fired), D1/D7 retention, duel/oyuncu ve rematch oranı için korumalı `/api/admin/metrics`; Do Not Track'e saygı, kişisel veri yok
- **Portal hazırlığı:** CrazyGames seçildi (Poki 16:9 tuval ve harici istek kısıtı yüzünden uygun değil); `npm run build:crazygames` (0,26 MB, 3 dosya), CORS izin listesi, portal SDK adaptörü, gizlilik politikası taslağı
- **Ses ve görünüm:** Web Audio ile sentezlenen 5 ses (harici ses dosyası yok), 3 kozmetik cursor efekti (rozetle açılır), onboarding düellosu
- **UX:** ErrorBoundary, odak yönetimi, skip link, klavye gezinmesi

## Geçmiş Trello durumu (kaldırıldı; 2026-12-02'de GitHub'a geçildi)

- **DONE:** Faz 14 loading/error/empty state ve klavye cilası
- **MANUAL TEST:** Faz 13 cursor efektleri, Faz 14 onboarding duel, Faz 14 ses efektleri, Faz 15 analytics, Faz 17 CrazyGames/Poki hazırlığı, Faz 10 duel HUD ve savaş geri bildirimleri
- **NEED ANSWER:** Faz 10 duel Playwright E2E (glitch senaryosu kodda yok), Faz 9 SCRAMBLE/BLACKOUT ve STATIC/OVERCLOCK efektleri
- **Backlog:** Faz 15 analytics gizlilik denetimi, Faz 16 alpha (5 kişi) ve closed beta (15-30 kişi), Faz 17 gameplay video/GIF, production smoke test ve monitoring, public release, Faz 18 4 haftalık validation ve 12. hafta karar kapısı

## 21.10.2026 güncellemesi

- **Commitlendi:** glitch saldırıları canlı düelloya bağlı (ADR `docs/adr-glitch-integration.md`), geri bildirim bağlantısı, reklam yer tutucuları, smoke test, regresyon seti.
- **Reklam yer tutucuları:** `VITE_AD_PLACEHOLDERS=true` ile menü, sonuç, liderlik ve profilde sabit boyutlu banner (320x50 / 728x90); yazma ve düello ekranlarında hiç yok; CrazyGames build'inde her zaman kapalı
- **Smoke test:** `npm run smoke -- --api <url> [--web <url>]` ve `docs/monitoring.md` runbook'u. **Staging'de POST /api/player ve GET /api/leaderboard 500 veriyor**: staging D1 şeması geride görünüyor (deploy workflow'u migration uygulamıyordu; adım eklendi). `wrangler login` ile migration uygulanmalı
- **Regresyon:** `npm run test:regression` (önce birim testleri, sonra Playwright); 90 E2E geçiyor. Düzeltilenler: 360px liderlik başlığı taşması, düello çift React key'i, glitch analytics testindeki yarış durumu
- **Trello:** alpha, closed beta, public release, 4 hafta validation ve 12. hafta kararı TODO'ya alındı (gerçek oyuncu gerektiriyor); reklam ve smoke kartları MANUAL TEST

## 23.10.2026 güncellemesi

- **Manuel test turu:** DONE'a geçenler: reklam yer tutucuları, canlı WPM/doğruluk/süre, duel HUD, zafer/yenilgi/rematch, SCRAMBLE/BLACKOUT, STATIC/OVERCLOCK, 3 kozmetik cursor, 20 sn onboarding, Türkçe Q/F, simulator 3 satırlık pencere. REJECTED FROM TEST: Simulator ana ekranı (Esc ile yeniden başlatma yoktu; kodda eklendi, yeniden kontrol bekliyor) ve Ses efektleri ("Sound: off" iken tuş sesi geliyor; neden kodda bulunamadı).
- **Esc ile yeniden başlatma:** Simulator'da Esc artık pratiği sıfırlıyor (e2e testi eklendi).
- **Reklam yer tutucusu davranışı:** önce sağlayıcı (AdSense) reklamı gösterilir; engellenir, boş döner veya 4 sn içinde dolmazsa kendi uygulama tanıtımı görünür. Sabit boyut, yerel ikon, `rel="noopener sponsored"`; CrazyGames build'inde reklam hiç yok. `adprovider` Playwright projesi eklendi.
- **Kararlar:** telefon desteği şimdilik yok (ekran klavyesi açılmıyor), yalnızca Q klavye (F klavye yok sayılıyor), CrazyGames konusu sonraya bırakıldı, geri bildirim formu adresi değerlendirilecek.
- **Yeni Backlog kartları:** staging D1 migration + smoke, production D1 migration 0006/0007 + gizli anahtarlar, CrazyGames hesap/mağaza/gizlilik yayını.

## Açık işler

- [ ] `wrangler login`, staging D1 migration'ı, sonra smoke testi yeşile çevirmek
- [ ] MANUAL TEST'teki kartları elle denemek: cursor efektleri, onboarding, sesler, analytics, portal
- [ ] Deploy öncesi D1 migration'ları 0006 (cursor efekti) ve 0007 (analytics) uygulamak; `METRICS_TOKEN` ve `ALLOWED_ORIGINS` gizli anahtarlarını ayarlamak
- [ ] CrazyGames hesabı, mağaza sayfası ve gizlilik politikasının yayınlanması
- [ ] Faz 9 glitch efektlerinin kararı; sonra glitch'in arayüze/API'ye bağlanması ve E2E'si
- [ ] Alpha ve closed beta için gerçek oyuncular

## Dokümanlar

`docs/spec.md` (Türkçe, yetkili tasarım dokümanı), `docs/portal-crazygames.md`, `apps/web/public/gizlilik.html` ve `privacy.html` (yayındaki gizlilik metni), `apps/api/README.md`. Orijinal proje spesifikasyonu (TypeFight.io Project Specification Document) ve "Güncel Durum — 16.10.2026" notu Notion alt sayfalarında kalır; bu repoda ayrı bir kopyası yoktur.

## 05.11.2026 güncellemesi

- **Trello (done olmayanlar):**
  - MANUAL TEST: "Simulator ana ekranını oluştur"; "Ses efektleri ve mute ayarını ekle"; "Gameplay video, GIF ve feedback girişini hazırla"
  - NEED ANSWER: "4 haftalık validation dönemini yürüt"; "12. hafta karar kapısını uygula"; "Public release ve topluluk paylaşımlarını yap"
- Bu bölümün 23.10.2026 tarihli teknik ve Trello kısımları bu tarihten sonra yeniden doğrulanmadı. Repo'nun güncel hali ayrıca kontrol edilmeli.

## 05.11.2026 tasarım güncellemesi

- **Tasarım:** Stitch referansı yerine yeni bir tasarım sistemi hazırlandı (10 ekran: ana menü, simulator setup, typing 1280 ve 1024, results 1280 ve 360, duel HUD, leaderboard, profile, onboarding). Tasarım dosyası repoda tutulmaz; bağlantısı kurucu notlarında.
- **Uygulama:** Mevcut yapı ve butonlar korundu, yalnızca görsel katman değişti: koyu HUD renk tokenları (`index.css`), sabit köşeler, Inter etiket fontu (`index.html`), düz arka plan (`App.module.css`). Mockup'taki düzen birebir uygulanmadı; Gauntlet, nickname ve duel lobi akışları yerinde.
- **Test:** typecheck temiz, 88 birim test geçti, build temiz, 96 e2e test geçti (3 skip). Görsel kontrol yapılmadı.
- **Commit:** yok (o tarihte değişiklikler `apps/web` çalışma ağacında duruyordu).
- **Durum:** TypeFight henüz bitmedi. Faz 17 / Faz 18 kartları (public release, 4 haftalık validation, 12. hafta karar kapısı) gerçek oyuncu ve zaman gerektiriyor.

## Tamamlanan İşler Arşivi (29 Ekim 2026 öncesi)

Arşivlenen kart sayısı: 67. Kaynak: eski Trello "Web and Games" panosu, DONE sütunu; son aktivite 2026-10-29 öncesi. Liste kaydı olarak korunuyor.

- Faz 0 | BE | Cloudflare D1 veritabanını oluştur (son aktivite: 2026-10-06)
- Faz 0 | BE | Cloudflare Worker + Hono API oluştur (son aktivite: 2026-10-06)
- Faz 0 | CI pipeline oluştur (son aktivite: 2026-10-06)
- Faz 0 | Lint, format ve typecheck altyapısını kur (son aktivite: 2026-10-06)
- Faz 0 | Monorepo klasör yapısını oluştur (son aktivite: 2026-10-06)
- Faz 0 | npm workspaces yapılandır (son aktivite: 2026-10-06)
- Faz 0 | Repo ve temel proje dosyalarını oluştur (son aktivite: 2026-10-06)
- Faz 0 | Test altyapısını kur: Vitest + Playwright (son aktivite: 2026-10-06)
- Faz 0 | WEB | React + Vite + TypeScript frontend oluştur (son aktivite: 2026-10-06)
- Faz 0 | WEB+BE | Staging ve ilk Cloudflare deployment'ı yap (son aktivite: 2026-10-06)
- Faz 1 | CORE | Backspace ve hata davranışlarını scoring engine'e ekle (son aktivite: 2026-10-06)
- Faz 1 | CORE | Deterministik engine doğrulama testleri ekle (son aktivite: 2026-10-06)
- Faz 1 | CORE | Engine edge-case fixture setini oluştur (son aktivite: 2026-10-06)
- Faz 1 | CORE | Engine public API'sini sadeleştir (son aktivite: 2026-10-06)
- Faz 1 | CORE | Engine test coverage hedefini %90+ yap (son aktivite: 2026-10-06)
- Faz 1 | CORE | Engine'i DOM, ağ ve system clock bağımsız hale getir (son aktivite: 2026-10-06)
- Faz 1 | CORE | Faz 1 regression suite'i CI'a bağla (son aktivite: 2026-10-06)
- Faz 1 | CORE | Scoring engine: WPM, raw WPM, accuracy, consistency (son aktivite: 2026-10-06)
- Faz 1 | CORE | SessionRecord ve temel domain tiplerini oluştur (son aktivite: 2026-10-06)
- Faz 1 | CORE | Türkçe karakter ve locale testlerini yaz (son aktivite: 2026-10-06)
- Faz 2 | WEB | Paste ve IME kontrollerini ekle (son aktivite: 2026-10-06)
- Faz 2 | WEB | Türkçe Q/F klavye davranışını doğrula (son aktivite: 2026-10-22)
- Faz 3 | WEB | 15/30/60 saniye ve TR/EN modlarını ekle (son aktivite: 2026-10-09)
- Faz 3 | WEB | Simulator Playwright E2E akışını yaz (son aktivite: 2026-10-09)
- Faz 3 | WEB | Simulator sonuç ekranını oluştur (son aktivite: 2026-10-09)
- Faz 3 | WEB | Canlı WPM, accuracy, timer ve progress ekle (son aktivite: 2026-10-22)
- Faz 4 | WEB | Cyberpunk design tokenlarını oluştur (son aktivite: 2026-10-09)
- Faz 4 | WEB | Ortak UI componentlerini oluştur (son aktivite: 2026-10-09)
- Faz 4 | WEB | Reduced motion ve erişilebilirlik temelini ekle (son aktivite: 2026-10-09)
- Faz 5 | BE | Anonim player oluşturma akışını yaz (son aktivite: 2026-10-12)
- Faz 5 | BE | Profil endpoint'i ve temel istatistikleri oluştur (son aktivite: 2026-10-12)
- Faz 5 | BE | Session start endpoint'ini oluştur (son aktivite: 2026-10-12)
- Faz 5 | BE | Session submit ve server-side score hesaplamasını oluştur (son aktivite: 2026-10-12)
- Faz 5 | WEB | Nickname seçim ekranı ve küfür filtresini oluştur (son aktivite: 2026-10-12)
- Faz 6 | BE | Rate limit ve historical anomaly kontrolü ekle (son aktivite: 2026-10-12)
- Faz 6 | BE | Session token güvenlik kontrollerini ekle (son aktivite: 2026-10-12)
- Faz 6 | BE | Şüpheli typing ritmi tespiti ekle (son aktivite: 2026-10-12)
- Faz 7 | CORE | Combo ve 500ms stagger davranışını ekle (son aktivite: 2026-10-06)
- Faz 7 | CORE | computeDamage ve simulateDuel fonksiyonlarını yaz (son aktivite: 2026-10-06)
- Faz 7 | CORE | Duel deterministiklik ve damage testlerini yaz (son aktivite: 2026-10-06)
- Faz 7 | CORE | Duel HP ve damage modelini oluştur (son aktivite: 2026-10-07)
- Faz 8 | BE | Cold-start bot kayıt üreticisini oluştur (son aktivite: 2026-10-12)
- Faz 8 | BE | Ghost matchmaking sorgusunu oluştur (son aktivite: 2026-10-12)
- Faz 8 | WEB | Ghost HP ve damage replay'ini ekle (son aktivite: 2026-10-12)
- Faz 8 | WEB | Ghost replay clock ve cursor sistemini oluştur (son aktivite: 2026-10-12)
- Faz 8 | WEB+BE | Ghost fallback ve [BOT] gösterimini bağla (son aktivite: 2026-10-12)
- Faz 9 | CORE | Glitch cooldown ve başarısız saldırı kurallarını ekle (son aktivite: 2026-10-06)
- Faz 9 | CORE | Glitch fire kaydı ve replay eventlerini oluştur (son aktivite: 2026-10-06)
- Faz 9 | CORE | Seeded glitch placement sistemini oluştur (son aktivite: 2026-10-06)
- Faz 9 | WEB | SCRAMBLE ve BLACKOUT efektlerini oluştur (son aktivite: 2026-10-22)
- Faz 9 | WEB | STATIC ve OVERCLOCK efektlerini oluştur (son aktivite: 2026-10-22)
- Faz 10 | WEB+BE | Duel glitch E2E senaryosunu yaz (Faz 9 sonrası) (son aktivite: 2026-10-16)
- Faz 10 | WEB+BE | Duel Playwright E2E senaryolarını yaz (son aktivite: 2026-10-16)
- Faz 10 | WEB | Duel HUD ve savaş geri bildirimlerini tamamla (son aktivite: 2026-10-22)
- Faz 10 | WEB | Victory, defeat, rematch ve new opponent akışını oluştur (son aktivite: 2026-10-22)
- Faz 11 | CORE+BE | Elo rating sistemini oluştur (son aktivite: 2026-10-12)
- Faz 11 | WEB+BE | Profil ekranı ve recovery code akışını oluştur (son aktivite: 2026-10-12)
- Faz 12 | BE | Leaderboard endpoint ve cache oluştur (son aktivite: 2026-10-12)
- Faz 12 | WEB | Leaderboard ekranını oluştur (son aktivite: 2026-10-12)
- Faz 13 | BE+WEB | Badge sistemini ve 10 temel rozeti oluştur (son aktivite: 2026-10-12)
- Faz 13 | WEB | 3 kozmetik cursor efektini oluştur (son aktivite: 2026-10-22)
- Faz 14 | WEB | Loading, error, empty state ve keyboard navigation cilasını yap (son aktivite: 2026-10-16)
- Faz 14 | WEB | 20 saniyelik onboarding duel oluştur (son aktivite: 2026-10-22)
- Faz 15 | BE | Analytics verisinin doğruluğunu ve gizlilik sınırlarını kontrol et (son aktivite: 2026-10-16)
- Kalan manuel kontroller | IME + Cloudflare + CI (son aktivite: 2026-10-06)
- Ad placeholders (banner slots on calm screens) (son aktivite: 2026-10-22)
- UX | Simulator metin akışı yalnızca 3 satırlık kayan pencere göstersin (son aktivite: 2026-10-22)

## Kapsam ve test planı (01.12.2026, denetim)

**IN SCOPE:** Simulator (15/30/60, TR/EN), Ghost Duel (eşleşme, canlı HP, glitch, rematch), Elo, liderlik, profil/kurtarma kodu, rozetler, kozmetik cursor, onboarding düellosu, ses, analytics, reklam yer tutucuları, CrazyGames portal build'i (başvuru ertelendi).

**OUT OF SCOPE (şimdilik):** Gauntlet oyun mantığı ve savaş ekranı (ekran yer tutucu; kapsam kararı bekliyor), telefon desteği (karar: yalnız Q klavye), staging/production D1 migration ve secret işlemleri (sahip işlemi), CrazyGames başvurusu, public release.

**Test planı (Trello `[TFIGHT] 01`, web — Playwright):**

- `e2e/pages/*.page.ts` sayfa nesneleri (Menu, Simulator, Results, Duel, Leaderboard, Profile, Nickname, Onboarding); seçiciler yalnız `getByRole` / `getByTestId`.
- `e2e/tests/smoke/` (`@smoke`) ve `e2e/tests/regression/` (`@regression`); komutlar `npx playwright test --grep @smoke|@regression`. Mevcut `chromium`, `adprovider`, `portal` projeleri korunur.
- Dış bağlantılar `page.route` ile sahte; canlı servis/D1 yok; `npm run smoke` dağıtılmış URL'leri yoklar ve ayrı kalır.
- Taban (01.12.2026, HEAD cc110e5): 340 birim test, lint/typecheck temiz, Playwright 96 geçti / 3 atlandı.
