#!/usr/bin/env node
/**
 * Pull published notes from Supabase into src/data/notes.live.json so the
 * static Astro build can render them. Falls back to the committed seed file
 * when Supabase is not configured.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = resolve(root, 'src/data/notes.live.json');

function loadEnvFile(file) {
  if (!existsSync(file)) return {};
  const values = {};
  for (const line of readFileSync(file, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (!match) continue;
    values[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
  return values;
}

const fileEnv = {
  ...loadEnvFile(resolve(root, '.env')),
  ...loadEnvFile(resolve(root, '.env.local')),
};

const url = process.env.PUBLIC_SUPABASE_URL ?? fileEnv.PUBLIC_SUPABASE_URL;
const key = process.env.PUBLIC_SUPABASE_ANON_KEY ?? fileEnv.PUBLIC_SUPABASE_ANON_KEY;

const stub = { tags: [], notes: [] };

function write(payload) {
  writeFileSync(output, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
}

function stripTags(value) {
  return value.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function decodeEntities(value) {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ');
}

function normalizeHeadings(html) {
  const entries = [];
  const used = new Map();
  const output = html.replace(/<h([23])([^>]*)>([\s\S]*?)<\/h\1>/gi, (full, level, attrs, inner) => {
    const text = decodeEntities(stripTags(inner));
    let nextAttrs = attrs;
    let id = (attrs.match(/id="([^"]+)"/i) || [])[1];

    if (!id) {
      const base = slugify(text) || `section-${entries.length + 1}`;
      const seen = used.get(base) ?? 0;
      used.set(base, seen + 1);
      id = seen ? `${base}-${seen + 1}` : base;
      nextAttrs = `${attrs} id="${id}"`;
    }

    entries.push({ id, text });
    return `<h${level}${nextAttrs}>${inner}</h${level}>`;
  });

  return { html: output, toc: entries };
}

function slugify(value) {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

async function main() {
  if (!url || !key) {
    console.log('Supabase env not set — using the committed seed notes.');
    write(stub);
    return;
  }

  const endpoint = `${url.replace(/\/$/, '')}/rest/v1/notes?status=eq.published&select=slug,language,title,excerpt,content_html,content_md,reading_minutes,published_at,created_at,note_tags(tag:tags(slug,name_en,name_ro))&order=published_at.desc`;

  const response = await fetch(endpoint, {
    headers: { apikey: key, Authorization: `Bearer ${key}` },
  });

  if (!response.ok) {
    console.warn(`Supabase returned ${response.status}; using the seed notes instead.`);
    write(stub);
    return;
  }

  const rows = await response.json();
  const tagMap = new Map();

  const notes = rows.map((row) => {
    const tags = (row.note_tags ?? [])
      .map((entry) => entry.tag)
      .filter(Boolean)
      .map((tag) => {
        tagMap.set(tag.slug, tag);
        return tag.slug;
      });

    const date = (row.published_at ?? row.created_at ?? new Date().toISOString()).slice(0, 10);
    const normalized = normalizeHeadings(row.content_html ?? '');

    return {
      slug: row.slug,
      lang: row.language,
      title: row.title,
      description: row.excerpt ?? '',
      date,
      readingMinutes: row.reading_minutes ?? 1,
      tags,
      toc: normalized.toc,
      contentHtml: normalized.html,
    };
  });

  const tags = [...tagMap.values()].map((tag) => ({
    id: tag.slug,
    en: { name: tag.name_en, slug: tag.slug },
    ro: { name: tag.name_ro ?? tag.name_en, slug: slugify(tag.name_ro ?? tag.name_en) || tag.slug },
  }));

  write({ tags, notes });
  console.log(`synced ${notes.length} published notes (${tags.length} tags) from Supabase`);
}

main().catch((error) => {
  console.error('sync failed:', error);
  write(stub);
});
