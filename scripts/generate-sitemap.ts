import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import firebaseConfig from '../firebase-applet-config.json' with { type: 'json' };
import { SEED_FACULTY, SEED_POSTS, SEED_UPDATES } from '../src/lib/firebase/seedData';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, '..');

const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
const SITE_URL = (
  process.env.SITE_URL ||
  (vercelUrl ? `https://${vercelUrl.replace(/^https?:\/\//, '')}` : '') ||
  `https://${firebaseConfig.authDomain.replace('.firebaseapp.com', '.web.app')}`
).replace(/\/+$/, '');

interface SitemapEntry {
  loc: string;
  lastmod?: string;
  changefreq: 'daily' | 'weekly' | 'monthly';
  priority: string;
}

interface FirestoreField {
  stringValue?: string;
  booleanValue?: boolean;
}

interface FirestoreDoc {
  name?: string;
  fields?: Record<string, FirestoreField>;
  updateTime?: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function fetchCollectionDocs(collectionName: string): Promise<FirestoreDoc[] | null> {
  const { projectId, firestoreDatabaseId, apiKey } = firebaseConfig;
  const dbId = encodeURIComponent(firestoreDatabaseId || '(default)');
  const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${dbId}/documents/${encodeURIComponent(collectionName)}?pageSize=200&key=${encodeURIComponent(apiKey)}`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return null;
    const json = (await res.json()) as { documents?: FirestoreDoc[] };
    return Array.isArray(json.documents) ? json.documents : [];
  } catch {
    return null;
  }
}

function extractDate(doc: FirestoreDoc, fallbackIso?: string): string {
  const dateField = doc.fields?.date?.stringValue;
  if (dateField && /^\d{4}-\d{2}-\d{2}$/.test(dateField)) return dateField;
  if (doc.updateTime) return doc.updateTime.slice(0, 10);
  return fallbackIso || new Date().toISOString().slice(0, 10);
}

async function buildSitemap() {
  const today = new Date().toISOString().slice(0, 10);
  const entries: SitemapEntry[] = [
    { loc: `${SITE_URL}/`, lastmod: today, changefreq: 'weekly', priority: '1.0' },
    { loc: `${SITE_URL}/about`, lastmod: today, changefreq: 'monthly', priority: '0.9' },
    { loc: `${SITE_URL}/vision-mission`, lastmod: today, changefreq: 'monthly', priority: '0.85' },
    { loc: `${SITE_URL}/programs`, lastmod: today, changefreq: 'monthly', priority: '0.9' },
    { loc: `${SITE_URL}/research`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/updates`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/journal`, lastmod: today, changefreq: 'weekly', priority: '0.9' },
    { loc: `${SITE_URL}/faculty`, lastmod: today, changefreq: 'monthly', priority: '0.85' },
    { loc: `${SITE_URL}/gallery`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
    { loc: `${SITE_URL}/contact`, lastmod: today, changefreq: 'monthly', priority: '0.8' },
  ];

  // 1. Published Journal posts
  const livePosts = await fetchCollectionDocs('posts');
  if (livePosts && livePosts.length > 0) {
    for (const doc of livePosts) {
      const status = doc.fields?.status?.stringValue;
      const slug = doc.fields?.slug?.stringValue;
      if (status === 'published' && slug) {
        entries.push({
          loc: `${SITE_URL}/journal/${encodeURIComponent(slug)}`,
          lastmod: extractDate(doc, today),
          changefreq: 'monthly',
          priority: '0.8',
        });
      }
    }
  } else {
    for (const item of SEED_POSTS) {
      if (item.data.status === 'published') {
        entries.push({
          loc: `${SITE_URL}/journal/${encodeURIComponent(item.data.slug)}`,
          lastmod: item.data.date || today,
          changefreq: 'monthly',
          priority: '0.8',
        });
      }
    }
  }

  // 2. Published Updates (Events & Announcements)
  const liveUpdates = await fetchCollectionDocs('updates');
  if (liveUpdates && liveUpdates.length > 0) {
    for (const doc of liveUpdates) {
      const status = doc.fields?.status?.stringValue;
      const slug = doc.fields?.slug?.stringValue;
      if (status === 'published' && slug) {
        entries.push({
          loc: `${SITE_URL}/updates/${encodeURIComponent(slug)}`,
          lastmod: extractDate(doc, today),
          changefreq: 'weekly',
          priority: '0.75',
        });
      }
    }
  } else {
    for (const item of SEED_UPDATES) {
      if (item.data.status === 'published') {
        entries.push({
          loc: `${SITE_URL}/updates/${encodeURIComponent(item.data.slug)}`,
          lastmod: item.data.date || today,
          changefreq: 'weekly',
          priority: '0.75',
        });
      }
    }
  }

  // 3. Visible Faculty profiles
  const liveFaculty = await fetchCollectionDocs('faculty');
  if (liveFaculty && liveFaculty.length > 0) {
    for (const doc of liveFaculty) {
      const visible = doc.fields?.visible?.booleanValue;
      const slug = doc.fields?.slug?.stringValue;
      if (visible === true && slug) {
        entries.push({
          loc: `${SITE_URL}/faculty/${encodeURIComponent(slug)}`,
          lastmod: extractDate(doc, today),
          changefreq: 'monthly',
          priority: '0.75',
        });
      }
    }
  } else {
    for (const item of SEED_FACULTY) {
      if (item.data.visible) {
        entries.push({
          loc: `${SITE_URL}/faculty/${encodeURIComponent(item.data.slug)}`,
          lastmod: today,
          changefreq: 'monthly',
          priority: '0.75',
        });
      }
    }
  }

  // Strictly exclude any /admin path defensively
  const filtered = entries.filter((entry) => !entry.loc.includes('/admin'));

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...filtered.map(
      (entry) =>
        `  <url>\n    <loc>${escapeXml(entry.loc)}</loc>\n    <lastmod>${escapeXml(entry.lastmod || today)}</lastmod>\n    <changefreq>${entry.changefreq}</changefreq>\n    <priority>${entry.priority}</priority>\n  </url>`,
    ),
    '</urlset>',
    '',
  ].join('\n');

  const outPath = path.join(projectRoot, 'public', 'sitemap.xml');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, xml, 'utf8');
  console.log(`Generated ${outPath} with ${filtered.length} public URLs (${SITE_URL}).`);
}

void buildSitemap();
