#!/usr/bin/env node
/**
 * Seed a Supabase project with the KERVEN owner account and the existing
 * journal notes. Works against the local stack by default.
 *
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/seed-supabase.mjs
 *
 * Force re-seeding (deletes existing notes first):
 *   FORCE=1 node scripts/seed-supabase.mjs
 */
import { createClient } from '@supabase/supabase-js';
import { readFileSync, writeFileSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const url = process.env.SUPABASE_URL ?? 'http://127.0.0.1:54321';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.SEED_EMAIL ?? 'hemrayevkerven5@gmail.com';
const password = process.env.SEED_PASSWORD ?? randomBytes(9).toString('base64url');

if (!serviceKey) {
  console.error('SUPABASE_SERVICE_ROLE_KEY is required (see `npx supabase status`).');
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function findUser() {
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (error) throw error;
  return data.users.find((user) => user.email?.toLowerCase() === email.toLowerCase()) ?? null;
}

async function ensureUser() {
  const existing = await findUser();
  if (existing) return existing;

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: 'Kerven Hemrayev' },
  });
  if (error) throw error;
  return data.user;
}

async function main() {
  const user = await ensureUser();
  if (!user) throw new Error('Could not create the owner account.');
  console.log(`owner: ${user.email} (${user.id})`);

  const seed = JSON.parse(readFileSync(resolve(root, 'src/data/notes.seed.json'), 'utf8'));

  const { count, error: countError } = await admin
    .from('notes')
    .select('id', { count: 'exact', head: true })
    .eq('owner_id', user.id);
  if (countError) throw countError;

  if (count && count > 0 && process.env.FORCE !== '1') {
    console.log(`notes already exist (${count}); skipping. Re-run with FORCE=1 to replace.`);
    return;
  }

  if (process.env.FORCE === '1') {
    const { error } = await admin.from('notes').delete().eq('owner_id', user.id);
    if (error) throw error;
  }

  const tagRows = seed.tags.map((tag) => ({
    owner_id: user.id,
    slug: tag.id,
    name_en: tag.en.name,
    name_ro: tag.ro.name,
  }));

  const { data: tags, error: tagError } = await admin
    .from('tags')
    .upsert(tagRows, { onConflict: 'owner_id,slug' })
    .select('id, slug');
  if (tagError) throw tagError;

  const tagBySlug = new Map(tags.map((tag) => [tag.slug, tag.id]));

  const noteRows = seed.notes.map((note) => ({
    owner_id: user.id,
    slug: note.slug,
    language: note.lang,
    title: note.title,
    excerpt: note.description,
    content_html: note.contentHtml,
    content_md: '',
    status: 'published',
    reading_minutes: note.readingMinutes,
    published_at: `${note.date}T09:00:00Z`,
    created_at: `${note.date}T09:00:00Z`,
    updated_at: `${note.date}T09:00:00Z`,
  }));

  const { data: inserted, error: noteError } = await admin.from('notes').insert(noteRows).select('id, slug, language');
  if (noteError) throw noteError;

  const links = [];
  for (const note of seed.notes) {
    const row = inserted.find((entry) => entry.slug === note.slug && entry.language === note.lang);
    if (!row) continue;
    for (const tagId of note.tags) {
      const dbTag = tagBySlug.get(tagId);
      if (dbTag) links.push({ note_id: row.id, tag_id: dbTag });
    }
  }

  if (links.length) {
    const { error } = await admin.from('note_tags').insert(links);
    if (error) throw error;
  }

  const credentials = resolve(root, 'admin/.seed-credentials.txt');
  writeFileSync(credentials, `email: ${email}\npassword: ${password}\n`, 'utf8');

  console.log(`seeded ${inserted.length} notes and ${tags.length} tags`);
  console.log(`sign in with ${email} — password saved to admin/.seed-credentials.txt`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
