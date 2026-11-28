# Department of Educational Leadership & Management — Darul Huda Islamic University

Official web platform and content management system for the **Department of Educational Leadership & Management (DELM)**, **Darul Huda Islamic University**, Chemmad, Tirurangadi, Malappuram, Kerala, India.

Every public section, article, event, announcement, gallery photograph, faculty profile, navigation item, and site metadata field is managed in Cloud Firestore through the built-in `/admin` dashboard.

---

## Architecture Overview

- **Frontend**: React 19, Vite 8, TypeScript, React Router v7, Tailwind CSS v4.
- **Backend & Database**: Pure client-side Firebase (`Firebase Authentication`, `Cloud Firestore`, `Firebase Storage`). No Cloud Functions, external API servers, or additional backend secrets are required.
- **Role-Based Access Control (RBAC)**: Administrator roles live exclusively in Firestore at `/admins/{uid}` (`role: "superadmin" | "editor"`, `active: true | false`) and are enforced server-side by `firestore.rules` and `storage.rules`.
- **Caching & Offline Support**: Persistent multi-tab IndexedDB Firestore caching (`persistentLocalCache`) paired with a single-instance `PublicDataProvider` context across the SPA session.
- **Security Hardening**: DOMPurify HTML sanitization on both save and render, strict URL scheme validation (`http:`, `https:`, `mailto:`, `tel:`, relative paths), strict Content-Security-Policy & security headers in `firebase.json`, immutable audit logs, and least-privilege Firestore/Storage rules.

### Folder Structure

```text
├── firebase-applet-config.json   # Public Firebase Web SDK configuration
├── firebase.json                 # Firebase Hosting headers, SPA rewrites, Firestore & Storage config
├── firestore.rules               # Cloud Firestore security & schema validation rules
├── firestore.indexes.json        # Composite Firestore indexes
├── firestore.rules.test.ts       # Executable Firestore Emulator RBAC test suite
├── storage.rules                 # Firebase Storage upload type, size & admin rules
├── public/
│   ├── robots.txt                # Search engine crawl rules (disallows /admin)
│   └── sitemap.xml               # Generated public URL sitemap
├── scripts/
│   └── generate-sitemap.ts       # Sitemap builder (reads live published Firestore docs)
└── src/
    ├── admin/                    # Lazy-loaded Admin CMS dashboard, editors & Admin Guide
    ├── components/               # Reusable scholarly UI kit, layout & homepage sections
    ├── hooks/                    # Shared PublicDataContext, SEO head hook, data hooks
    ├── lib/                      # Firebase config, seed data, DOMPurify & URL utilities
    ├── pages/                    # Public routes (Home, Updates, Journal, Faculty, 404)
    ├── services/                 # Typed Firestore CRUD & validation layer
    └── types/                    # Domain TypeScript interfaces
```

---

## Firestore Collections

| Collection | Access Pattern | Purpose |
| :--- | :--- | :--- |
| `siteSettings/default` | Public read; **superadmin** write | Department identity, logo, navigation, announcement banner, SEO defaults, maintenance mode |
| `homeContent/default` | Public read; **editor & superadmin** write | All homepage sections (Hero, About, Pillars, Pull Quote, Spotlight, Intros, Contact, ordering & visibility) |
| `posts/{postId}` | Public read if `status == "published"`; public `+1` `viewCount` only; **admin** CRUD | Journal articles, research notes, interviews, and student voices |
| `updates/{updateId}` | Public read if `status == "published"`; public `+1` `viewCount` only; **admin** CRUD | Academic events and official departmental announcements |
| `faculty/{facultyId}` | Public read if `visible == true`; **admin** CRUD | Faculty profiles, qualifications, teaching areas, publications, and portrait framing |
| `gallery/{itemId}` | Public read; **admin** CRUD | Campus life photographs, captions, categories, and ordering |
| `messages/{messageId}` | Public create (`status == "unread"` only); **admin** read/status update/delete | Contact form enquiries |
| `admins/{uid}` | Self read; **superadmin** full management (cannot demote/disable/delete self) | Admin directory and active RBAC authorization source of truth |
| `auditLogs/{logId}` | **Admin** create (own UID); **superadmin** read; immutable (no update/delete) | Administrative activity log |

---

## Environment Variables

No `.env` file is required to run or deploy the web application. Firebase public Web SDK configuration is already stored in `firebase-applet-config.json`.

Only one optional build-time variable exists:
- `SITE_URL`: Custom canonical origin used when running `npm run generate:sitemap` (defaults to the Firebase Hosting `*.web.app` domain).

---

## Local Development & Verification Commands

```bash
# Install dependencies
npm install

# Start the local development server on http://localhost:3000
npm run dev

# Type-check the entire codebase
npm run lint

# Lint Firestore security rules
npm run lint:rules

# Regenerate public/sitemap.xml from live published Firestore content
SITE_URL=https://your-domain.edu npm run generate:sitemap

# Build production bundle to dist/
npm run build

# Run the Firestore security rules test suite against the local emulator
npm run test:rules
```

### Running a Local Lighthouse Audit

```bash
npm run build && npm run preview -- --port 4173
# In a second terminal:
npx lighthouse http://localhost:4173 --view
```

---

## Deployment Guide (Vercel)

This application is pre-configured for zero-config deployment on **Vercel** via `vercel.json` (Vite build preset, SPA client-side routing rewrites for `/journal/*`, `/updates/*`, `/faculty/*`, and `/admin/*`, strict security headers, immutable asset caching, and `X-Robots-Tag: noindex` for `/admin`).

1. **Import the repository in Vercel** (or run `npx vercel` from the project root):
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Environment Variables**: None required (`firebase-applet-config.json` is already bundled). Optional `VITE_FIREBASE_*` variables are supported if you ever point a deployment to a different Firebase project.
2. **Authorize your Vercel domain in Firebase Authentication**:
   - Open [Firebase Console](https://console.firebase.google.com/) -> project **`zinc-stage-pn2tx`** -> **Authentication -> Settings -> Authorized domains**.
   - Click **Add domain** and add your Vercel hostname (e.g., `your-project.vercel.app` and any custom domain such as `education.dhiu.in`) so Google Sign-In and password reset flows work on Vercel.
3. **Keep Firebase Rules Deployed**:
   - Vercel hosts the static frontend while Firebase continues to power Authentication, Firestore, and Storage. Whenever you modify `firestore.rules`, `firestore.indexes.json`, or `storage.rules`, deploy them with `npx firebase-tools deploy --only firestore,storage --project zinc-stage-pn2tx`.

---

## Deployment Guide (Firebase Hosting)

**Alternative:** You can also deploy the frontend directly on Firebase Hosting using `firebase.json`.

### 1. One-Time Firebase Console Setup

1. Open the [Firebase Console](https://console.firebase.google.com/) and select project **`zinc-stage-pn2tx`**.
2. Go to **Authentication -> Sign-in method** and ensure **Email/Password** is enabled.
3. Go to **Authentication -> Users -> Add user** and create the primary superadmin account (`education.dhiu@gmail.com`) with a strong initial password. Copy the generated **User UID**.
4. Go to **Firestore Database** -> select database **`ai-studio-80e9a7f7-d88b-4f5e-804e-8c8a652b3c8d`** -> create a document at `admins/<USER_UID>` with fields:
   - `uid`: `"<USER_UID>"` (string)
   - `email`: `"education.dhiu@gmail.com"` (string)
   - `name`: `"Head of Department"` (string)
   - `role`: `"superadmin"` (string)
   - `active`: `true` (boolean)
   - `mustChangePassword`: `true` (boolean)
   - `createdBy`: `"console-setup"` (string)
   - `createdAt`: `<current server timestamp>` (timestamp)
   - `updatedAt`: `<current server timestamp>` (timestamp)
5. Go to **Storage -> Rules**, paste the contents of `storage.rules`, and click **Publish** (or deploy via Firebase CLI below).

### 2. Deploy Rules, Indexes, Sitemap & Hosting

```bash
# Authenticate with Firebase CLI
npx firebase-tools login

# Regenerate sitemap with your production domain
SITE_URL=https://education.dhiu.in npm run generate:sitemap

# Build the optimized production bundle
npm run build

# Deploy Hosting, Firestore rules/indexes, and Storage rules
npx firebase-tools deploy --project zinc-stage-pn2tx
```

### 3. Connecting a Custom Domain

1. In Firebase Console -> **Hosting -> Add custom domain**, enter your department domain (e.g., `education.dhiu.in`).
2. Add the requested DNS TXT verification and A records at your university DNS registrar.
3. Firebase automatically provisions and renews the SSL/TLS certificate. Once active, re-run `SITE_URL=https://education.dhiu.in npm run generate:sitemap` and redeploy Hosting.

---

## Managing Administrators

Built-in instructions for daily editors are also available inside the dashboard at **`/admin/guide`**.

1. **Add an Editor or Superadmin**:
   - Create the staff member's login in **Firebase Console -> Authentication -> Users -> Add user** and copy their **UID**.
   - Sign in as a superadmin at `/admin/admins`, enter the UID, email, display name, and role (`Editor` or `Superadmin`), and save.
   - Optionally send them a password reset email directly from `/admin/admins` so they choose their own private password.
2. **Revoke Access Immediately**:
   - In `/admin/admins`, toggle the administrator to **Inactive** (`active: false`) or remove their record. Firestore and Storage rules block all admin reads and writes immediately on the next request.

---

## Optional Production Hardening

### Firebase App Check (Recommended)
To protect Firestore reads, view counts, and the public contact form against automated abuse:
1. Enable **App Check** in Firebase Console and register a **reCAPTCHA Enterprise** or **reCAPTCHA v3** site key for your web app.
2. Add `"recaptchaSiteKey": "YOUR_SITE_KEY"` to `firebase-applet-config.json` and initialize `initializeAppCheck(app, { provider: new ReCaptchaV3Provider(config.recaptchaSiteKey), isTokenAutoRefreshEnabled: true })` in `src/lib/firebase/config.ts`.
3. Monitor metrics in Firebase Console before switching Firestore and Storage App Check enforcement to **Enforced**.

### Multi-Factor Authentication (2FA) for Superadmins
1. Upgrade Firebase Authentication to **Firebase Authentication with Identity Platform** in Firebase Console.
2. Enable **TOTP (Authenticator App)** or **SMS** multi-factor authentication under **Authentication -> Settings -> Multi-factor authentication** and require superadmin accounts to enroll a second factor.

---

## Scheduled Firestore Backups & Restore

Configure automated weekly exports using Google Cloud Scheduler and a dedicated Cloud Storage backup bucket (Blaze plan):

```bash
# 1. Create a regional backup bucket (one-time)
gsutil mb -l asia-south1 gs://zinc-stage-pn2tx-firestore-backups

# 2. Run a manual export of the department database
gcloud firestore export gs://zinc-stage-pn2tx-firestore-backups/manual-$(date +%F) \
  --project=zinc-stage-pn2tx \
  --database=ai-studio-80e9a7f7-d88b-4f5e-804e-8c8a652b3c8d

# 3. Restore from a specific export folder if needed
gcloud firestore import gs://zinc-stage-pn2tx-firestore-backups/<EXPORT_FOLDER> \
  --project=zinc-stage-pn2tx \
  --database=ai-studio-80e9a7f7-d88b-4f5e-804e-8c8a652b3c8d
```

To automate backups weekly, create a **Cloud Firestore Backup Schedule** directly in Google Cloud Console under **Firestore -> Disaster Recovery -> Backup schedules** (e.g., weekly retention for 8–14 weeks).

---

## SEO & Search Engine Discoverability

- Every public route dynamically sets unique `<title>`, `<meta name="description">`, `<link rel="canonical">`, Open Graph, Twitter Card, and Schema.org JSON-LD (`EducationalOrganization`, `ScholarlyArticle`, `Person`, `Event`, and `BreadcrumbList`).
- `index.html` includes baseline Open Graph, Twitter, and `EducationalOrganization` JSON-LD for immediate static discovery, `public/robots.txt` blocks `/admin`, and `public/sitemap.xml` lists all published public routes.
- Modern search engines (Googlebot, Bingbot) execute JavaScript and index SPA metadata cleanly. If per-article social link previews on non-JS link scrapers (such as WhatsApp or X/Twitter) are later desired, add a lightweight build-time prerender step or Cloud Run dynamic meta renderer without changing the Firestore data model.
