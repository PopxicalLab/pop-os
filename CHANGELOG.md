# Changelog

All notable changes to Pop OS are recorded here, newest first. This is a
user-facing summary — internal refactors, dependency bumps, and doc-only
commits are omitted. The in-app version of this page is linked from the
user menu (top right, after login) → **What's new**.

## 2026-12

- **HR:** new **Org Chart** page (HR → Org Chart) showing who reports to
  whom. Everyone can view it, as a chart or an indented list. Admins build
  it: add boxes, click a box to edit it, and **drag a box onto another** to
  change its manager (Undo offered). A box is a job slot and can be
  **Vacant**. When someone leaves, their box stays. Admins also see staff not
  yet on the chart and can drag a name onto a vacant box (fills it) or a
  filled box (adds them under that person). A manager change is added to the
  person's timeline. Display only: it doesn't change anyone's access.
- **Financial:** **Sync from Autocount** now follows documents that Finance
  renumbers in Autocount (e.g. INV_P1126_002 → INV_1126_002), updating the
  number instead of making a duplicate. Documents deleted in Autocount are
  removed from Pop OS. If one was linked to a job, it stays on the job
  marked **Void** (and its supplier cost drops to zero). The sync message
  says how many were renamed, removed or voided.

## 2026-11

- **Jobs:** quotations and invoices made directly in Autocount can now be
  attached to a deal — **🔗 Link existing** on the Job page (or **Link
  existing quotation** on a Sales card). The client's own documents show
  first; search by number, **Sync now** for the latest, or **Look up in
  Autocount** to find one from any year. Wrongly linked documents are removed
  with **Unlink** (Job page) or **×** (Sales card). Nothing changes in
  Autocount. **Use as Value** copies a linked quotation's amount to the deal.
- **Admin:** new **Project status changed** Mattermost notification — posts
  when a project moves to another status, forwards or backwards. Choose
  statuses, company, and whether Producer & PM names show.
- **Sales:** the **Leads over time** chart is interactive — hover for
  per-stage numbers, click a bar to list its leads (each linking to its Job
  page), click a stage name to hide/show it, and switch between **Count** and
  **RM value**.
- **Jobs:** a deal's company (LPS / PXL / Group) can be changed after it's
  created, on the Job page. Its project follows, and changing a project's
  company updates its deal too.
- **Phones:** search boxes take their own line and wide tables scroll
  sideways inside their box instead of stretching the page; the monthly
  Leads-over-time chart opens on the newest months.
- **Phones:** the **Add** forms (lead, account, project, person, allocation,
  committee, People master lists) fold into a tappable **+ bar** and fold
  away again after saving.
- **My Journey:** new page with each person's own record — this year,
  coming up, year-by-year history, a lifetime timeline, and automatic
  **badges** for milestones. Awards can carry an optional **reward value in
  RM**, visible only to the person, Admin and Finance.
- **Clients:** new industry option **Production House (Video, Sound & VFX)**.
- **Jobs:** a deal's **Won on** date can be corrected on the Job page (Admin
  and Finance only) — it decides the Sales Performance quarter. Deals created
  as Won or moved straight to Completed now get a won date too.
- **Clients:** clients can be **edited** after creation (name, industry,
  size, website, company); **industry** is picked from a fixed list.
- **Sales:** pick or create a lead's **client** straight from a Pipeline
  card, the List view or the Add form (**＋ New client…**), without a page
  refresh; duplicates by name reuse the existing client.

## 2026-10

- **Admin:** Admin is now a menu with two pages — Notifications and Audit
  Log. Old Admin links open Notifications.
- **Sales:** pipeline totals show cents exactly instead of rounding.
- **Sales:** on phones and tablets the pipeline stages sit side by side and
  you swipe between them, scrolling inside a busy column.
- **All tabs:** on phones and tablets the menu opens from a **☰** button as
  a side drawer, grouped under Sales, Production and HR.
- **All tabs:** ringgit amounts with cents show exactly everywhere (RM 44.70
  stays RM 44.70); whole amounts still show without decimals.
- **My Work:** payment alerts removed from My Work for everyone — still on
  the Dashboard and Financial tab.
- **Access:** pages check your role when they open; a link or typed address
  to a page your role can't use goes to My Work, and links you can't follow
  are hidden.
- **Jobs:** costs, totals, invoices and the Jobs list show cents as entered.
- **Jobs:** **attach files to a job** (contracts, POs, signed quotes,
  invoices, receipts, briefs) — up to 25 MB each, tagged with a type and
  note, PDF / image preview. Money roles only.

## 2026-09

- **Sales pipeline:** the WhatsApp group messages for new leads and lead
  stage changes have been switched off — the Mattermost notifications
  replace them. Removes the WhatsApp linked-device dependency (and the
  Chromium it needed) from the server.
- **Admin:** added **Mattermost Notifications** — Pop OS can post to
  Mattermost channels and send private messages, via a single bot account.
  Admins create rules (Admin tab): which message, who receives it (channels
  and/or people), and — for scheduled messages — the day and time in
  GMT+8. First message: the **weekly capacity board**, with selectable
  sections (per person, per project, available people), this/next week, and
  company and department filters. Each rule has Send test and Run now.
- **Sales pipeline:** Mattermost can now announce **new leads** and **lead
  stage changes** as they happen — choose which stages notify (e.g. only Won
  and Lost), whether the estimated value shows, and whether the closer is
  @mentioned. Replaces the old WhatsApp lead messages.
- **Admin:** creating, editing and deleting notification rules is recorded
  in the Audit Log (resource "Notification Rule").
- **Projects:** company is now required on every project — LPS, PXL, or
  Group, never blank. Also fixed a bug where the company picked on the
  Add Project form was silently ignored and the project saved with no
  company at all.
- **Projects:** added a Group company option — for projects that belong
  to the studio as a whole rather than LPS or PXL specifically. A Group
  project always shows regardless of the header's company filter, with
  its own badge color to tell it apart.
- **Sales pipeline:** added a Leads over time view, alongside Pipeline
  (opens by default) — a stacked bar per month or quarter showing how many
  leads landed in each pipeline stage, with a table view as an alternative
  to reading bar heights. Quarter view always shows Q1–Q4 of the current
  year, even quarters with no leads yet.
- **Sales pipeline:** producers can now access the Sales pipeline tab and
  manage leads alongside the Sales team.
- **Sales pipeline:** lead card titles are now editable inline — click,
  type, click away to save; long titles clamp to 2 lines so cards stay a
  consistent height. Fixed estimated value overflowing the card on long
  numbers.
- **Login:** added password reset — "Forgot password?" on the login page
  emails a reset link (self-service); admins can also generate and hand
  out a reset password directly from the User Manager.
- **Guide:** expanded the user guide from 10 to 22 sections, adding full
  coverage for Projects, Capacity, Assets, Production Lanes, Change
  Requests, Clients, Sales Performance & Commissions, People & Skills,
  Committees, Staffing Board, and Admin & Audit Log; fixed several role
  access inaccuracies found while cross-checking it against the code.
- **Capacity:** added a studio-wide average utilization strip (Studio /
  LPS / PXL) above the board for the selected week.
- **Projects:** removed the Timeline (Gantt) and Calendar views — List and
  Kanban cover it better. List's Deadline column is now sortable and shows
  days left / overdue on each row.
- **Capacity:** fixed the editable allocation % input's "%" sign not
  matching the number's color.
- **Capacity:** added a By person / By project toggle with collapsible
  groups (+ "Collapse all") for boards with many people; added an
  Unallocated this week list, sorted by company; allocation % is now
  editable inline on the board.
- **Dashboard:** added a Sales Pipeline summary — deal counts and value
  per stage, plus a "Needs attention" list of high-priority open deals.
- **Sales pipeline:** a won lead's card now links its project name
  straight to the project's page.
- **Projects:** fixed adding a project cost from the project detail page
  silently failing and reloading the page instead of saving.
- **Sales pipeline:** added a "Completed" kanban stage; fixed commission
  figures not syncing when a project's cost lines change.
- **Projects:** fixed start date not saving (was silently failing on
  invalid dates sent to the database); save errors now show up in the
  project detail view instead of failing silently.

## 2026-08

- **People:** added pagination to the People list (5 / 10 / custom page
  size), moved the pagination bar above the table.
- **Skills:** added a Skills Guide page (linked via the **?** button on
  the master skill list) describing every skill in plain language;
  master skill list now grouped into collapsible categories matching
  the studio's skillset document.
- **Sales pipeline:** added drag-and-drop to the kanban board.
- **Skills:** added skill categories, a self-assessment form, and a
  skill rating guide.
- **Clients:** fixed client website links resolving relative to the app
  instead of the client's own site.
- **Leads:** WhatsApp group notification sent automatically when a new
  lead is created or a lead's pipeline status changes.
- **Guide:** login page now points to the production domain instead of
  the LAN IP; added a User Guide link to the app header documenting the
  Sales/Leads workflow.
- **People:** added software-skills tracking, editable lead amount, and
  field-level diffs on the audit log.

## 2026-07

- **Admin:** added the Audit Log — an immutable record of every
  create/update/delete across Leads, Projects, People, Users, Change
  Requests, and Accounting Documents. Defaults to the current year with
  a year picker for history.
- **Sales pipeline:** added an inline "Closed By" picker on every lead
  kanban card.
- **Onboarding:** welcome email now sent automatically when a new joiner
  is onboarded or a login is created for them.
- **Autocount:** document sync now limited to the current calendar year
  (was pulling all historical records); fixed sync silently skipping all
  records due to a response-shape mismatch.
- **Finance:** added Autocount reconciliation — compares Pop OS records
  against live Autocount and flags amount/status mismatches.
- **HR:** added person lifecycle tracking, committees, departments, and
  job titles.

## 2026-06

- **Access:** added STAFF role with a guided onboarding flow for staff
  without a linked People record; added a hard gate preventing projects
  from being marked DELIVERED with incomplete assets.
- **Projects:** added a Kanban view and the PPM (Priority/Phase/Margin)
  recommendation engine.
- **Sales Performance:** new module — commission tiers, quarterly sales
  targets per producer, per-person commission-rate overrides, attainment
  % and net-profit reporting.
- **Search:** added search and filter bars to Projects, People, Sales,
  and Capacity tabs.
- **People:** salary visibility restricted to ADMIN and FINANCE roles
  everywhere else in the app; added the `canSignOff` flag so sign-off
  authority can be granted per person instead of by role.
- **Assets:** added a Creative Director review flow — Approve/Reject
  directly from the sign-off queue.
- **Reports:** added CSV exports, payment-alert emails, and a project
  timeline (Gantt) view.
- **Change Requests:** new module for formal client scope-change
  tracking with budget impact and approval notes.
- **Access:** added PM and Team Lead roles; added the My Work personal
  dashboard (capacity, assigned assets, sign-off queue, payment alerts).
- **Finance:** redesigned the Finance Dashboard with pipeline bars and
  an SVG donut health chart.
- **Auth:** added JWT authentication, Autocount integration, and the
  Finance Dashboard.
- **Sales & Clients:** added the Sales Hub and Clients Hub — Accounts,
  Contacts, Leads, pipeline board, and Lead → Project conversion.
- **Foundation:** added Assets, the Production Engine, and the
  Financial Engine (man-day costing).

---

## Module build order (historical)

The order Pop OS was built in, and why — moved here from `CLAUDE.md` since
every item below is done; kept for context on how the system grew.

### Foundation
1. **People / ELC**
2. **Projects**
3. **Capacity**

### Intelligence layer
4. **Dashboard** — payment alerts section (AccountingDocuments due within
   10 days, with producer name to chase).
5. **PPM recommendation engine**
6. **Staffing recommendation engine**

### Production layer
7. **Assets**
8. **Production Engine / Lane Routing**

### Financial layer
9. **Financial Engine** — man-day costing. `GET /api/financial/overview`,
   `GET /api/financial/projects`, `GET /api/financial/dashboard`.
   Finance Dashboard: AR KPI cards, overdue invoices, due-soon panel,
   pipeline by stage, project health RAG, recent Autocount documents.

### Auth & access control
- **JWT auth** — login page at `/login.html`. 7 roles. Global guard.
  `POST /api/auth/login`, `GET /api/auth/me`.
- **Users module** — `GET/POST/PATCH/DELETE /api/users` (admin only).
  User manager modal in the header (admin).
- **Person ↔ User link** — lock icon on People tab lets admin create a
  login for a staff member.
- **canSignOff flag** — per-person sign-off authority (not role-based).
  Admin toggles on People tab. Affects sign-off queue visibility on My Work.
- **Salary visibility** — restricted to ADMIN + FINANCE. All other roles
  see `—` in salary column.

### Growth & client layer
10. **Sales & Growth Hub** — Accounts, Contacts, Leads. Pipeline board.
    Lead → Project conversion. `POST /api/leads/:id/convert`.
11. **Client Hub** — Account detail view with contacts, linked leads and
    projects.

### Accounting integration
- **Autocount Cloud** — push quotations from WON leads, invoices from
  projects. AccountingDocument model tracks all documents with due dates.
  Finance Dashboard shows AR position, overdue alerts, pipeline, health.

### Staffing suggestion engine
12. **Required Skills + Staff Suggestions** — producer tags `ProjectSkill` records
    (project ↔ skill join table). `GET /api/projects/:id/staff-suggestions` returns per-skill
    ranked candidates scored by skill rating (60%) + free capacity during project window (40%).
    UI: Required Skills chip-tag section + Suggested Staff ranked panel in project detail.
    Endpoints: `GET /api/projects/all-skills`, `GET/POST/DELETE /api/projects/:id/skills/:skillId`.

### Workflow & productivity
- **Change Requests** — per-project formal CRs with PENDING/APPROVED/REJECTED
  status, budget impact, and approval notes. `GET/POST/PATCH/DELETE /api/change-requests`.
- **My Work tab** — personal dashboard for all roles — capacity, assigned
  assets, sign-off queue (canSignOff), payment alerts. `GET /api/me/dashboard`.
  CD approve/reject from sign-off queue with rejection note back to REVISION.
- **Email payment alerts** — Nodemailer digest via SMTP. Configure
  `SMTP_*` vars in `.env`. `POST /api/notifications/payment-alerts`. Trigger from
  Financial tab ("✉ Send alert email").
- **CSV exports** — Projects, capacity, AR. `GET /api/reports/*`.
- **Project Gantt timeline** — 16-week SVG view in project detail.
- **Kanban views** — Assets kanban board in assets.js.

### Sales performance & commissions
- **Sales Performance tab** — commission report — attainment %, net profit,
  commission per producer. `GET /api/sales-performance`.
- **CommissionTier** — global rate schedule (50/75/100/150%). Admin-editable.
- **SalesTarget** — quarterly targets per producer.
- **ProjectCost** — per-project cost lines (WARM_POOL / SUPPLIER / ADDITIONAL).
- **PersonTierRate** — per-person commission rate override per tier.
- **STAFF role + onboarding flow** — STAFF has My Work access; onboarding
  flow guides new staff without a linked Person record.

### Go-live & data ops
- **Production reset script** — `prisma/reset-for-production.js`. Deletes all
  transactional data in FK order, keeps Skills/Departments/JobTitles/CommissionTiers,
  creates admin account. Run once before go-live.
- **Airtable import** — `prisma/import-airtable.js`. Imports Accounts, Contacts,
  Leads from two Airtable bases (2024-2025 and 2026). Requires `AIRTABLE_PAT` env var.
- **Welcome email** — sent automatically on new joiner onboard (`POST /api/people/onboard`)
  and when admin creates a login (`POST /api/users`). HTML email with per-company
  branding: LPS=amber "Lorrypop Studio", PXL=teal "Popxical Lab". Uses `APP_URL`
  env var for the login link. Fire-and-forget — never blocks the API response.
- **Autocount reconciliation** — `GET /api/autocount/reconcile`. Compares every
  Pop OS AccountingDocument against live Autocount. Returns OK / AMOUNT_MISMATCH /
  STATUS_MISMATCH / BOTH_MISMATCH / NOT_FOUND per document. Triggered from Financial
  tab (⚖ Reconcile button).
- **Autocount sync year filter** — `syncDocuments()` only pulls current calendar
  year documents. Prevents historical data bloat.

### Notifications (Mattermost)
- **Mattermost bot client** — `src/mattermost/mattermost.service.ts`. One bot
  token (`MATTERMOST_URL`, `MATTERMOST_BOT_TOKEN`, `MATTERMOST_TEAM`) posts to
  channels (by URL name) and DMs users (found by login email or a username
  override). Feature is off if any env var is unset.
- **Notification rules** — `NotificationRule` / `NotificationTarget` models;
  ADMIN-only `/api/notification-rules`; Admin tab UI in
  `public/js/admin-notifications.js`. Events live in a code catalogue
  (`notification-events.ts`); per-event settings are stored as JSON
  (`options`) and normalised per event.
- **Scheduler** — 1-minute timer in `NotificationRulesService` (no new
  dependency). "Due" is decided from DB state (`lastRunAt`, last edit, 60-min
  grace), so it survives restarts and never double-sends a slot. Assumes one
  server process.
- **Scheduled event: `CAPACITY_WEEKLY`** — weekly capacity board. Scope is by
  the person's company, not the project's.
- **Triggered events: `LEAD_CREATED`, `LEAD_STATUS_CHANGED`** —
  `NotificationRulesService.emit()` is called fire-and-forget from
  `leads.service.ts`; it never throws.
- **WhatsApp retired** — `src/whatsapp/`, `whatsapp-web.js`, `qrcode-terminal`
  (and the Puppeteer / Chromium download they pulled in), the `WHATSAPP_*` and
  `PUPPETEER_EXECUTABLE_PATH` env vars and the linked-device session data were
  all removed once Mattermost had taken over lead announcements.

### Enterprise readiness
- **Audit Log** — `src/audit/`. Immutable event log for all key mutations.
  Admin tab (`public/js/admin.js`) with filters: year, resource, action, actor,
  date range, search. Expandable detail viewer shows full record state + field diff.
  Year picker defaults to current year; "All years" available for history.
