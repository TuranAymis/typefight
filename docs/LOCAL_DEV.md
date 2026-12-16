# Lokal geliştirme

TypeFight lokalde hiçbir bulut kaynağına bağlanmadan çalışır. Veritabanı Docker'daki PostgreSQL 16'dır. API (Hono) Node sürecinde koşar, web (Vite) `/api` isteklerini lokal API'ye (8787) proxy eder.

Yayındaki ortam farklıdır: staging ve production hâlâ Cloudflare Worker + D1 kullanır ve bu kurulumdan etkilenmez.

## Gereksinimler

- Node.js 22, npm
- Docker (Docker Desktop ya da Docker Engine + Compose)
- Cloudflare hesabı/girişi gerekmez.

## Tek komutla kurulum

```bash
npm ci
npm run setup:local   # PostgreSQL'i başlatır, hazır olmasını bekler, migration'ları uygular
```

İki terminalde:

```bash
npm run dev:api       # API: http://localhost:8787
npm run dev           # Web: http://localhost:5173 (/api → 8787)
```

Sağlık kontrolü: `curl localhost:8787/health/db` → `{"status":"ok","db":true}`.

## Veritabanı

PostgreSQL yalnız bu makineden erişilir: `127.0.0.1:54340`, kullanıcı ve parola `typefight`.

| Komut                         | Ne yapar                                                                                     |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| `docker compose up -d --wait` | Veritabanını başlatır ve sağlıklı olmasını bekler                                            |
| `npm run db:migrate:local`    | `apps/api/migrations-postgres` içindeki uygulanmamış migration'ları uygular                  |
| `npm run db:reset:local`      | Lokal veritabanındaki tabloları ve **bütün veriyi siler**, migration'ları yeniden uygular    |
| `docker compose down`         | Veritabanını durdurur; veri `db-data` volume'unda kalır                                      |

Aynı sunucuda üç veritabanı vardır: `typefight` (geliştirme), `typefight_test` (birim testleri) ve `typefight_e2e` (E2E). Test veritabanları gerektiğinde kendiliğinden oluşur.

Seed gerekmez: oyuncu kaydı ve skorlar oyun oynanırken API üzerinden oluşur.

### Şema değişikliği

Yayındaki ortam D1'de kaldığı sürece her değişiklik iki dizine de yazılır: `apps/api/migrations` (D1) ve `apps/api/migrations-postgres` (PostgreSQL). `main`'e push, `apps/api/migrations` içindekileri staging D1'e uygular.

## Testler

Birim ve E2E testleri için veritabanı container'ı çalışıyor olmalıdır.

| Komut                               | Ne yapar                                                                    |
| ----------------------------------- | --------------------------------------------------------------------------- |
| `npm test`                          | Bütün birim testleri; API testleri PostgreSQL'de                            |
| `npm run test:d1 -w @typefight/api` | API testlerini D1 yerine geçen SQLite üzerinde koşar (yayındaki yolu korur) |
| `npm run test:e2e`                  | E2E; API'yi boş `typefight_e2e` veritabanıyla kendisi başlatır              |

E2E'den önce `npm run dev:api` ve `npm run dev` süreçlerini kapat. Playwright kendi sunucularını başlatır; kullandığı portlardan biri (8787, 5173, 5180, 4173) doluysa geliştirme veritabanına yazmamak için hata verip durur.

## Worker'ı lokalde çalıştırmak

Yayındaki Worker'ı D1 simülatörüyle denemek için `apps/api` içinde `npm run db:migrate:worker` ve `npm run dev:worker` çalıştırılır. İkisi de yalnız lokal dosyaya yazar.

`apps/api/wrangler.jsonc` içindeki env'siz `DB` binding'i canlı `typefight-db` veritabanının kimliğini taşır. `wrangler dev` ve `--local` bu kimliği yalnız lokal dosyanın adı olarak kullanır. `--remote` kullanma: env'siz bir `--remote` komutu canlı veritabanına gider.

## Ortam değişkenleri

Hepsi isteğe bağlıdır; varsayılanlar lokal adreslerdir. Değiştirmek için `.env.example` dosyasını `.env` olarak kopyala (git'te değil).

- `DATABASE_URL`: yalnız bu makinedeki adresler kabul edilir, başka bir adres hata verir.
- `API_PORT`: API portu. Web proxy'si 8787'yi bekler.
- `METRICS_TOKEN`: boşsa `/api/admin/metrics` 404 döner.
- Web: `VITE_API_BASE` boş kalmalı (relative `/api`). `VITE_CF_BEACON_TOKEN`, AdSense ve feedback değişkenleri boş bırakılabilir; boşken dış script yüklenmez.

## Durdurma

API ve web için Ctrl+C, veritabanı için `docker compose down`.

## Canlı

Hedef, Turan'ın kendi sunucusunda Docker'dır; sunucu henüz alınmadı. Canlıya geçiş ayrı bir kararla yapılır. O zamana kadar Cloudflare ortamı ve `deploy-staging.yml` olduğu gibi kalır.
