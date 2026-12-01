# Pop OS — Project Context for Claude Code

This is the operating system for **Pop Group**, a creative/3D production studio.
It replaces ad-hoc, reactive working with a structured system: prioritised
projects, weekly capacity allocation, a standard production workflow, and a
people/skills record. See the DX Action Plan for the full vision; this file
is the technical contract.

The owner is returning to coding after a long break and is most comfortable
in the Microsoft/Windows world. Favour clarity over cleverness. Explain
non-obvious choices in plain language. Keep comments in code that teach,
not just describe.

---

## Stack

- **Language:** TypeScript
- **Framework:** NestJS (v10)
- **ORM:** Prisma (v5)
- **Database:** PostgreSQL 16, run via Docker (docker-compose.yml)
- **UI Framework:** Tailwind CSS (CDN)
- **Frontend:** vanilla JS, no framework, served by NestJS via `ServeStaticModule`.
  **Not an SPA** — every tab is its own standalone HTML page (`public/<name>.html`,
  e.g. `projects.html`, `capacity.html`, `jobs.html`). `index.html` is just the
  Dashboard page (`renderHeader('dashboard')`) — not a shell the others live
  inside. `public/js/theme.js` loads in every page's `<head>` right after the
  Tailwind CDN: the colour tokens (`bg`/`panel`/`panel2`/`line`/`ink`/`muted`/
  `accent`/`warm` — TailAdmin-style day + night palettes; bump `THEME_VERSION`
  when defaults change so saved colours reset), the self-hosted Outfit font
  (`public/fonts/`, OFL), softer shadows, `rounded-xl` = 16px, and the shared
  component classes (`.form-input`, `.form-label`, `.btn-del`, `.btn-edit`,
  `.badge`). Change the look there, never per page.
  `public/js/shared.js` is the one file every page loads: `$`/`esc`/
  `fmtMoney`/`matchesFilter`/`toast` (corner pop-up message), fold-away forms
  on phones (mark a side-form panel `data-fold-mobile`; below `lg` it shows
  only its first `<h2>` as a "+ …" bar; call `foldAfterSave(panel, text)`
  after a successful add), `renderHeader(activeTab)` (builds the top bar + side menu —
  reads `TAB_ACCESS` to show/hide items and acts as a **page guard**, redirecting
  a role that isn't allowed on that tab to My Work), the company-filter state,
  theme, and the global `fetch` override that injects the JWT. Each page's own
  logic lives in `public/js/<name>.js`:
  `mywork.js`, `journey.js` (My Journey), `dashboard.js`, `jobs.js` (Jobs list), `job.js` (one job),
  `sales.js` (+ `sales-list.js`, the List sub-tab, and `sales-chart.js`, the
  Leads-over-time chart), `clients.js`, `sales-performance.js`,
  `projects.js`, `production.js`, `capacity.js`, `financial.js`, `people.js`
  (+ `person-profile.js`), `committees.js`, `orgchart.js`, `staffing.js`, `audit.js` (Admin →
  Audit Log), `admin-notifications.js` (Admin → Notifications).
  Adding a new tab = new `public/<name>.html` page + `public/js/<name>.js` +
  a `TAB_ACCESS` entry in `shared.js` + a row in `NAV` (side menu). Keep it framework-free.
- **Auth:** JWT (`@nestjs/jwt`). Global `JwtAuthGuard` via `APP_GUARD`. Routes
  marked `@Public()` skip the guard. Token stored in `localStorage` as
  `pop-os-token`. `window.fetch` is overridden in `shared.js` to inject the
  Bearer token on every request — no changes needed in individual tab JS files.
- **OS:** Windows (primary) and macOS (secondary). Windows path: `C:\Users\yys\dev\pop-os`.

This is a self-hosted project. No paid SaaS, no cloud services. Everything
must run locally and be free/open-source.

---

## Commands

These work identically on Windows (PowerShell) and macOS (Terminal).

- Start database:        `docker compose up -d`
- Stop database (keep):  `docker compose down`
- Reset database (wipe): `docker compose down -v` then `docker compose up -d`
- Install deps:          `npm install`
- Run a migration:       `npx prisma migrate dev --name <name>`
- Start dev server:      `npm run start:dev`  (auto-restarts on save)
- Inspect data (GUI):    `npx prisma studio`
- App + UI runs at:      http://localhost:3000
- Login page:            http://localhost:3000/login.html

### First-time setup on a new machine
1. Install Node.js (v18+) and Docker Desktop
2. `git clone https://github.com/PopxicalLab/pop-os.git`
3. Copy env file: `cp .env.example .env` (Mac) or `copy .env.example .env` (Windows)
4. Fill in `.env` — at minimum `DATABASE_URL`, `JWT_SECRET`, Autocount vars, and `APP_URL` (used in welcome emails)
   Optional: `MATTERMOST_URL`, `MATTERMOST_BOT_TOKEN`, `MATTERMOST_TEAM` (see "Mattermost notifications" below; bot setup steps are in `README.md`)
5. `docker compose up -d`
6. `npm install`
7. `npx prisma migrate deploy`  ← use `deploy` (not `dev`) on a fresh clone
8. `node prisma/seed.js`        ← seed demo project/people data
9. `node prisma/seed-users.js`  ← seed default login accounts
10. `npm run start:dev`

### Claude Code skills (optional but recommended)
The `.agents/` folder and `skills-lock.json` are git-ignored — they don't clone with the repo.
To restore the caveman token-saving skill on a new machine:
```
/install JuliusBrussee/caveman
```
Then use `/caveman` to activate compressed responses, `stop caveman` to return to normal.

### Default login accounts (change passwords after first login)
| Email | Password | Role |
|---|---|---|
| admin@pop.studio | popOS@admin1 | ADMIN — full access |
| producer@pop.studio | popOS@1234 | PRODUCER |
| sales@pop.studio | popOS@1234 | SALES |
| finance@pop.studio | popOS@1234 | FINANCE |

---

## CRITICAL workflow rule (Windows file lock)

**Windows only.** When changing `prisma/schema.prisma`, ALWAYS do it in this order:
1. **Stop** the dev server (Ctrl+C) — releases the Prisma engine file lock.
2. Run `npx prisma migrate dev --name <name>`.
3. **Restart** `npm run start:dev`.

Running a migration while the dev server is live causes a Windows
`EPERM ... rename query_engine-windows.dll.node` error. Stopping the server
first avoids it. Do not skip this on Windows.

**macOS / Linux server:** This file lock does not exist. Migrations can be run
while the dev server is running — no need to stop it first.

---

## Module pattern (follow this for every new feature)

Each domain lives in its own folder under `src/` and is built from the same
five pieces, plus a Prisma model and a line in the root module. When adding a
module (e.g. Projects), create:

    src/<name>/
        <name>.dto.ts          # incoming-data shapes + class-validator rules
        <name>.service.ts      # logic; talks to the DB via PrismaService
        <name>.controller.ts   # HTTP endpoints (URLs)
        <name>.module.ts       # bundles controller + service + PrismaService

Then:
- add the model(s) to `prisma/schema.prisma`
- import the new module in `src/app.module.ts`
- run a migration (see workflow rule above)
- add `public/<name>.html` (copy an existing standalone page's shell — header
  via `renderHeader('<name>')`, the Tailwind CDN + `<script src="/js/theme.js">`,
  `<script src="/js/shared.js">` then
  `<script src="/js/<name>.js">`) and `public/js/<name>.js` for the tab's UI logic
- add `<name>` to the `TAB_ACCESS` map in `shared.js` (which roles can see it —
  `renderHeader()` uses this both to hide the nav link and as a page guard)
- add the page to the side menu: a `[tab, label, icon]` row in `NAV` in
  `shared.js` (plus `TAB_PAGE`; add an icon to `NAV_ICONS` if none fits)

Conventions already in use (keep them consistent):
- IDs are `String @id @default(cuid())`.
- Every model has `createdAt` / `updatedAt`.
- Services throw `NotFoundException` / `ConflictException` for clean errors.
- DTOs validate everything; `main.ts` runs a global ValidationPipe with
  `whitelist: true, transform: true`.
- API routes are prefixed `/api`.
- All routes are JWT-guarded by default. Mark public routes with `@Public()`.

---

## Auth & roles

Seven roles, enforced on both backend (controller guards) and frontend (tab
visibility via `TAB_ACCESS` map in `index.html`):

| Role | Access |
|---|---|
| ADMIN | Everything — users, all tabs, Autocount push, salary data |
| PRODUCER | My Work, Dashboard, Jobs, Sales pipeline, Projects, Capacity, Production, People, Staffing |
| PM | Same as PRODUCER minus the Sales pipeline (reaches deals via Jobs) |
| TEAM_LEAD | My Work, Dashboard, Projects (read), Production, Capacity, People (read) |
| FINANCE | My Work, Jobs, Financial tab, Projects (read), salary data |
| SALES | My Work, Jobs, Sales pipeline, Clients only |
| STAFF | My Work, Dashboard, Projects (read), Production, Capacity, People (read) |

**Money split (Sept 2026) — Job = everything, Project = production only.**
- **Job roles** (ADMIN, PRODUCER, PM, FINANCE, SALES) see money: value,
  margin, costs, invoices, PPM. **Project-only roles** (TEAM_LEAD, STAFF) see
  production only and must never receive money — not even in API responses.
- One source of truth: `src/common/roles.ts` — `JOB_ROLES`, `FINANCE_ROLES`
  (ADMIN, FINANCE, PM), `ADMIN_ONLY`; `onlyRoles(...)` locks a whole
  controller (`@UseGuards(onlyRoles(JOB_ROLES))`), `requireRole(req, ...)`
  locks one route, `canSeeMoney(role)` for "include money or not",
  `stripJobColumns()` drops the stale money / PPM columns from Project rows.
  Mirrored in the UI by `TAB_ACCESS` (`shared.js`) — keep them in sync.
  `renderHeader(tab)` is also a **page guard**: a role not in `TAB_ACCESS[tab]`
  is sent to My Work (stops links / typed URLs). Use `canAccessTab(tab)` to
  hide cross-page links the role can't follow.
- Locked to job roles: leads, jobs, job-attachments, project-costs, autocount, ppm, one
  account (`GET /api/accounts/:id`). Financial + AR CSV: FINANCE_ROLES
  (finance dashboard: ADMIN / FINANCE). Sales performance, targets,
  commission tiers: ADMIN_ONLY. Projects CSV: money columns only for job roles.
- Project responses (projects, production lanes, My Work, account view)
  carry no money / PPM for anyone; `UpdateProjectDto` has no money / PPM
  fields, so the project API can't write them either. **Any new endpoint
  that returns money must be locked the same way.**

**User vs Person distinction:** `User` = login credential. `Person` = production
staff record (ELC). They are separate models. A `User` optionally links to a
`Person` via `personId` FK — set via the lock icon on People tab (admin only).
This link powers the My Work personal dashboard.

**Lock icon on People tab:** Filled green = person has a login. Outline grey = no
login. Click (admin only) to create a login or view the linked account.

---

## Data model (current state)

- **Company** — enum: `LPS` / `PXL` / `GROUP`. Required on Project (every
  project must have one — enforced in the DB, the DTO, and the form).
  Optional on Person, Account, Lead. Global filter in the header filters all
  tabs simultaneously. `GROUP` means cross-company (work that belongs to the
  studio as a whole, not one side) — a `GROUP`-tagged record always shows
  regardless of which company the header filter is set to (`matchesFilter()`
  in `shared.js`), same as an untagged (`null`) record. Gets its own badge
  color (`CO_CLS` in `shared.js`), distinct from LPS/PXL.

- **Person** — staff record. Fields: name, role, department, startDate,
  employmentType, warmPool, company, salary (monthly RM, optional — ADMIN +
  FINANCE only), `commissionRateOverride` (optional flat rate that
  bypasses the global CommissionTier table), `showInCapacityReports`
  (default true; false = bosses — left out of person-level capacity summaries:
  weekly Mattermost post By person / Available / averages, Dashboard "this
  week", Capacity "unallocated" strip, staffing + project skill suggestions.
  Still bookable on the Capacity board, and still listed under a project in
  the post's By project section when booked). Has many PersonSkill, Capacity,
  PersonTierRate, and optionally one User.

- **PersonEvent** — manual timeline entry on a person (ROLE_CHANGE /
  DEPARTMENT_CHANGE / PROMOTION / ACHIEVEMENT / NOTE; plus REPORTING_CHANGE,
  written only by the Org Chart). `rewardValue` (RM,
  optional, ACHIEVEMENT only) is treated like salary: only the person
  themself, ADMIN and FINANCE ever receive it. Feeds the People profile and
  **My Journey** (`journey.html`, `GET /api/me/journey` for yourself,
  `/api/me/journey/:personId` for ADMIN / PRODUCER / PM) — lifetime record,
  coming up, year-by-year, timeline and auto-computed badges. Deal values on
  a journey only for roles that already see money.

- **OrgPosition (Dec 2026)** — one box on the Org Chart (`orgchart.html`,
  HR menu). A box is a **job slot**: `title`, `department`, `company`,
  `personId` (unique, null = **vacant**; deleting a Person leaves the box
  vacant) and `parentId` (reports-to box; null = top). Lines run box → box,
  so the chart survives people leaving. API `/api/org-chart`: GET for every
  role (people via a safe `select` — never salary); POST / PATCH / DELETE /
  `:id/move` ADMIN only, audit-logged as `OrgPosition`. Service refuses
  loops and a person in two boxes; deleting a box moves its reports up a
  level. A manager change writes a `REPORTING_CHANGE` PersonEvent
  (People profile + My Journey). Admin UI: editor modal, plus native HTML5
  drag-and-drop (drop box on box = new manager; top strip = no manager;
  drag an unplaced person's name: onto a vacant box = fill it, onto a
  filled box / top strip = new box from their People record; Undo in the toast) — same PATCH, so the same checks apply. **Display only** — it grants no
  permissions (that's `User.role`) and nothing else reads it yet.

- **Skill / PersonSkill / SkillRatingChange** — see Skills design decisions below.

- **ProjectSkill** — join table: which skills a project *requires* (no rating — just a tag).
  Producer tags skills on the project detail page. The staffing suggestion engine
  reads these to rank staff by skill rating + free capacity.

- **Project** — spine of the system. PPM fields, producer/PM links, Drain gate,
  accountId (optional link to Account). Has many ProjectSkill, ProjectCost,
  AccountingDocument.

- **ProjectCost** — cost line item on a project. Type: `WARM_POOL` / `SUPPLIER`
  / `ADDITIONAL`. Added from project detail view. Summed to calculate net profit
  in the commission report. `documentId` (unique, optional) = the line was made
  by linking an Autocount supplier invoice: amount = invoice total incl. SST (SST
  can't be claimed back), 0 once cancelled; kept in step by every sync; the
  project-costs API refuses to edit / delete it — unlinking the invoice removes it.

- **Capacity** — weekly board. One row per person × project × week. 100% cap
  enforced in service. weekStart always Monday 00:00 UTC.

- **Removed (Sept 2026): Asset, ChangeRequest, `Person.canSignOff`.** Deliverables,
  creative sign-off and client change requests are managed in the studio's
  external project-management tool, not in Pop OS. The Assets / Change Requests
  tabs, the My Work sign-off queue and "assigned to me" panel, and the rule
  blocking DELIVERED while assets were unfinished all went with them. Do not
  reintroduce them without asking. Old AuditLog rows with resource
  `ChangeRequest` remain as history.

- **Account** — client company. Has `autocountDebtorCode` (Autocount debtor
  account code — set once, reused for all quotes/invoices for that client).
  Has many Contact, Lead, Project. `industry` is plain text but picked from
  `CLIENT_INDUSTRIES` in `shared.js` (edit the list there; old free-typed
  values are kept as an extra option). Quick-create from Sales
  (`createAccountInline` in `sales.js`, name only) → details filled on
  Clients (`clients.html?open=<id>` → Edit details, PATCH `/api/accounts/:id`).

- **Contact** — person at a client company. Linked to Account and Lead.

- **Lead** — sales opportunity. Status: QUALIFICATION → PROPOSAL → NEGOTIATION →
  WON → COMPLETED / LOST. `convertToProject` endpoint creates a Project from a WON lead.
  Has many AccountingDocument (quotations pushed to Autocount).
  `closedById` FK → Person (who won/lost the deal). Set manually via inline
  dropdown on each kanban card. `wonAt` = the quarter a deal counts in on Sales Performance (UTC
  quarters). Auto-stamped "now" on create-as / first move to WON or
  COMPLETED, only if empty (never re-stamped). Editable on the Job page by
  `WON_DATE_EDITORS` (ADMIN, FINANCE — `src/common/roles.ts`; the
  controller refuses `wonAt` from anyone else, since it moves commission).

- **Job (Sept 2026 restructure) — not a table, a role a Lead plays.** A won lead
  (WON / COMPLETED, or any lead with a project) is the root of the deal:
  - Lead = sales + **all money**: `estimatedValue`, `marginTarget`, `clientTier`,
    `invoicedPct` / `paidPct`, costs (`ProjectCost.leadId`), Autocount docs.
  - Lead = the **PPM assessment** too: `quadrant` (null = not assessed),
    `complexityScore`, `estimatedDuration`, `drainApprovedByExec/Producer`,
    `quadrantNote` (why the chosen quadrant differs from `computePpm`'s
    suggestion — overrides are allowed, flagged "Overridden" on the Job page
    and ✎ on Sales badges via `jobQuadrantBadge()` in `shared.js`).
    Assessed on the Job page, ideally at Proposal / Negotiation (Sales cards
    nudge "Assess (PPM) →") so a Drain is caught before quoting.
    `convertToProject` refuses a DRAIN job without both approvals, and starts
    the project with the job's quadrant + the PPM-recommended priority.
  - Project = **production only**: dates, team, **priority**, skills, capacity.
    `Project.quadrant` is a **mirror** of the job's quadrant (drives the
    Production lanes + badges); only the job writes it — LeadsService.update()
    and ProjectsService (routes `JOB_OWNED_FIELDS` to the job) keep it in sync.
    The project page shows no money or PPM at all — job roles get a
    "Money & PPM → Open job" link; the "Add a project" form has no money /
    PPM fields (set them on the new project's auto job).
  - Every Project has exactly one job. Projects made on the Projects tab get an
    auto job with id `job_<projectId>` (no closer / wonAt → never counted in
    commission or targets); deleting the project deletes its auto job, never a
    real sales lead. Helpers: `src/common/job.ts` (`JOB_FIELDS`, `withJobFields`,
    `JOB_OWNED_FIELDS`, `ensureJobForProject`) — read money + PPM from the job,
    never from Project.
  - UI: Jobs tab (`jobs.html`, list) → Job page (`job.html`: Sales / Production
    / Money sections). API: `GET /api/jobs`, `GET /api/jobs/:id` (read-only;
    edits go through `/api/leads`, `/api/projects`, `/api/project-costs`).
  - Pending "step 4" cleanup: Project still has old `estimatedValue`,
    `marginTarget`, `clientTier`, `client`, `complexityScore`,
    `estimatedDuration`, `drainApprovedByExec/Producer` columns, and
    `ProjectCost.projectId` is still required. They are no longer read — drop
    them in a later migration (keep `Project.quadrant`, the lane mirror).
    Also: `prisma/seed.js` creates projects without jobs — `ensureJobForProject`
    covers writes, but seeded projects show no money / PPM until one is made.

- **JobAttachment (Oct 2026)** — a file uploaded to a job (Job page → Files):
  contract, PO, signed quote, invoice, receipt, brief… `category`
  (`AttachmentCategory`), original `fileName`, random `storedName`, mimeType,
  size, note, uploader. Bytes live on disk at `UPLOAD_DIR` (default
  `<app>/uploads`, git-ignored) under `jobs/<leadId>/` — **not** in the DB,
  so `pg_dump` doesn't back them up. API `/api/job-attachments` (job roles):
  list `?leadId=`, `POST /:leadId` multipart (`file`, 25 MB, extension
  whitelist — no html/svg/js), `GET /:id/file` (`?inline=1` for PDF/images),
  PATCH category/note, DELETE. Front-end fetches with the token → blob URL
  (a plain link can't carry the token). Deleting a job (or a project's auto
  job) removes its folder (`removeJobUploads`, `src/common/uploads.ts`).

- **AccountingDocument** — one Autocount document per row (QUOTATION,
  SALES_INVOICE, PURCHASE_INVOICE). Linked to Project and/or Lead. Fields:
  docNo (e.g. "QT_0626-004"), docDate, dueDate (calculated from credit term),
  amount, debtorCode, creditTerm, status (ACTIVE/PAID/VOID), notifiedAt,
  `title` (Autocount description, else first line item — shown in the link
  picker). For PURCHASE_INVOICE (supplier invoice) debtorCode / debtorName hold
  the **creditor** (supplier). `acDocKey` = Autocount's own fixed id ("docKey",
  unique per `docType`) — numbers can be renamed in Autocount
  (INV_P1126_002 → INV_1126_002), the key can't, so sync matches on it first.
  - **Status comes from Autocount** — Finance records payments there; sync
    mirrors them (outstanding 0 / "Full Payment" = PAID, cancelled = VOID).
    The Job page has no manual "mark paid" any more.
  - `dueDate` drives the Dashboard payment alerts and Finance Dashboard overdue panel.
  - Anything about money **owed to us** (due-soon, Dashboard alerts, Mattermost
    reminders, AR CSV, Sales card badges) must skip `PURCHASE_INVOICE`.
  - Multiple documents per project are normal (milestone billing, revised quotes).
  - When a lead converts to a project, existing AccountingDocuments are
    auto-linked to the new project.

- **SalesTarget** — quarterly revenue target per producer. Unique on
  `(personId, year, quarter)`. Drives attainment % in the commission report.

- **CommissionTier** — global rate schedule. Rows: threshold (e.g. `0.75` = 75%
  of target) + rate (e.g. `0.025` = 2.5%). Seeded with four tiers (50 / 75 /
  100 / 150%). Admin-editable from the Sales Performance settings panel.

- **PersonTierRate** — per-person override for a specific CommissionTier row.
  Takes precedence over the global tier rate for that person.

- **User** — login credential. Fields: email, name, password (bcrypt), role
  (7 values), active, personId (optional FK to Person). Seeded via
  `prisma/seed-users.js`. Has many AuditLog (back-relation).

- **AuditLog** — immutable event record. Captures every CREATE/UPDATE/DELETE
  across Leads, Projects, People, Users, AccountingDocuments,
  NotificationRules, and OrgPositions.
  Fields: actorId (nullable FK to User), actorName (denormalized), actorRole,
  action (enum), resource (model name), resourceId, resourceLabel (human name),
  after (JSON result state), changes (JSON field-level diff for UPDATEs).
  Written fire-and-forget from controllers — never blocks a request.
  `GET /api/audit` (ADMIN only) accepts filters: resource, action, actorId,
  startDate, endDate, search, page. Paginated 50/page.

### Skills design decisions (do not undo these without asking)

- Ratings are whole numbers 1–5. (Half-steps were deliberately deferred.)
- A skill score is a TRAJECTORY, not a snapshot. Every change writes a
  SkillRatingChange row. CURRENT rating lives on PersonSkill; history in
  SkillRatingChange. Always update both in a transaction.
- The interview score is the first history entry with source = INTERVIEW.
- RatingSource enum: INTERVIEW, PROJECT_COMPLETION, MANUAL_ADJUSTMENT.
- MANUAL_ADJUSTMENT requires a `note`. Enforced in DTO and UI.

---

## Autocount Cloud integration

Pop Group's accounting system. Pop OS is the **initiator** — it creates documents
in Autocount based on project context. Autocount remains the source of truth for
all financial data (double-entry, tax, bank reconciliation, etc.).

**Credentials** are in `.env`:
```
AUTOCOUNT_BASE_URL
AUTOCOUNT_ACCOUNT_BOOK_ID   # 60777
AUTOCOUNT_KEY_ID
AUTOCOUNT_API_KEY
AUTOCOUNT_DEFAULT_LOCATION  # HQ
AUTOCOUNT_DEFAULT_CREDIT_TERM  # C.O.D.
```

**Auth:** `Key-ID` and `API-Key` request headers (not `KeyId`/`ApiKey` —
the hyphens are required, as defined in the Swagger security scheme).

**Integration points:**
1. WON lead → `POST /api/autocount/leads/:id/quotation` → creates Quotation in
   Autocount, persists as AccountingDocument.
2. Project → `POST /api/autocount/projects/:id/invoice` → creates Sales Invoice,
   persists as AccountingDocument.
3. `GET /api/autocount/debtors` → lists Autocount debtors for the picker modal.
4. `PATCH /api/autocount/documents/:id/status` → mark PAID or VOID.
5. `GET /api/autocount/due-soon` → docs due within N days (also in dashboard).
6. `POST /api/autocount/sync-documents` → pulls current calendar year docs only
   (quotations, sales invoices, supplier invoices via `purchaseinvoice/listing`).
   Matches by `acDocKey` first (a renamed document updates its `docNo` in
   place), else by number. Only after a **complete** pull of a kind (every
   page fetched OK): this-year rows Autocount no longer has are deleted if
   loose, or marked VOID if linked to a job (its supplier cost drops to 0).
7. `GET /api/autocount/reconcile` → compares Pop OS records vs live Autocount.
8. Link docs made directly in Autocount: `GET documents/unlinked?search=&kind=`
   (no lead + no project; `kind` SALES = quotes + invoices, PURCHASE = supplier
   invoices; search matches number, company, title), `POST documents/fetch
   {docNo}` (Pop OS row, else single-doc GET from Autocount — any year;
   quotation → invoice → purchaseinvoice), `PATCH documents/:id/link
   {leadId|null}` (sets lead + its project; null = unlink, row kept). Linking a
   **supplier invoice** also creates its SUPPLIER cost line (same transaction;
   needs the job's project), moving / unlinking moves / deletes it. Never writes
   to Autocount. UI: Job page "Link existing" (two tabs) / "Unlink", Sales card ×
   and `job.html?id=…&link=1`.
9. `POST /api/autocount/leads/:id/refresh-documents` → Job page "↻ Sync":
   re-reads just that job's documents one by one (any year) — paid status,
   amount, title; linked supplier costs follow.
   API paths per kind: `ENDPOINT` map in `autocount.service.ts`.

**Document response pattern:** Autocount returns `201 Created` with no body.
The document number is in the `Location` response header as a query param:
`Location: https://…/quotation?docNo=QT_0626-004`
Extract with `new URL(header).searchParams.get('docNo')`.

---

## UI pattern: money display

Every ringgit amount goes through `fmtMoney(n)` in `shared.js` (whole →
"RM 5,000", cents → "RM 44.70"). Never `Math.round(...)` or
`maximumFractionDigits: 0` a money value — page-level helpers (`fmtMYR`,
`fmtRM`, `rm`) only wrap `fmtMoney` with their own "—" for null.

## UI pattern: module summary strips

Every module tab opens with a compact stats bar above the main content.
The global Dashboard is the cross-module command centre. Each module's strip
is its own mini-dashboard in context.

**Navigation** is a TailAdmin-style **side menu** (Nov 2026; replaced the top
pill nav + dropdowns). Built by `renderSidebar()` in `shared.js` from the `NAV`
array (sections → `[tab, label, icon]`, icons in `NAV_ICONS`, Heroicons MIT).
xl+ (1280px): fixed on the left, 260px, or 80px icons-only via "Collapse menu"
(`toggleSidebar()`, remembered in localStorage `pop-os-sidebar`; layout via
classes `has-sidebar` / `sb-collapsed` on `<html>`). Below xl: the same
`#sidebar` is a slide-in drawer (☰ → `openMobileNav()` / `closeMobileNav()`).
`applyRoleVisibility()` hides pages the role can't open and any section left
empty. The top bar keeps the company filter, day/night, theme settings and
user menu. Sections:
- Menu → My Work, Dashboard, Jobs (money roles only)
- Sales → Sales pipeline, Clients, Performance (admin only)
- Production → Projects, Lanes, Capacity
- Finance → Financial (FINANCE + ADMIN only)
- HR → People / ELC, Staffing, Committees, Org Chart (everyone views, admin edits)
- Admin (ADMIN only) → Notifications (`notifications.html`, Mattermost rules),
  Audit Log (`audit.html`). Old `/admin.html` just redirects to Notifications.

---

## Mattermost notifications

Admin-configured rules post to Mattermost as a **bot account** (one token covers
channels and DMs). Lives in `src/mattermost/`; UI in `public/js/admin-notifications.js`.

- Env: `MATTERMOST_URL`, `MATTERMOST_BOT_TOKEN`, `MATTERMOST_TEAM` (the **team's** URL slug —
  `https://<host>/<team-slug>/channels/<channel>` — not a channel; all rule channels must be in it).
  Unset = feature off, scheduler doesn't start. The bot must be in the team and
  in each channel it posts to (private channels included).
  Full bot-creation walkthrough (enable bots, create `pop-os`, add to team, then
  channels) is in `README.md` → "Mattermost notifications".
- Models: `NotificationRule` (event, enabled, optional company scope, dayOfWeek +
  timeOfDay in **GMT+8**, lastRunAt/lastStatus) → many `NotificationTarget`
  (`CHANNEL` by URL name, or `USER` DM found by login email / username override).
- `NotificationRule.options` (JSON) holds event-specific settings. For
  `CAPACITY_WEEKLY` (`CapacityOptions` in `notification-events.ts`): `sections`
  (PER_PERSON / PER_PROJECT / AVAILABLE), `week` (CURRENT / NEXT),
  `departments[]`, `includeUnbooked`. `null` = legacy default (per-person, booked
  people only). Company scope filters by the **person's** company, never the
  project's, so cross-company work still counts toward a person's load.
- Events are a **code catalogue** (`notification-events.ts`): enum value in
  `schema.prisma` + `EVENT_CATALOGUE` entry + a case in `buildMessage()`. The
  Admin UI reads the catalogue from the API — no UI change per event.
- Scheduler: 1-minute `setInterval` in `NotificationRulesService` (no
  `@nestjs/schedule`). Due = slot within a 60-min grace window, after the rule's
  last edit, and not already run (`lastRunAt`). Assumes ONE server process.
- API (`/api/notification-rules`, ADMIN only): list, create, patch, delete,
  `:id/test`, `:id/run`.
- **Triggered events** (`kind: 'TRIGGERED'`, e.g. `LEAD_CREATED`,
  `LEAD_STATUS_CHANGED`, `PROJECT_STATUS_CHANGED`): app code calls
  `NotificationRulesService.emit(event, payload)` — fire-and-forget (`void
  this.notifications.emit(...)`), it never throws and does nothing if Mattermost
  isn't configured. `emit` loads enabled rules for the event, filters with
  `leadRuleMatches()` / `projectRuleMatches()` (company scope, stage/status
  list), builds the text via a shared `fireRules()` loop, sends, and records
  `lastRunAt`/`lastStatus`. Triggered rules never have a schedule (forced null)
  and "Run now" is refused; "Send test" posts sample data (`samplePayload()` /
  `sampleProjectPayload()`). `LeadOptions`: `statuses[]` (empty = any),
  `includeValue`, `mentionCloser` (looks up the closer's Mattermost username by
  their login email, falls back to plain name). `ProjectOptions` (project status
  changed — forward or backward, e.g. Internal Review back to In Progress):
  `statuses[]` (empty = any status either direction), `includeTeam` (show
  Producer + PM names). Hook points today: `leads.service.ts` create() and
  update() (status change only); `projects.service.ts` update() (status change
  only, any direction — captures the pre-update status before the transaction).
  The old WhatsApp lead messages were retired in Sept 2026 (module,
  `whatsapp-web.js` / Puppeteer deps and `WHATSAPP_*` env vars all removed) —
  do not reintroduce them; Mattermost replaces them. To add an event: enum
  value + catalogue entry + formatter + one `emit()` call at the place the
  change is saved. Do NOT emit from bulk import scripts (would flood channels).

---

## Roadmap

Every module listed here has shipped. Full build-order history (what, why,
grouped by layer) moved to `CHANGELOG.md` → "Module build order (historical)"
to keep this file focused on current contract, not a growing done-list.

### To do
- Skills distribution — how skills are spread across the team (e.g. people
  per skill at each rating 1–5, gaps where few people are strong). Scope to
  be agreed before building.

### Deferred
- Kakitangan.com sync (payroll + leave).
- `changedBy` on SkillRatingChange linking to a real Person.
- Global year filter across all tabs (revisit Jan 2027 when two years of data exist).

---

## Deployment (on-premise server)

Server: `192.168.1.40` (Debian), user `yeo`, managed by PM2.

```bash
# On the server
cd /opt/pop-os
git pull
npm ci                      # NOT `npm install` — see note below
npx prisma generate
npx prisma migrate deploy
node prisma/seed-users.js   # safe: skips if users already exist
npm run build               # REQUIRED — server runs dist/main.js (compiled JS)
pm2 restart pop-os
```

**Use `npm ci` on the server, `npm install` only on your dev machine.** `npm ci`
installs exactly what `package-lock.json` says and never rewrites it. `npm install`
on the server tweaks the lockfile (the server's npm differs from the dev machine's),
which leaves `package-lock.json` locally modified and makes the next `git pull` fail
with "your local changes would be overwritten" whenever a commit touches that file.
When you add or remove a package: run `npm install <pkg>` / `npm uninstall <pkg>` on
your dev machine and **commit the updated `package-lock.json`** with it. If a pull is
ever blocked by a modified lockfile on the server: `git checkout -- package-lock.json`
then pull again.

**Important:** The server runs `dist/main.js`, not the TypeScript source directly.
Always run `npm run build` after pulling changes that touch `src/`. If you skip it,
the server starts the old compiled code and new routes/modules won't be registered.

Server `.env` must include all vars from `.env.example` plus Autocount credentials.
Mattermost vars are optional; if set, the server must be able to reach `MATTERMOST_URL`.
Rules are created afterwards in Admin → Mattermost Notifications (stored in the DB,
so `migrate deploy` creates the tables — nothing else to seed).
PostgreSQL 16 on the server runs in a Docker container named `pop-os-db`
(port 5432). The app itself runs outside Docker, under PM2. There is no
`pg_dump` / `psql` on the host — run them inside the container. Back up
before any migration that drops data:

```bash
mkdir -p ~/backups
docker exec pop-os-db pg_dump -U postgres pop_os > ~/backups/pop_os-$(date +%F).sql
```

Job attachments are files on disk, not in the DB — back up the uploads
folder too (default `/opt/pop-os/uploads`, or `UPLOAD_DIR` if set):

```bash
tar czf ~/backups/uploads-$(date +%F).tgz -C /opt/pop-os uploads
```

Restore = load the file into an **empty** `pop_os` database (drop and recreate
it first, with the app stopped): `docker exec -i pop-os-db psql -U postgres pop_os < <file>.sql`

---

## Ownership / domain rules

- Only Producers (YJ, Huey) set/change project priority.
- PM (Emily) owns delivery and workflow compliance.
- Creative Director (Calvin) signs off creative; 3D Director (Tom) signs off 3D.
- A "Drain" = low budget / high complexity → two-signature approval.
- Client changes go through a formal change request (tracked in the external
  PM tool), not silently absorbed.

---

## Working style requests

- Prefer small, reviewable changes over large rewrites.
- Always show what you're changing and why before applying, especially for
  anything touching `prisma/schema.prisma`, `docker-compose.yml`, or the DB.
- Never introduce a paid service or external dependency without flagging it.
- If a change requires a migration, remind about the stop-server-first rule.
- Match the teaching-comment style already in the codebase.
- Whenever a new feature, fix, or user-visible change ships, add an entry to
  `public/changelog.html`. Format (see existing entries): find or create the
  `<section class="month" id="m-YYYY-MM">` for the current month, add a
  `<div class="entry">` with `<span class="entry-area">` (the tab/module,
  e.g. "Sales", "Projects") and `<div class="entry-desc">` (plain-language,
  non-technical — this is read by the studio owner, not a developer), and
  bump that month's `<span class="entry-count">N changes</span>`. Do this as
  part of the change itself, not as a separate follow-up step.
