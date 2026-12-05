# Avenzo

A production-style e-commerce platform: a premium customer **storefront**, a separate **CRM admin panel**, and one **REST API** over PostgreSQL.

| App        | Folder            | Local URL                    |
| ---------- | ----------------- | ---------------------------- |
| Storefront | `apps/storefront` | http://localhost:5173        |
| Admin CRM  | `apps/admin`      | http://localhost:5174        |
| API        | `apps/api`        | http://localhost:4000/api/v1 |

**Stack:** React 19, Vite, TypeScript, Tailwind CSS v4, Redux Toolkit + RTK Query, React Router, Motion, Lucide, Recharts · Node.js, Express 5, PostgreSQL, Prisma, Zod, JWT · Razorpay, Cloudinary, email (later phases).

## Project status

| Phase | Module                                                     | Status  |
| ----- | ---------------------------------------------------------- | ------- |
| 0     | Foundation: monorepo, database, API skeleton, UI shells    | ✅ Done |
| 1     | Accounts: customer and admin login, roles                  | ✅ Done |
| 2     | Catalog: categories, products, variants, photos (admin)    | ✅ Done |
| 3     | Browse: category pages, search, product pages (storefront) | Next    |
| 4–9   | Cart, checkout, orders, inventory, customers, insights     | Planned |

## Folder structure

```
avenzo/
├─ apps/
│  ├─ storefront/      Customer website (React)
│  ├─ admin/           CRM admin panel (React)
│  └─ api/             REST API (Express + Prisma)
│     └─ prisma/       schema.prisma (34 tables), migrations, seed.ts
├─ packages/
│  ├─ shared/          Zod schemas, order statuses, permissions, money helpers
│  └─ theme/           Brand colours and fonts shared by both apps
└─ docker-compose.yml  Optional: PostgreSQL in Docker
```

## Run it on Windows

### 1. Install these once

- **Node.js 22 LTS**: https://nodejs.org (choose the LTS installer, keep the defaults)
- **Git**: https://git-scm.com/download/win
- **PostgreSQL 17**: https://www.postgresql.org/download/windows/ (keep the defaults, remember the password you set for the `postgres` user)
  - Prefer containers? Docker Desktop works too; see "Database with Docker" below.
- **VS Code** (recommended): https://code.visualstudio.com

Check in a new PowerShell window:

```powershell
node -v    # should print v22.x
git --version
```

### 2. Install the project

Open the `avenzo` folder in VS Code, then open a terminal (**Terminal → New Terminal**) and run:

```powershell
npm install
```

### 3. Check your environment file

`npm install` creates `apps/api/.env` for you (copied from `apps/api/.env.example`, with new random JWT secrets). If it is missing, run `npm run setup`.

Open `apps/api/.env` and change `SEED_OWNER_PASSWORD`; this becomes the admin owner's password. If your database user or password differs from step 4, update `DATABASE_URL` too.

> `.env` holds secrets. It is listed in `.gitignore`, so it is never pushed to GitHub. Never paste its values into chat, issues or screenshots. The storefront and admin need no `.env` in development.

### 4. Create the database (one time)

Open **SQL Shell (psql)** from the Start menu. Press Enter to accept each default (server, database, port, username) and type the `postgres` password you chose when installing PostgreSQL. Then paste:

```sql
CREATE ROLE avenzo LOGIN PASSWORD 'avenzo' CREATEDB;
CREATE DATABASE avenzo OWNER avenzo;
\q
```

That's it: the default `DATABASE_URL` in `apps/api/.env` already points to this database (`postgresql://avenzo:avenzo@localhost:5432/avenzo`). `CREATEDB` lets Prisma create a temporary check database while it makes migrations.

Prefer a GUI? In **pgAdmin**, right-click **Login/Group Roles → Create** (name `avenzo`, password `avenzo`, privileges: _Can login_ and _Create databases_), then right-click **Databases → Create** (name `avenzo`, owner `avenzo`).

<details>
<summary>Database with Docker instead</summary>

If you have Docker Desktop, skip the steps above and run `npm run db:up`. It starts PostgreSQL 16 with the same user, password and database name.

</details>

### 5. Create the tables and demo data

```powershell
npm run db:migrate
npm run db:seed
```

This creates all 34 tables and adds the four launch departments (**Dresses, Footwear, Electronics, Jewellery**) with 15 subcategories, about 60 demo products with sizes or configurations, colours, prices, stock and illustrated photos, 5 admin roles, the owner admin account, store settings and a `WELCOME10` coupon.

> **Updating from an earlier phase?** Run both commands again. `db:migrate` applies the new catalog migration and `db:seed` swaps the old demo categories for the new ones. Both are safe to repeat.

### 6. Start everything

```powershell
npm run dev
```

Open http://localhost:5173 (shop) and http://localhost:5174 (admin). The small status light says **"API and database connected"** when everything is working. Press `Ctrl + C` in the terminal to stop.

### 7. Try it out

- **Shop:** open http://localhost:5173/register and create an account. Then visit **Account** to edit your profile, save addresses and change your password.
- **Admin:** open http://localhost:5174 and sign in with `SEED_OWNER_EMAIL` and `SEED_OWNER_PASSWORD` from `apps/api/.env`. Go to **Team & roles** to add teammates; each role only sees the menu items it is allowed to use.
- **Emails in development:** nothing is really sent yet. "Forgot password" emails are printed in the API terminal. Look for `EMAIL (development transport)` and copy the reset link.
- **Catalog (Phase 2):** in the admin open **Products**. Filter by status, category or stock, select rows for bulk publish or archive, and click a product to edit it. **Add product** has a photo uploader (drag and drop, reorder, cover photo), a quick variant builder that creates every size × colour combination with SKUs, live discount and margin, and a Google preview. **Categories** lets you add departments, pick a product template (clothing, footwear, electronics, jewellery) and drag to reorder.
- **Product photos:** uploads are saved in `apps/api/uploads` on your PC. To store them in Cloudinary instead, fill the `CLOUDINARY_*` lines in `apps/api/.env` and restart. Never share those values.
- **Security built in:** sessions refresh silently, a stolen refresh token is detected and blocked, and an admin account locks for 15 minutes after 10 wrong passwords.

## Useful commands

| Command              | What it does                                                            |
| -------------------- | ----------------------------------------------------------------------- |
| `npm run dev`        | Starts the API, storefront and admin together                           |
| `npm run db:up`      | Starts PostgreSQL in Docker (only if you use Docker)                    |
| `npm run db:migrate` | Applies database migrations (and creates new ones after schema changes) |
| `npm run db:seed`    | Adds demo data (safe to run again)                                      |
| `npm run db:studio`  | Opens Prisma Studio to browse the database                              |
| `npm run lint`       | Checks code style and common mistakes                                   |
| `npm run typecheck`  | Checks TypeScript types in every app                                    |
| `npm test`           | Runs the unit and API tests (uses a separate `avenzo_test` database)    |
| `npm run build`      | Builds everything for production                                        |

## Troubleshooting

- **`P1000: Authentication failed`**: the `avenzo` user or password does not match `DATABASE_URL`. Re-run step 4, or fix the URL in `apps/api/.env`.
- **`P1001: Can't reach database server`**: PostgreSQL is not running. Open **Services** (Win + R, type `services.msc`), find **postgresql-x64-17**, and click **Start**.
- **`permission denied to create database`** during `db:migrate`: run `ALTER ROLE avenzo CREATEDB;` in SQL Shell as `postgres`.
- **`Connection url is empty`** or **"Invalid environment variables"**: `apps/api/.env` is missing or incomplete. Run `npm run setup`, then check the values. An "Invalid environment variables" message lists exactly which value to fix.
- **`npm test` fails with `permission denied to create database`**: the tests create their own `avenzo_test` database. Run `ALTER ROLE avenzo CREATEDB;` in SQL Shell as `postgres`.
- **Admin says "Too many attempts" or the account is locked**: wait 15 minutes, or run `npm run db:seed` to reset the owner account.
- **Storefront says "API not reachable"**: the API terminal shows the error. Usually the database is not running.
- **PowerShell blocks `npm` scripts**: run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned` once.

## Engineering standards

- Money is stored as integer paise (₹499.00 = `49900`), never floats.
- Every request body, query and param is validated with Zod; the same schemas power frontend forms.
- Errors always return `{ error: { code, message, details?, requestId } }`.
- Secrets live only in `.env`; the API refuses to start if one is missing or weak.
- Security headers (Helmet), strict CORS, rate limiting and request ids are on from day one.
- CI runs lint, type checks, tests and builds on every push (`.github/workflows/ci.yml`).
