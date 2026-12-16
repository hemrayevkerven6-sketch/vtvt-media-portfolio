import type { APIRoute } from 'astro';
import { notesFor, noteTags } from '../lib/journal';

const escapeXml = (value: string) =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const GET: APIRoute = ({ site }) => {
  const base = (site ?? new URL('https://vtvt-media-portfolio.pages.dev')).href.replace(/\/$/, '');
  const notes = notesFor('en');

  const items = notes
    .map((note) => {
      const link = `${base}/blog/${note.slug}/`;
      const categories = noteTags(note, 'en')
        .map((tag) => `<category>${escapeXml(tag.name)}</category>`)
        .join('');
      return `<item><title>${escapeXml(note.title)}</title><link>${link}</link><guid isPermaLink="true">${link}</guid><description>${escapeXml(note.description)}</description><pubDate>${new Date(`${note.date}T00:00:00Z`).toUTCString()}</pubDate>${categories}</item>`;
    })
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Kerven Hemrayev — Journal</title><description>Engineering student documenting what he learns, builds and figures out.</description><link>${base}/</link><language>en</language>${items}</channel></rss>`;

  return new Response(xml, {
    headers: { 'content-type': 'application/xml; charset=utf-8' },
  });
};
