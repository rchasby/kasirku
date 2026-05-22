# KasirKu — Platform SaaS Multi-UMKM
## Master Application Structure & Developer Specification

> Dokumen ini adalah referensi lengkap untuk Claude Code.
> Baca seluruh dokumen sebelum menulis kode apapun.

---

## 1. RINGKASAN PROYEK

**KasirKu** adalah platform SaaS multi-tenant berbasis web untuk UMKM Indonesia.
Satu platform melayani banyak jenis usaha dengan data terisolasi per tenant.
Jenis usaha bersifat **dinamis** — disimpan di tabel `module_types`, bukan hardcoded.

### Jenis Usaha yang Sudah Ada
| Slug | Label | UI Kasir | UI Owner |
|---|---|---|---|
| `laundry` | Laundry | Antrian Order + Form Layanan | Servis, Order, Laporan |
| `bengkel` | Bengkel Motor | Antrian Order + Form Layanan | Servis, Order, Laporan |
| `salon` | Salon / Barbershop | Antrian Order + Form Layanan | Servis, Order, Laporan |
| `kafe` | Kafe / Warung Makan | Antrian Order + Form Layanan | Servis, Order, Laporan |
| `toko` | Toko / Retail | POS (scan produk, keranjang) | Produk, Stok, Laporan |
| `kost` | Kost / Kontrakan | Terima Pembayaran | Kamar, Penghuni, Tagihan |

### Core Value
- Setiap UMKM (tenant) mendapat: kasir digital + dashboard owner + mini website SEO-ready
- Tiga role per tenant: **Owner**, **Kasir**, **Superadmin** (platform-level)
- Mini website di `/u/{slug}` via Express SSR (tanpa Next.js)
- Sistem diskon di semua transaksi (persen / nominal tetap)
- Export Excel untuk laporan, stok, dan produk

### Stack Teknologi
```
Frontend  : React 18 + Vite + TailwindCSS
Backend   : Node.js 20 + Express.js
Database  : PostgreSQL 15 (multi-tenant, shared schema)
Auth      : JWT Access Token (15m) + Refresh Token httpOnly cookie (30d)
Payment   : Midtrans (subscription billing)
WA Notif  : Fonnte API
Hosting   : VPS + Caddy (reverse proxy)
CI/CD     : GitHub Actions
```

---

## 2. STRUKTUR FOLDER AKTUAL

```
kasirku/
├── apps/
│   └── web/                            # Frontend (React + Vite)
│       └── src/
│           ├── main.jsx                # Entry point, dibungkus ErrorBoundary
│           ├── App.jsx                 # Routes + guard components (TokoOnly, LaundryOnly, KostOnly)
│           │
│           ├── components/
│           │   ├── ErrorBoundary.jsx   # Class component, tangkap runtime error
│           │   ├── layout/
│           │   │   ├── AppShell.jsx    # Sidebar + Topbar + Outlet, PAGE_TITLE map
│           │   │   ├── Sidebar.jsx     # Nav dinamis per module_type + role
│           │   │   └── Topbar.jsx      # Judul halaman + nama user
│           │   └── ui/
│           │       ├── Button.jsx
│           │       ├── Input.jsx
│           │       ├── Select.jsx
│           │       ├── Spinner.jsx
│           │       └── Toast.jsx
│           │
│           ├── features/
│           │   ├── auth/
│           │   │   ├── pages/
│           │   │   │   ├── LoginPage.jsx
│           │   │   │   └── RegisterPage.jsx    # Pilih jenis usaha dari module_types DB
│           │   │   ├── components/
│           │   │   │   ├── LoginForm.jsx
│           │   │   │   └── RegisterForm.jsx
│           │   │   └── hooks/useAuth.js
│           │   │
│           │   ├── owner/
│           │   │   └── pages/
│           │   │       ├── DashboardPage.jsx   # 3 varian: JasaDashboard, TokoDashboard, KostDashboard
│           │   │       ├── OrdersPage.jsx       # Semua order (jasa & toko)
│           │   │       ├── ServicesPage.jsx     # CRUD layanan (jasa only)
│           │   │       ├── ProductsPage.jsx     # CRUD produk + kategori + export (toko only)
│           │   │       ├── StockPage.jsx        # Manajemen stok + riwayat + export (toko only)
│           │   │       ├── CustomersPage.jsx    # CRM pelanggan
│           │   │       ├── ReportsPage.jsx      # Laporan (produk terlaris / layanan terlaris)
│           │   │       ├── StaffPage.jsx        # Kelola karyawan / kasir
│           │   │       ├── WebsitePage.jsx      # Edit mini website + preview URL
│           │   │       ├── BillingPage.jsx      # Subscription + invoice Midtrans
│           │   │       ├── SettingsPage.jsx     # Pengaturan usaha
│           │   │       └── kost/
│           │   │           ├── RoomsPage.jsx        # CRUD kamar + filter status
│           │   │           ├── ResidentsPage.jsx    # CRUD penghuni + checkout
│           │   │           └── InvoicesPage.jsx     # Tagihan bulanan + tandai lunas
│           │   │
│           │   ├── kasir/
│           │   │   ├── pages/
│           │   │   │   ├── KasirHomePage.jsx    # Antrian order aktif (laundry/bengkel/dll)
│           │   │   │   ├── NewOrderPage.jsx     # Form order baru (laundry/bengkel/dll)
│           │   │   │   ├── OrderDetailPage.jsx  # Detail order + update status
│           │   │   │   ├── POSPage.jsx          # Kasir POS toko (scan/cari produk, keranjang, struk)
│           │   │   │   └── KostKasirPage.jsx    # Terima pembayaran sewa kost
│           │   │   └── components/
│           │   │       ├── LaundryOrderForm.jsx # Form order jasa (semua modul non-toko/kost)
│           │   │       ├── OrderCard.jsx        # Card order di antrian
│           │   │       └── StatusStepper.jsx    # Visual update status
│           │   │
│           │   ├── customer/
│           │   │   └── pages/TrackingPage.jsx   # Tracking order publik via token
│           │   │
│           │   ├── admin/
│           │   │   └── pages/
│           │   │       ├── AdminDashboardPage.jsx    # MRR, jumlah tenant, stat platform
│           │   │       ├── AdminTenantsPage.jsx      # List tenant + edit status/tier/module_type
│           │   │       ├── AdminResellersPage.jsx    # Kelola reseller
│           │   │       └── AdminModuleTypesPage.jsx  # CRUD jenis usaha (slug, label, icon, statuses)
│           │   │
│           │   └── reseller/
│           │       └── pages/ResellerDashboardPage.jsx  # Info reseller + daftar klien + komisi
│           │
│           ├── hooks/
│           │   ├── useRole.js
│           │   ├── useTenant.js
│           │   ├── useToast.js
│           │   ├── useDebounce.js
│           │   └── useLocalStorage.js
│           │
│           ├── store/                  # Zustand state management
│           │   ├── authStore.js        # user, tenant, token, init(), logout()
│           │   ├── tenantStore.js
│           │   ├── orderStore.js
│           │   └── notifStore.js
│           │
│           ├── lib/
│           │   ├── api.js              # Axios instance + auto token refresh interceptor
│           │   ├── auth.js             # Token helpers
│           │   ├── format.js           # formatRupiah, formatDate, formatDateTime, formatRelative
│           │   ├── constants.js        # ORDER_STATUS_LABEL, ROLES
│           │   └── validators.js       # Zod schemas
│           │
│           └── router/
│               ├── PrivateRoute.jsx    # Redirect ke /login jika belum auth
│               └── RoleRoute.jsx       # Redirect jika role tidak sesuai
│
├── server/
│   └── src/
│       ├── app.js                      # Express setup, semua middleware, mount routes
│       ├── server.js                   # Entry point, start HTTP server
│       │
│       ├── config/
│       │   ├── database.js             # PostgreSQL pool
│       │   ├── redis.js                # Redis client
│       │   └── env.js                  # Validasi env vars
│       │
│       ├── middleware/
│       │   ├── auth.js                 # Verify JWT, inject req.user
│       │   ├── tenant.js               # Inject req.tenantId dari header X-Tenant-ID
│       │   ├── role.js                 # requireRole(...roles)
│       │   ├── rateLimiter.js          # Express rate limit per IP
│       │   ├── errorHandler.js         # Global error handler
│       │   └── requestLogger.js        # Log semua request
│       │
│       ├── routes/
│       │   ├── index.js                # Mount semua routes ke /v1
│       │   ├── auth.routes.js
│       │   ├── tenant.routes.js
│       │   ├── order.routes.js
│       │   ├── service.routes.js
│       │   ├── customer.routes.js
│       │   ├── product.routes.js       # Produk, kategori, stok, POS checkout
│       │   ├── kost.routes.js          # Rooms, residents, kost_invoices
│       │   ├── report.routes.js        # Summary, laporan, export Excel
│       │   ├── website.routes.js
│       │   ├── payment.routes.js       # Midtrans subscription
│       │   ├── reseller.routes.js
│       │   ├── moduleType.routes.js    # CRUD module types (admin only)
│       │   ├── admin.routes.js
│       │   └── site.routes.js          # Mini website SSR GET /u/:slug (PUBLIC)
│       │
│       ├── controllers/
│       │   ├── auth.controller.js
│       │   ├── tenant.controller.js
│       │   ├── order.controller.js
│       │   ├── service.controller.js
│       │   ├── customer.controller.js
│       │   ├── product.controller.js   # Produk CRUD + POS checkout + stok
│       │   ├── kost.controller.js      # Rooms + residents + invoices
│       │   ├── report.controller.js    # Summary + produk/layanan terlaris + export
│       │   ├── website.controller.js
│       │   ├── payment.controller.js
│       │   ├── reseller.controller.js
│       │   ├── moduleType.controller.js
│       │   └── admin.controller.js
│       │
│       ├── services/
│       │   ├── auth.service.js         # Register, login, refresh token
│       │   ├── order.service.js        # createOrder() dengan logika diskon
│       │   ├── pos.service.js          # checkout() POS toko dengan diskon
│       │   ├── pricing.service.js      # Hitung harga per pricing_type
│       │   ├── notification.service.js # WA via Fonnte API
│       │   └── payment.service.js      # Midtrans integration
│       │
│       ├── models/
│       │   ├── tenant.model.js         # getStats() → daily chart + low_stock_count
│       │   ├── user.model.js
│       │   ├── order.model.js
│       │   ├── service.model.js
│       │   ├── customer.model.js
│       │   ├── product.model.js        # CRUD + deductStock + addStock + getLowStock
│       │   ├── productCategory.model.js
│       │   ├── moduleType.model.js     # findBySlug, create, update, remove
│       │   ├── room.model.js           # CRUD kamar + stats per status
│       │   ├── resident.model.js       # CRUD penghuni
│       │   └── kostInvoice.model.js    # create, markPaid, markOverdue, summaryStats
│       │
│       ├── modules/
│       │   └── index.js                # MODULE_REGISTRY (legacy, dipertahankan untuk referensi)
│       │
│       ├── jobs/
│       │   ├── index.js                # Start semua cron jobs
│       │   ├── trialExpiry.job.js      # Cek trial habis, kirim notif
│       │   └── invoiceGenerate.job.js  # Generate invoice subscription bulanan
│       │
│       └── utils/
│           ├── siteHtml.js             # Generate HTML mini website (SEO, JSON-LD, OG tags)
│           ├── generateToken.js
│           ├── generateSlug.js
│           ├── hashPassword.js
│           ├── formatRupiah.js
│           └── logger.js
│
└── database/
    ├── migrations/
    │   ├── 001_create_tenants.sql
    │   ├── 002_create_users.sql
    │   ├── 003_create_services.sql
    │   ├── 004_create_orders.sql       # orders + order_items + order_status_logs
    │   ├── 005_create_customers.sql
    │   ├── 006_create_invoices.sql     # Billing subscription (Midtrans)
    │   ├── 007_create_resellers.sql
    │   ├── 008_create_notifications_log.sql
    │   ├── 009_create_website_config.sql
    │   ├── 010_add_reseller_user.sql
    │   ├── 011_add_module_types.sql    # Tambah kolom module_type ke tenants
    │   ├── 012_create_module_types.sql # Tabel dinamis + seed laundry/bengkel/salon/kafe
    │   ├── 013_create_products.sql     # products + product_categories + stock_movements
    │   ├── 014_add_discount_to_orders.sql  # discount_type, discount_value, discount_amount, subtotal_amount
    │   └── 015_create_kost.sql         # rooms + residents + kost_invoices
    └── run_migration.js                # Helper: node run_migration.js <file.sql>
```

---

## 3. DATABASE SCHEMA

### Konsep Multi-Tenant
Semua tabel memiliki kolom `tenant_id` (UUID). Setiap query wajib include filter `tenant_id` — tidak boleh ada query tanpa filter ini.

### Tabel Utama

```sql
-- Tenant (satu baris = satu usaha)
CREATE TABLE tenants (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name            VARCHAR(150) NOT NULL,
  slug            VARCHAR(100) UNIQUE NOT NULL,       -- untuk URL /u/{slug}
  module_type     VARCHAR(50) NOT NULL,               -- slug dari tabel module_types
  tier            VARCHAR(20) DEFAULT 'basic',        -- 'basic' | 'pro' | 'business'
  status          VARCHAR(20) DEFAULT 'trial',        -- 'trial' | 'active' | 'suspended' | 'expired'
  trial_ends_at   TIMESTAMP,
  phone           VARCHAR(20),
  address         TEXT,
  city            VARCHAR(100),
  logo_url        TEXT,
  reseller_id     UUID REFERENCES resellers(id),
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- Jenis usaha (dinamis, bisa ditambah via admin panel)
CREATE TABLE module_types (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug             VARCHAR(50) UNIQUE NOT NULL,       -- 'laundry', 'toko', 'kost', dll
  label            VARCHAR(100) NOT NULL,
  icon             VARCHAR(10) DEFAULT '🏪',
  description      TEXT,
  order_statuses   JSONB NOT NULL DEFAULT '[]',       -- ["new","processing","done"]
  pricing_types    JSONB NOT NULL DEFAULT '[]',       -- ["flat","per_kg","per_item"]
  default_services JSONB NOT NULL DEFAULT '[]',
  is_active        BOOLEAN DEFAULT TRUE,
  sort_order       INTEGER DEFAULT 0,
  created_at       TIMESTAMP DEFAULT NOW(),
  updated_at       TIMESTAMP DEFAULT NOW()
);

-- User (owner, kasir, superadmin)
CREATE TABLE users (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID REFERENCES tenants(id) ON DELETE CASCADE,  -- NULL jika superadmin
  name            VARCHAR(150) NOT NULL,
  phone           VARCHAR(20) UNIQUE NOT NULL,        -- dipakai sebagai username
  password_hash   VARCHAR(255) NOT NULL,
  role            VARCHAR(20) NOT NULL,               -- 'superadmin' | 'owner' | 'kasir' | 'reseller'
  is_active       BOOLEAN DEFAULT TRUE,
  created_at      TIMESTAMP DEFAULT NOW()
);

-- Order / Transaksi (laundry, bengkel, salon, toko POS)
CREATE TABLE orders (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID REFERENCES tenants(id) ON DELETE CASCADE,
  order_number    VARCHAR(30) NOT NULL,
  tracking_token  VARCHAR(64) UNIQUE NOT NULL,
  customer_id     UUID REFERENCES customers(id),
  kasir_id        UUID REFERENCES users(id),
  status          VARCHAR(30) DEFAULT 'new',
  subtotal_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  discount_type   VARCHAR(10) CHECK (discount_type IN ('fixed','percent')),
  discount_value  NUMERIC(8,2) NOT NULL DEFAULT 0,
  discount_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount    NUMERIC(12,2) NOT NULL DEFAULT 0,
  payment_method  VARCHAR(30),
  payment_status  VARCHAR(20) DEFAULT 'unpaid',
  notes           TEXT,
  scheduled_at    TIMESTAMP,
  created_at      TIMESTAMP DEFAULT NOW(),
  updated_at      TIMESTAMP DEFAULT NOW()
);

-- Item dalam order
CREATE TABLE order_items (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id        UUID REFERENCES orders(id) ON DELETE CASCADE,
  tenant_id       UUID REFERENCES tenants(id),
  service_id      UUID REFERENCES services(id),
  product_id      UUID REFERENCES products(id),      -- diisi jika transaksi toko
  service_name    VARCHAR(150) NOT NULL,
  pricing_type    VARCHAR(20) NOT NULL,
  unit_price      NUMERIC(12,2) NOT NULL,
  quantity        NUMERIC(8,2) NOT NULL DEFAULT 1,
  subtotal        NUMERIC(12,2) NOT NULL
);

-- Produk (modul toko)
CREATE TABLE products (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  category_id UUID REFERENCES product_categories(id) ON DELETE SET NULL,
  name        VARCHAR(200) NOT NULL,
  sku         VARCHAR(100),
  barcode     VARCHAR(100),
  price       NUMERIC(12,2) NOT NULL DEFAULT 0,
  unit        VARCHAR(30) NOT NULL DEFAULT 'pcs',
  stock_qty   NUMERIC(12,2) NOT NULL DEFAULT 0,
  min_stock   NUMERIC(12,2) NOT NULL DEFAULT 0,      -- alert jika stok <= min_stock
  is_active   BOOLEAN NOT NULL DEFAULT TRUE,
  created_at  TIMESTAMPTZ DEFAULT NOW(),
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Pergerakan stok
CREATE TABLE stock_movements (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  product_id   UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  type         VARCHAR(15) NOT NULL CHECK (type IN ('in','out','adjustment')),
  qty          NUMERIC(12,2) NOT NULL,
  stock_before NUMERIC(12,2) NOT NULL,
  stock_after  NUMERIC(12,2) NOT NULL,
  note         TEXT,
  created_by   UUID REFERENCES users(id),
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Kamar kost
CREATE TABLE rooms (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  number         VARCHAR(20) NOT NULL,
  type           VARCHAR(50) NOT NULL DEFAULT 'Standar',
  floor          SMALLINT,
  price_monthly  NUMERIC(12,2) NOT NULL DEFAULT 0,
  facilities     TEXT,
  status         VARCHAR(20) NOT NULL DEFAULT 'available'
                   CHECK (status IN ('available','occupied','maintenance')),
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tenant_id, number)
);

-- Penghuni kost
CREATE TABLE residents (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  room_id        UUID REFERENCES rooms(id) ON DELETE SET NULL,
  name           VARCHAR(255) NOT NULL,
  phone          VARCHAR(20),
  id_card        VARCHAR(50),
  check_in       DATE NOT NULL,
  check_out      DATE,
  monthly_price  NUMERIC(12,2) NOT NULL,
  due_day        SMALLINT NOT NULL DEFAULT 1,        -- tanggal jatuh tempo tiap bulan (1-28)
  deposit        NUMERIC(12,2) NOT NULL DEFAULT 0,
  is_active      BOOLEAN NOT NULL DEFAULT TRUE,
  notes          TEXT,
  created_at     TIMESTAMPTZ DEFAULT NOW(),
  updated_at     TIMESTAMPTZ DEFAULT NOW()
);

-- Tagihan sewa kost
CREATE TABLE kost_invoices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  resident_id     UUID NOT NULL REFERENCES residents(id) ON DELETE CASCADE,
  room_id         UUID NOT NULL REFERENCES rooms(id),
  invoice_number  VARCHAR(50) NOT NULL,
  period_month    SMALLINT NOT NULL,
  period_year     SMALLINT NOT NULL,
  amount          NUMERIC(12,2) NOT NULL,            -- harga sewa
  extra_charges   NUMERIC(12,2) NOT NULL DEFAULT 0,  -- listrik, air, dll
  extra_notes     TEXT,
  discount        NUMERIC(12,2) NOT NULL DEFAULT 0,
  total_amount    NUMERIC(12,2) NOT NULL,
  status          VARCHAR(20) NOT NULL DEFAULT 'unpaid'
                    CHECK (status IN ('unpaid','paid','overdue')),
  due_date        DATE NOT NULL,
  paid_at         TIMESTAMPTZ,
  paid_by         UUID REFERENCES users(id),
  payment_method  VARCHAR(20),
  notes           TEXT,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(tenant_id, invoice_number)
);

-- Billing subscription tenant ke platform
CREATE TABLE invoices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID REFERENCES tenants(id),
  invoice_number  VARCHAR(50) UNIQUE NOT NULL,
  period_start    DATE NOT NULL,
  period_end      DATE NOT NULL,
  amount          NUMERIC(12,2) NOT NULL,
  status          VARCHAR(20) DEFAULT 'unpaid',      -- 'unpaid' | 'paid' | 'expired'
  midtrans_token  VARCHAR(255),
  paid_at         TIMESTAMP,
  created_at      TIMESTAMP DEFAULT NOW()
);

-- Konfigurasi mini website
CREATE TABLE website_config (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       UUID REFERENCES tenants(id) ON DELETE CASCADE UNIQUE,
  tagline         VARCHAR(200),
  about_text      TEXT,
  operating_hours JSONB,                             -- { mon: "08:00-21:00", ... }
  social_links    JSONB,                             -- { whatsapp, instagram, facebook, tiktok }
  is_published    BOOLEAN DEFAULT TRUE,
  updated_at      TIMESTAMP DEFAULT NOW()
);
```

---

## 4. ROUTING FRONTEND

### Route Guards (App.jsx)
```
RootRedirect  → Redirect sesuai role + module_type saat buka "/"
TokoOnly      → Redirect ke /kasir/home jika bukan toko
LaundryOnly   → Redirect ke /kasir/pos jika toko, ke /kasir/kost jika kost
KostOnly      → Redirect ke /kasir/home jika bukan kost
```

### Semua Route
```
PUBLIC
  /login                          LoginPage
  /register                       RegisterPage
  /track/:token                   TrackingPage (tracking order publik)
  /u/:slug                        Mini website SSR (Express server-side)

OWNER (role: owner)
  /owner/dashboard                DashboardPage (3 varian: jasa/toko/kost)
  /owner/orders                   OrdersPage
  /owner/orders/:id               OrderDetailPage
  /owner/services                 ServicesPage              (jasa)
  /owner/products                 ProductsPage              (toko)
  /owner/stock                    StockPage                 (toko)
  /owner/rooms                    RoomsPage                 (kost)
  /owner/residents                ResidentsPage             (kost)
  /owner/invoices                 InvoicesPage              (kost)
  /owner/customers                CustomersPage
  /owner/reports                  ReportsPage
  /owner/staff                    StaffPage
  /owner/website                  WebsitePage
  /owner/billing                  BillingPage
  /owner/settings                 SettingsPage

KASIR (role: kasir | owner)
  /kasir/home                     KasirHomePage    → LaundryOnly guard
  /kasir/order/new                NewOrderPage     → LaundryOnly guard
  /kasir/order/:id                OrderDetailPage
  /kasir/pos                      POSPage          → TokoOnly guard
  /kasir/kost                     KostKasirPage    → KostOnly guard

SUPERADMIN (role: superadmin)
  /admin/dashboard                AdminDashboardPage
  /admin/tenants                  AdminTenantsPage     (edit status/tier/module_type)
  /admin/resellers                AdminResellersPage
  /admin/module-types             AdminModuleTypesPage (CRUD jenis usaha)

RESELLER (role: reseller)
  /reseller/dashboard             ResellerDashboardPage
```

### Sidebar Nav per Module Type
```
Jasa (laundry/bengkel/salon/kafe) Owner : Dashboard, Semua Order, Layanan, Pelanggan, Laporan, Karyawan, Website, Billing, Pengaturan
Toko Owner                              : Dashboard, Produk, Stok, Riwayat, Pelanggan, Laporan, Karyawan, Billing, Pengaturan
Kost Owner                              : Dashboard, Kamar, Penghuni, Tagihan, Karyawan, Billing, Pengaturan

Jasa Kasir                              : Antrian, Order Baru
Toko Kasir                              : Kasir POS
Kost Kasir                              : Terima Bayar
```

---

## 5. API ENDPOINTS

### Base
```
Base URL : /api/v1
Auth     : Bearer {accessToken} di header Authorization
Tenant   : Header X-Tenant-ID
Format   : JSON { success, data } atau { success: false, error: { message } }
```

### Auth — `/auth`
```
POST /auth/register          Registrasi tenant baru + user owner (validasi module_type ke DB)
POST /auth/login             Login → { accessToken, user, tenant }
POST /auth/refresh           Refresh access token via cookie
POST /auth/logout            Revoke refresh token
```

### Tenant — `/tenant`
```
GET  /tenant/me              Info tenant + user aktif
PUT  /tenant/me              Update profil usaha
GET  /tenant/stats           KPI: orders_today, revenue_today, revenue_month, daily chart, low_stock_count
POST /tenant/invite-staff    Buat akun kasir baru
```

### Orders — `/orders`
```
GET    /orders               List order (filter: status, limit)
POST   /orders               Buat order baru (support diskon: discount_type, discount_value)
GET    /orders/:id           Detail order
PATCH  /orders/:id/status    Update status
GET    /orders/track/:token  Tracking publik (tanpa auth)
```

### Services — `/services`
```
GET    /services             List layanan aktif (semua modul jasa)
POST   /services             Tambah layanan
PUT    /services/:id         Edit layanan
DELETE /services/:id         Hapus layanan
```

### Products — `/products` (modul toko)
```
GET    /products             List produk (filter: search, category_id, active)
POST   /products             Tambah produk
PUT    /products/:id         Edit produk
DELETE /products/:id         Hapus produk
GET    /products/low-stock   Produk dengan stok ≤ min_stock
GET    /products/categories  List kategori
POST   /products/categories  Tambah kategori
PUT    /products/categories/:id
DELETE /products/categories/:id
POST   /products/:id/stock/add      Tambah stok masuk
POST   /products/:id/stock/adjust   Penyesuaian stok aktual
GET    /products/stock/movements    Riwayat pergerakan stok (filter: type, limit)
POST   /products/checkout           POS checkout (items, discount_type, discount_value)
```

### Kost — `/kost` (modul kost)
```
GET    /kost/stats                          KPI: rooms stats + invoices stats

GET    /kost/rooms                          List kamar (filter: status)
POST   /kost/rooms                          Tambah kamar
PUT    /kost/rooms/:id                      Edit kamar
DELETE /kost/rooms/:id                      Hapus kamar

GET    /kost/residents                      List penghuni (filter: active)
POST   /kost/residents                      Tambah penghuni (auto set room → occupied)
PUT    /kost/residents/:id                  Edit penghuni
POST   /kost/residents/:id/checkout         Checkout penghuni (auto set room → available)
GET    /kost/residents/:residentId/invoices/unpaid  Tagihan belum lunas milik penghuni

GET    /kost/invoices                       List tagihan (filter: status, month, year)
POST   /kost/invoices                       Generate tagihan bulan tertentu
POST   /kost/invoices/:id/pay               Tandai lunas (auto mark overdue sebelum list)
```

### Reports — `/reports`
```
GET    /reports/summary           Revenue summary
GET    /reports/services          Layanan terlaris (jasa)
GET    /reports/products          Produk terlaris (toko)
GET    /reports/daily             Data harian
GET    /reports/export            Export Excel laporan (jasa/toko adaptive)
GET    /reports/export/products   Export Excel daftar produk + stok
GET    /reports/export/stock      Export Excel riwayat stok (filter: type)
```

### Website — `/website`
```
GET    /website/config            Ambil config website tenant
PUT    /website/config            Update config (tagline, jam, sosial, published)
```

### Payment — `/payment`
```
GET    /payment/invoices          List invoice subscription
GET    /payment/invoices/:id      Detail invoice
POST   /payment/create-payment    Buat Midtrans payment link
POST   /payment/webhook           Callback Midtrans (public, no auth)
```

### Admin — `/admin`
```
GET    /admin/stats               Stat platform (MRR, jumlah tenant, dll)
GET    /admin/tenants             List semua tenant
GET    /admin/tenants/:id         Detail tenant
POST   /admin/tenants             Buat tenant baru
PATCH  /admin/tenants/:id         Update status / tier / module_type tenant
GET    /admin/resellers           List reseller
POST   /admin/resellers           Buat akun reseller baru
```

### Module Types — `/module-types`
```
GET    /module-types              List jenis usaha aktif (untuk dropdown register)
GET    /module-types/admin        List semua (admin, termasuk nonaktif)
POST   /module-types/admin        Buat jenis usaha baru
PUT    /module-types/admin/:id    Edit jenis usaha
DELETE /module-types/admin/:id    Hapus (gagal jika masih dipakai tenant)
```

### Reseller — `/reseller`
```
GET    /reseller/me               Info reseller + stat
GET    /reseller/clients          Daftar tenant yang dibawa reseller ini
GET    /reseller/commissions      Riwayat komisi
```

### Mini Website — `/u` (Express SSR, PUBLIC)
```
GET    /u/:slug                   Return HTML lengkap dengan SEO meta tags,
                                  JSON-LD LocalBusiness schema, Open Graph,
                                  daftar layanan/produk, floating WA button.
                                  Cache-Control: public, max-age=300
```

---

## 6. LOGIKA DISKON

Berlaku di semua transaksi (order jasa & POS toko):

```
discount_type  : 'percent' | 'fixed'
discount_value : angka input (misal 10 untuk 10%, atau 5000 untuk Rp 5.000)

Kalkulasi:
  if percent : discount_amount = round(subtotal * min(value, 100) / 100)
  if fixed   : discount_amount = min(value, subtotal)
  total_amount = subtotal_amount - discount_amount
```

Kolom di tabel `orders`: `subtotal_amount`, `discount_type`, `discount_value`, `discount_amount`, `total_amount`

---

## 7. MINI WEBSITE (Express SSR)

Tidak menggunakan Next.js. Mini website di-serve langsung oleh Express:

```
URL    : /u/:slug   (di-proxy dari Caddy/Vite dev)
Output : HTML penuh dengan embedded CSS, tidak butuh JavaScript
SEO    : <title>, <meta description>, Open Graph, JSON-LD LocalBusiness schema
Konten : Hero section, jam operasional, daftar layanan atau produk (sesuai module_type),
         link sosial (WA/IG/FB/TikTok dengan SVG icon), floating WA button
Cache  : Cache-Control: public, max-age=300
File   : server/src/utils/siteHtml.js (generator HTML)
         server/src/routes/site.routes.js (handler route)
```

---

## 8. PRINT / CETAK

### Struk POS Toko (`POSPage.jsx`)
- Setelah checkout berhasil, muncul modal `Receipt`
- Ada tombol "🖨️ Cetak Struk" → `window.print()`
- CSS `@media print` menyembunyikan semua elemen kecuali `#struk-print`
- Format monospace 72mm

### Kwitansi Kost (`KostKasirPage.jsx`)
- Setelah pembayaran dikonfirmasi, muncul modal `Kwitansi`
- Tombol "🖨️ Cetak Kwitansi" → `window.print()`
- Elemen `#kwitansi-print` muncul hanya saat print

---

## 9. EXPORT EXCEL

Menggunakan **ExcelJS** di backend. Download via blob di frontend:

```javascript
// Frontend pattern (blob download)
const res = await api.get('/reports/export/products', { responseType: 'blob' });
const url = URL.createObjectURL(res.data);
const a   = document.createElement('a');
a.href = url; a.download = 'filename.xlsx'; a.click();
URL.revokeObjectURL(url);
```

| Endpoint | Konten |
|---|---|
| `GET /reports/export` | Laporan per layanan/produk (adaptive per module_type) |
| `GET /reports/export/products` | Daftar produk + stok + kategori (baris stok rendah = merah) |
| `GET /reports/export/stock?type=in\|out\|adjustment` | Riwayat pergerakan stok |

---

## 10. ENVIRONMENT VARIABLES

### Server (`server/.env`)
```bash
NODE_ENV=development
PORT=4000
DATABASE_URL=postgresql://user:pass@localhost:5432/kasirku
REDIS_URL=redis://localhost:6379
JWT_ACCESS_SECRET=secret
JWT_REFRESH_SECRET=secret
JWT_ACCESS_EXPIRES=15m
JWT_REFRESH_EXPIRES=30d
FONNTE_API_KEY=key
MIDTRANS_SERVER_KEY=key
MIDTRANS_CLIENT_KEY=key
MIDTRANS_IS_PRODUCTION=false
```

### Web App (`apps/web/.env`)
```bash
VITE_API_URL=http://localhost:4000/api/v1
VITE_APP_URL=http://localhost:5173
VITE_MIDTRANS_CLIENT_KEY=key
```

---

## 11. KONVENSI KODE

### Naming
```
Files (JS/JSX)  : PascalCase untuk komponen, camelCase untuk util/service/model
DB tables       : snake_case
Constants       : SCREAMING_SNAKE
```

### Response Format API
```json
{ "success": true,  "data": { ... } }
{ "success": false, "error": { "message": "..." } }
```

### Aturan Wajib
1. **Setiap query DB wajib filter `tenant_id`** — tidak boleh ada query tanpa ini
2. **Jangan hardcode module_type** — selalu baca dari `tenant.module_type` di authStore
3. **Guard route** — halaman toko/kost/jasa harus dibungkus guard yang sesuai (TokoOnly, KostOnly, LaundryOnly)
4. **Validasi input** — semua endpoint pakai Joi di controller sebelum masuk service/model
5. **Error response** — selalu `{ success: false, error: { message } }`, jangan expose stack trace

---

## 12. ROLE & PERMISSION

```
Aksi                         | superadmin | owner | kasir
─────────────────────────────|────────────|───────|───────
Kelola semua tenant          | ✅         | ❌    | ❌
Kelola module types          | ✅         | ❌    | ❌
Dashboard & KPI              | ❌         | ✅    | ❌
Laporan & export             | ❌         | ✅    | ❌
Kelola layanan/produk        | ❌         | ✅    | ❌
Kelola stok                  | ❌         | ✅    | ❌
Kelola kamar & penghuni      | ❌         | ✅    | ❌
Generate tagihan kost        | ❌         | ✅    | ❌
Buat order / POS checkout    | ❌         | ✅    | ✅
Update status order          | ❌         | ✅    | ✅
Terima bayar kost            | ❌         | ✅    | ✅
Cetak struk / kwitansi       | ❌         | ✅    | ✅
Edit website                 | ❌         | ✅    | ❌
Kelola karyawan              | ❌         | ✅    | ❌
Billing subscription         | ❌         | ✅    | ❌
```

---

## 13. STATUS BUILD

Semua sprint selesai. Fitur yang sudah berjalan:

- ✅ Auth (register, login, refresh, logout)
- ✅ Multi-tenant dengan isolasi data
- ✅ Modul jasa: order flow, antrian kasir, notif WA
- ✅ Modul toko: POS + keranjang + struk + stok + export
- ✅ Modul kost: kamar + penghuni + tagihan bulanan + kwitansi
- ✅ Sistem diskon (persen / nominal) di semua transaksi
- ✅ Dashboard adaptif per module_type (3 varian)
- ✅ Laporan + export Excel
- ✅ Mini website SSR per tenant (SEO, JSON-LD, OG)
- ✅ Billing subscription via Midtrans
- ✅ Panel reseller (komisi, daftar klien)
- ✅ Superadmin (kelola tenant, module_type, reseller)
- ✅ Module types dinamis (bisa tambah jenis usaha baru dari admin)
- ✅ Error Boundary global
- ✅ Route guard per module_type

---

*Dokumen ini adalah sumber kebenaran tunggal untuk proyek KasirKu.*
*Update setiap kali ada keputusan arsitektur atau fitur baru.*

**Versi:** 2.0.0 | **Update:** Mei 2025 | **Status:** Production-Ready
