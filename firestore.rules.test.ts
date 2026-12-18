/**
 * Firestore Security Rules Emulator Test Suite
 *
 * Tests all 5 authorization personas against firestore.rules using the local
 * Firebase Firestore Emulator REST API (no extra test packages required):
 *   1. Anonymous visitor
 *   2. Signed-in non-admin user (no /admins/{uid} document)
 *   3. Inactive administrator (/admins/{uid} with active: false)
 *   4. Active editor (/admins/{uid} with active: true, role: 'editor')
 *   5. Active superadmin (/admins/{uid} with active: true, role: 'superadmin')
 *
 * Run locally with the Firebase CLI installed:
 *   npm run test:rules
 *   (executes: firebase emulators:exec --only firestore "npx tsx firestore.rules.test.ts")
 */

import firebaseConfig from './firebase-applet-config.json' with { type: 'json' };

const PROJECT_ID = firebaseConfig.projectId || 'demo-delm-dhiu';
const DATABASE_ID = '(default)';
const EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
const BASE_URL = `http://${EMULATOR_HOST}/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;
const COMMIT_URL = `http://${EMULATOR_HOST}/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents:commit`;
const CLEAR_URL = `http://${EMULATOR_HOST}/emulator/v1/projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents`;

interface Persona {
  label: string;
  token: string | null;
}

function makeEmulatorJwt(uid: string, email: string): string {
  const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(
    JSON.stringify({
      iss: `https://securetoken.google.com/${PROJECT_ID}`,
      aud: PROJECT_ID,
      auth_time: now,
      user_id: uid,
      sub: uid,
      iat: now,
      exp: now + 3600,
      email,
      email_verified: true,
      firebase: { sign_in_provider: 'password' },
    }),
  ).toString('base64url');
  return `${header}.${payload}.`;
}

const PERSONAS: Record<string, Persona> = {
  owner: { label: 'emulator-owner', token: 'owner' },
  anon: { label: 'anonymous visitor', token: null },
  nonAdmin: {
    label: 'signed-in non-admin',
    token: makeEmulatorJwt('regular-student-1', 'student@dhiu.in'),
  },
  inactiveAdmin: {
    label: 'inactive admin (active: false)',
    token: makeEmulatorJwt('inactive-editor-1', 'former.editor@dhiu.in'),
  },
  editor: {
    label: 'active editor',
    token: makeEmulatorJwt('editor-uid-1', 'editor@dhiu.in'),
  },
  superadmin: {
    label: 'active superadmin',
    token: makeEmulatorJwt('superadmin-uid-1', 'education.dhiu@gmail.com'),
  },
};

type FsValue =
  | { stringValue: string }
  | { integerValue: string }
  | { doubleValue: number }
  | { booleanValue: boolean }
  | { timestampValue: string }
  | { arrayValue: { values?: FsValue[] } }
  | { mapValue: { fields: Record<string, FsValue> } };

const str = (v: string): FsValue => ({ stringValue: v });
const int = (v: number): FsValue => ({ integerValue: String(v) });
const bool = (v: boolean): FsValue => ({ booleanValue: v });
const ts = (iso: string): FsValue => ({ timestampValue: iso });
const arr = (values: FsValue[]): FsValue => ({ arrayValue: { values } });
const map = (fields: Record<string, FsValue>): FsValue => ({ mapValue: { fields } });

const SEED_TS = '2026-01-15T10:00:00.000Z';

function headersFor(persona: Persona): Record<string, string> {
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (persona.token) {
    h.Authorization = `Bearer ${persona.token}`;
  }
  return h;
}

async function clearEmulator(): Promise<void> {
  const res = await fetch(CLEAR_URL, { method: 'DELETE' });
  if (!res.ok) {
    throw new Error(`Failed to clear Firestore emulator (${res.status}): ${await res.text()}`);
  }
}

async function seedDoc(docPath: string, fields: Record<string, FsValue>): Promise<void> {
  const res = await fetch(`${BASE_URL}/${docPath}`, {
    method: 'PATCH',
    headers: headersFor(PERSONAS.owner),
    body: JSON.stringify({ fields }),
  });
  if (!res.ok) {
    throw new Error(`Seed failed for ${docPath} (${res.status}): ${await res.text()}`);
  }
}

async function seedFixtures(): Promise<void> {
  await clearEmulator();

  // Admin accounts
  await seedDoc('admins/superadmin-uid-1', {
    uid: str('superadmin-uid-1'),
    email: str('education.dhiu@gmail.com'),
    name: str('Head of Department'),
    role: str('superadmin'),
    active: bool(true),
    mustChangePassword: bool(false),
    createdBy: str('system-bootstrap'),
    createdAt: ts(SEED_TS),
    updatedAt: ts(SEED_TS),
  });

  await seedDoc('admins/editor-uid-1', {
    uid: str('editor-uid-1'),
    email: str('editor@dhiu.in'),
    name: str('Department Editor'),
    role: str('editor'),
    active: bool(true),
    mustChangePassword: bool(false),
    createdBy: str('superadmin-uid-1'),
    createdAt: ts(SEED_TS),
    updatedAt: ts(SEED_TS),
  });

  await seedDoc('admins/inactive-editor-1', {
    uid: str('inactive-editor-1'),
    email: str('former.editor@dhiu.in'),
    name: str('Former Editor'),
    role: str('editor'),
    active: bool(false),
    mustChangePassword: bool(false),
    createdBy: str('superadmin-uid-1'),
    createdAt: ts(SEED_TS),
    updatedAt: ts(SEED_TS),
  });

  // Site Settings singleton
  await seedDoc('siteSettings/default', {
    departmentName: str('Department of Educational Leadership & Management'),
    departmentShortName: str('DELM'),
    universityName: str('Darul Huda Islamic University'),
    logo: str(''),
    tagline: str('Scholarly Educational Leadership'),
    contactEmail: str('education.dhiu@gmail.com'),
    phone: str('+91 494 2463155'),
    address: str('Chemmad, Tirurangadi, Malappuram, Kerala 676306'),
    mapLink: str('https://maps.google.com/?q=Darul+Huda+Islamic+University'),
    socialLinks: map({ website: str('https://dhiu.in') }),
    footerText: str('Department of Educational Leadership & Management, DHIU'),
    updatedAt: ts(SEED_TS),
  });

  // Published and draft Journal posts
  const basePostFields = {
    type: str('article'),
    author: str('Dr. Scholar'),
    date: str('2026-01-15'),
    coverImage: str(''),
    excerpt: str('An academic reflection on educational leadership.'),
    body: str('<p>Full scholarly body text for testing.</p>'),
    tags: arr([str('pedagogy')]),
    viewCount: int(5),
    createdAt: ts(SEED_TS),
    updatedAt: ts(SEED_TS),
  };

  await seedDoc('posts/published-post-1', {
    ...basePostFields,
    title: str('Published Journal Article'),
    slug: str('published-journal-article'),
    status: str('published'),
  });

  await seedDoc('posts/draft-post-1', {
    ...basePostFields,
    title: str('Unpublished Draft Article'),
    slug: str('unpublished-draft-article'),
    status: str('draft'),
  });

  // Published and draft Updates
  const baseUpdateFields = {
    kind: str('event'),
    date: str('2026-06-20'),
    location: str('DHIU Seminar Hall'),
    description: str('<p>Department seminar details.</p>'),
    link: str(''),
    viewCount: int(2),
    createdAt: ts(SEED_TS),
    updatedAt: ts(SEED_TS),
  };

  await seedDoc('updates/published-update-1', {
    ...baseUpdateFields,
    title: str('Annual Pedagogy Colloquium'),
    slug: str('annual-pedagogy-colloquium'),
    status: str('published'),
  });

  await seedDoc('updates/draft-update-1', {
    ...baseUpdateFields,
    title: str('Internal Draft Notice'),
    slug: str('internal-draft-notice'),
    status: str('draft'),
  });

  // Visible and hidden Faculty
  const baseFacultyFields = {
    designation: str('Assistant Professor'),
    qualifications: str('PhD in Education'),
    researchInterests: arr([str('Islamic Pedagogy')]),
    biography: str('<p>Academic biography.</p>'),
    photo: str(''),
    email: str('faculty@dhiu.in'),
    order: int(1),
    createdAt: ts(SEED_TS),
    updatedAt: ts(SEED_TS),
  };

  await seedDoc('faculty/visible-faculty-1', {
    ...baseFacultyFields,
    name: str('Dr. Visible Scholar'),
    slug: str('dr-visible-scholar'),
    visible: bool(true),
  });

  await seedDoc('faculty/hidden-faculty-1', {
    ...baseFacultyFields,
    name: str('Dr. Hidden Profile'),
    slug: str('dr-hidden-profile'),
    visible: bool(false),
  });

  // Gallery item
  await seedDoc('gallery/gallery-item-1', {
    title: str('Campus Courtyard'),
    caption: str('Main academic block'),
    image: str('https://example.edu/campus.jpg'),
    category: str('Campus'),
    order: int(1),
    createdAt: ts(SEED_TS),
    updatedAt: ts(SEED_TS),
  });

  // Existing contact message
  await seedDoc('messages/msg-1', {
    name: str('Prospective Student'),
    email: str('applicant@example.com'),
    subject: str('Programme Enquiry'),
    message: str('I would like details on the M.A. Educational Leadership admissions.'),
    status: str('unread'),
    createdAt: ts(SEED_TS),
  });

  // Existing audit log
  await seedDoc('auditLogs/log-1', {
    actorUid: str('superadmin-uid-1'),
    actorEmail: str('education.dhiu@gmail.com'),
    actorRole: str('superadmin'),
    action: str('sign_in'),
    resourceType: str('auth'),
    resourceId: str('superadmin-uid-1'),
    summary: str('Superadmin signed in'),
    createdAt: ts(SEED_TS),
  });
}

async function reqGet(persona: Persona, docPath: string): Promise<number> {
  const res = await fetch(`${BASE_URL}/${docPath}`, {
    method: 'GET',
    headers: headersFor(persona),
  });
  return res.status;
}

async function reqDelete(persona: Persona, docPath: string): Promise<number> {
  const res = await fetch(`${BASE_URL}/${docPath}`, {
    method: 'DELETE',
    headers: headersFor(persona),
  });
  return res.status;
}

async function reqCommitWrite(
  persona: Persona,
  docPath: string,
  fields: Record<string, FsValue>,
  options: {
    exists?: boolean;
    updateMask?: string[];
    serverTimestamps?: string[];
  } = {},
): Promise<number> {
  const fullName = `projects/${PROJECT_ID}/databases/${DATABASE_ID}/documents/${docPath}`;
  const write: Record<string, unknown> = {
    update: { name: fullName, fields },
  };
  if (typeof options.exists === 'boolean') {
    write.currentDocument = { exists: options.exists };
  }
  if (options.updateMask && options.updateMask.length > 0) {
    write.updateMask = { fieldPaths: options.updateMask };
  }
  if (options.serverTimestamps && options.serverTimestamps.length > 0) {
    write.updateTransforms = options.serverTimestamps.map((fieldPath) => ({
      fieldPath,
      setToServerValue: 'REQUEST_TIME',
    }));
  }

  const res = await fetch(COMMIT_URL, {
    method: 'POST',
    headers: headersFor(persona),
    body: JSON.stringify({ writes: [write] }),
  });
  return res.status;
}

interface TestResult {
  name: string;
  passed: boolean;
  detail: string;
}

const results: TestResult[] = [];

async function expectAllow(name: string, fn: () => Promise<number>): Promise<void> {
  const status = await fn();
  const passed = status >= 200 && status < 300;
  results.push({ name, passed, detail: passed ? `ALLOW (${status})` : `Expected ALLOW, got ${status}` });
}

async function expectDeny(name: string, fn: () => Promise<number>): Promise<void> {
  const status = await fn();
  const passed = status === 403;
  results.push({ name, passed, detail: passed ? 'DENY (403)' : `Expected DENY (403), got ${status}` });
}

async function runSuite(): Promise<void> {
  await seedFixtures();

  // --- 1. Anonymous visitor ---
  await expectAllow('Anon can read siteSettings/default', () =>
    reqGet(PERSONAS.anon, 'siteSettings/default'),
  );
  await expectAllow('Anon can read published journal post', () =>
    reqGet(PERSONAS.anon, 'posts/published-post-1'),
  );
  await expectDeny('Anon CANNOT read draft journal post', () =>
    reqGet(PERSONAS.anon, 'posts/draft-post-1'),
  );
  await expectAllow('Anon can read published update', () =>
    reqGet(PERSONAS.anon, 'updates/published-update-1'),
  );
  await expectDeny('Anon CANNOT read draft update', () =>
    reqGet(PERSONAS.anon, 'updates/draft-update-1'),
  );
  await expectAllow('Anon can read visible faculty profile', () =>
    reqGet(PERSONAS.anon, 'faculty/visible-faculty-1'),
  );
  await expectDeny('Anon CANNOT read hidden faculty profile', () =>
    reqGet(PERSONAS.anon, 'faculty/hidden-faculty-1'),
  );
  await expectDeny('Anon CANNOT read contact messages', () =>
    reqGet(PERSONAS.anon, 'messages/msg-1'),
  );
  await expectDeny('Anon CANNOT read admins collection', () =>
    reqGet(PERSONAS.anon, 'admins/superadmin-uid-1'),
  );
  await expectDeny('Anon CANNOT read auditLogs', () =>
    reqGet(PERSONAS.anon, 'auditLogs/log-1'),
  );
  await expectAllow('Anon can create valid unread contact message', () =>
    reqCommitWrite(
      PERSONAS.anon,
      'messages/anon-msg-1',
      {
        name: str('Visitor Name'),
        email: str('visitor@example.com'),
        subject: str('Admissions Question'),
        message: str('Please share the academic calendar for the upcoming semester.'),
        status: str('unread'),
      },
      { exists: false, serverTimestamps: ['createdAt'] },
    ),
  );
  await expectDeny('Anon CANNOT create contact message with pre-set status=read', () =>
    reqCommitWrite(
      PERSONAS.anon,
      'messages/anon-msg-bad-status',
      {
        name: str('Visitor Name'),
        email: str('visitor@example.com'),
        subject: str('Tampered Status'),
        message: str('Trying to bypass initial unread status requirement.'),
        status: str('read'),
      },
      { exists: false, serverTimestamps: ['createdAt'] },
    ),
  );
  await expectDeny('Anon CANNOT inject shadow fields into contact message', () =>
    reqCommitWrite(
      PERSONAS.anon,
      'messages/anon-msg-shadow',
      {
        name: str('Visitor Name'),
        email: str('visitor@example.com'),
        subject: str('Shadow Field'),
        message: str('Attempting to write an undeclared field to Firestore.'),
        status: str('unread'),
        injectedAdminFlag: bool(true),
      },
      { exists: false, serverTimestamps: ['createdAt'] },
    ),
  );
  await expectAllow('Anon can increment published post viewCount by +1', () =>
    reqCommitWrite(
      PERSONAS.anon,
      'posts/published-post-1',
      { viewCount: int(6) },
      { exists: true, updateMask: ['viewCount'] },
    ),
  );
  await expectDeny('Anon CANNOT increment published post viewCount by +5', () =>
    reqCommitWrite(
      PERSONAS.anon,
      'posts/published-post-1',
      { viewCount: int(11) },
      { exists: true, updateMask: ['viewCount'] },
    ),
  );
  await expectDeny('Anon CANNOT modify published post title alongside viewCount', () =>
    reqCommitWrite(
      PERSONAS.anon,
      'posts/published-post-1',
      { viewCount: int(7), title: str('Defaced Title') },
      { exists: true, updateMask: ['viewCount', 'title'] },
    ),
  );
  await expectDeny('Anon CANNOT increment draft post viewCount', () =>
    reqCommitWrite(
      PERSONAS.anon,
      'posts/draft-post-1',
      { viewCount: int(6) },
      { exists: true, updateMask: ['viewCount'] },
    ),
  );

  // --- 2. Signed-in non-admin user ---
  await expectDeny('Signed-in non-admin CANNOT read drafts', () =>
    reqGet(PERSONAS.nonAdmin, 'posts/draft-post-1'),
  );
  await expectDeny('Signed-in non-admin CANNOT read messages', () =>
    reqGet(PERSONAS.nonAdmin, 'messages/msg-1'),
  );
  await expectDeny('Signed-in non-admin CANNOT self-register as superadmin', () =>
    reqCommitWrite(
      PERSONAS.nonAdmin,
      'admins/regular-student-1',
      {
        uid: str('regular-student-1'),
        email: str('student@dhiu.in'),
        name: str('Escalation Attempt'),
        role: str('superadmin'),
        active: bool(true),
        mustChangePassword: bool(false),
        createdBy: str('self'),
      },
      { exists: false, serverTimestamps: ['createdAt'] },
    ),
  );

  // --- 3. Inactive administrator (active: false) ---
  await expectDeny('Inactive admin CANNOT read draft posts', () =>
    reqGet(PERSONAS.inactiveAdmin, 'posts/draft-post-1'),
  );
  await expectDeny('Inactive admin CANNOT read contact messages', () =>
    reqGet(PERSONAS.inactiveAdmin, 'messages/msg-1'),
  );
  await expectDeny('Inactive admin CANNOT update gallery items', () =>
    reqCommitWrite(
      PERSONAS.inactiveAdmin,
      'gallery/gallery-item-1',
      { title: str('Revoked Edit Attempt') },
      { exists: true, updateMask: ['title', 'updatedAt'], serverTimestamps: ['updatedAt'] },
    ),
  );
  await expectDeny('Inactive admin CANNOT reactivate own admin document', () =>
    reqCommitWrite(
      PERSONAS.inactiveAdmin,
      'admins/inactive-editor-1',
      { active: bool(true) },
      { exists: true, updateMask: ['active', 'updatedAt'], serverTimestamps: ['updatedAt'] },
    ),
  );

  // --- 4. Active Editor ---
  await expectAllow('Editor can read draft posts', () =>
    reqGet(PERSONAS.editor, 'posts/draft-post-1'),
  );
  await expectAllow('Editor can read hidden faculty profiles', () =>
    reqGet(PERSONAS.editor, 'faculty/hidden-faculty-1'),
  );
  await expectAllow('Editor can read contact messages', () =>
    reqGet(PERSONAS.editor, 'messages/msg-1'),
  );
  await expectAllow('Editor can mark contact message as read', () =>
    reqCommitWrite(
      PERSONAS.editor,
      'messages/msg-1',
      { status: str('read') },
      { exists: true, updateMask: ['status'] },
    ),
  );
  await expectDeny('Editor CANNOT tamper with message sender body', () =>
    reqCommitWrite(
      PERSONAS.editor,
      'messages/msg-1',
      { status: str('read'), message: str('Altered message text by editor') },
      { exists: true, updateMask: ['status', 'message'] },
    ),
  );
  await expectAllow('Editor can create a new journal post', () =>
    reqCommitWrite(
      PERSONAS.editor,
      'posts/editor-new-post',
      {
        title: str('Pedagogical Reflections'),
        slug: str('pedagogical-reflections'),
        type: str('article'),
        author: str('Department Editor'),
        date: str('2026-02-01'),
        coverImage: str(''),
        excerpt: str('Short scholarly abstract for the new article.'),
        body: str('<p>Scholarly article content.</p>'),
        status: str('draft'),
        tags: arr([str('education')]),
      },
      { exists: false, serverTimestamps: ['createdAt', 'updatedAt'] },
    ),
  );
  await expectDeny('Editor CANNOT edit siteSettings/default', () =>
    reqCommitWrite(
      PERSONAS.editor,
      'siteSettings/default',
      { tagline: str('Unauthorized Site Change') },
      { exists: true, updateMask: ['tagline', 'updatedAt'], serverTimestamps: ['updatedAt'] },
    ),
  );
  await expectDeny('Editor CANNOT read other admin records', () =>
    reqGet(PERSONAS.editor, 'admins/superadmin-uid-1'),
  );
  await expectAllow('Editor can read own admin document', () =>
    reqGet(PERSONAS.editor, 'admins/editor-uid-1'),
  );
  await expectDeny('Editor CANNOT elevate own role to superadmin', () =>
    reqCommitWrite(
      PERSONAS.editor,
      'admins/editor-uid-1',
      { role: str('superadmin') },
      { exists: true, updateMask: ['role', 'updatedAt'], serverTimestamps: ['updatedAt'] },
    ),
  );
  await expectDeny('Editor CANNOT read auditLogs', () =>
    reqGet(PERSONAS.editor, 'auditLogs/log-1'),
  );
  await expectAllow('Editor can write own auditLog entry', () =>
    reqCommitWrite(
      PERSONAS.editor,
      'auditLogs/editor-log-1',
      {
        actorUid: str('editor-uid-1'),
        actorEmail: str('editor@dhiu.in'),
        actorRole: str('editor'),
        action: str('create'),
        resourceType: str('post'),
        resourceId: str('editor-new-post'),
        summary: str('Created draft post'),
      },
      { exists: false, serverTimestamps: ['createdAt'] },
    ),
  );
  await expectDeny('Editor CANNOT forge auditLog with another actorUid', () =>
    reqCommitWrite(
      PERSONAS.editor,
      'auditLogs/forged-log-1',
      {
        actorUid: str('superadmin-uid-1'),
        actorEmail: str('education.dhiu@gmail.com'),
        actorRole: str('superadmin'),
        action: str('delete'),
        resourceType: str('post'),
        resourceId: str('published-post-1'),
        summary: str('Forged attribution'),
      },
      { exists: false, serverTimestamps: ['createdAt'] },
    ),
  );

  // --- 5. Active Superadmin ---
  await expectAllow('Superadmin can update siteSettings/default', () =>
    reqCommitWrite(
      PERSONAS.superadmin,
      'siteSettings/default',
      { tagline: str('Updated Scholarly Tagline') },
      { exists: true, updateMask: ['tagline', 'updatedAt'], serverTimestamps: ['updatedAt'] },
    ),
  );
  await expectDeny('Superadmin CANNOT delete siteSettings/default', () =>
    reqDelete(PERSONAS.superadmin, 'siteSettings/default'),
  );
  await expectAllow('Superadmin can read auditLogs', () =>
    reqGet(PERSONAS.superadmin, 'auditLogs/log-1'),
  );
  await expectDeny('Superadmin CANNOT delete immutable auditLogs', () =>
    reqDelete(PERSONAS.superadmin, 'auditLogs/log-1'),
  );
  await expectAllow('Superadmin can create a new editor admin record', () =>
    reqCommitWrite(
      PERSONAS.superadmin,
      'admins/new-editor-uid',
      {
        uid: str('new-editor-uid'),
        email: str('assistant.editor@dhiu.in'),
        name: str('Assistant Editor'),
        role: str('editor'),
        active: bool(true),
        mustChangePassword: bool(true),
        createdBy: str('superadmin-uid-1'),
      },
      { exists: false, serverTimestamps: ['createdAt', 'updatedAt'] },
    ),
  );
  await expectDeny('Superadmin CANNOT demote or disable own account', () =>
    reqCommitWrite(
      PERSONAS.superadmin,
      'admins/superadmin-uid-1',
      { active: bool(false) },
      { exists: true, updateMask: ['active', 'updatedAt'], serverTimestamps: ['updatedAt'] },
    ),
  );
  await expectDeny('Superadmin CANNOT delete own admin document', () =>
    reqDelete(PERSONAS.superadmin, 'admins/superadmin-uid-1'),
  );
  await expectAllow('Superadmin can remove another admin document', () =>
    reqDelete(PERSONAS.superadmin, 'admins/new-editor-uid'),
  );
  await expectAllow('Editor can create or update a department page document', () =>
    reqCommitWrite(
      PERSONAS.editor,
      'pages/about',
      {
        slug: str('about'),
        eyebrow: str('About DELM'),
        title: str('Cultivating Ethical Pedagogy'),
        subtitle: str('Department overview'),
        heroImage: str('/src/assets/images/dhiu_courtyard_study_1795841017150.jpg'),
        heroAlt: str('Study courtyard'),
        body: str('<p>Scholarly overview</p>'),
        items: { arrayValue: { values: [] } },
        ctaLabel: str('Faculty'),
        ctaHref: str('/faculty'),
        seoDescription: str('About DELM DHIU'),
        status: str('published'),
      },
      { exists: false, serverTimestamps: ['updatedAt'] },
    ),
  );
  await expectDeny('Anonymous visitor CANNOT write to /pages', () =>
    reqCommitWrite(
      PERSONAS.anon,
      'pages/about',
      {
        slug: str('about'),
        title: str('Tampered'),
        status: str('published'),
      },
      { exists: false, serverTimestamps: ['updatedAt'] },
    ),
  );

  const failed = results.filter((r) => !r.passed);
  for (const r of results) {
    console.log(`${r.passed ? 'PASS' : 'FAIL'} | ${r.name} -> ${r.detail}`);
  }
  console.log(`\nSummary: ${results.length - failed.length}/${results.length} security rule assertions passed.`);
  if (failed.length > 0) {
    process.exitCode = 1;
  }
}

runSuite().catch((err) => {
  console.error('Firestore rules test suite failed to execute:', err);
  process.exitCode = 1;
});
