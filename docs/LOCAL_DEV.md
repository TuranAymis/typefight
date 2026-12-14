# Lokal geliştirme

TypeFight lokalde hiçbir bulut kaynağına bağlanmadan çalışır. API (Cloudflare Worker + Hono) `wrangler dev` ile Miniflare/workerd içinde koşar; D1 lokal bir SQLite dosyasıdır (`apps/api/.wrangler/state`). Web (Vite) `/api` isteklerini lokal API'ye (8787) proxy eder.

## Gereksinimler

- Node.js 22, npm
- Docker **gerekmez**: D1 wrangler'ın lokal modunda (Miniflare) çalışır.
- Cloudflare hesabı/girişi gerekmez.

## Tek komutla kurulum

```bash
npm ci
npm run setup:local   # migration'ları lokal D1'e uygular
```

İki terminalde:

```bash
npm run dev:api       # API: http://localhost:8787
npm run dev           # Web: http://localhost:5173 (/api → 8787)
```

Sağlık kontrolü: `curl localhost:8787/health/db` → `{"status":"ok","db":true}`.

## Veritabanı

| Komut                      | Ne yapar                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------- |
| `npm run db:migrate:local` | `apps/api/migrations` içindeki migration'ları lokal D1'e uygular (`--local`)                |
| `npm run db:reset:local`   | Lokal D1 durumunu siler (`apps/api/.wrangler/state`) ve migration'ları yeniden uygular      |

Seed gerekmez: oyuncu kaydı ve skorlar oyun oynanırken API üzerinden oluşur.

## Dikkat: varsayılan blok

`apps/api/wrangler.jsonc` içindeki env'siz `DB` binding'i canlı `typefight-db` veritabanının kimliğini taşır. `wrangler dev` ve `--local` komutları bu kimliği yalnız lokal dosyanın adı olarak kullanır, buluta bağlanmaz. Lokal akışta `--remote` kullanma: env'siz bir `--remote` komutu canlı veritabanına gider. `remote: true` binding yoktur; bu blok deploy için olduğu gibi bırakıldı.

## Ortam değişkenleri

- API: lokalde zorunlu secret yok. `METRICS_TOKEN` ayarlanmazsa `/api/admin/metrics` 404 döner; denemek için `apps/api/.dev.vars` (git'te değil) içine `METRICS_TOKEN=<herhangi bir değer>` yaz. `ALLOWED_ORIGINS` lokalde gerekmez (web aynı origin'den proxy ile gelir).
- Web: `VITE_API_BASE` boş kalmalı (relative `/api`). `VITE_CF_BEACON_TOKEN`, AdSense ve feedback değişkenleri boş bırakılabilir; boşken dış script yüklenmez.

## Durdurma / sıfırlama

- Durdurmak: her iki terminalde Ctrl+C.
- Sıfırlamak: `npm run db:reset:local`.

## Canlı

Canlıya alırken hangi altyapının kullanılacağına o zaman karar verilecek. Mevcut wrangler `staging` bloğu, env'siz blok ve `deploy-staging.yml` workflow'u bu kurulumdan etkilenmez.
