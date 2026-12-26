// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// The private inbox for reports from players (src/ui/report.js), as a small program of its own at Cloudflare, on the free plan. README.md beside this file says how it gets there.
//   POST /report      anybody who plays may leave a report. It keeps what the player saw on the sheet and the time, nothing else: no address, no cookie, no name
//   GET  /            the page on which the maintainer reads them. It holds nothing by itself
//   GET  /list, GET /picture/<id>, POST /done/<id>       only with the key, which is a secret of this program and stands in no file
//   POST /photo       anybody may leave a photo of the city, from the page for that. POST /photo/forget: whoever sent it takes it back
//   GET  /photos, GET /photos/<n>, POST /photos/done/<n>       only with the key. The maintainer's page doesn't show photos: they are opened in the cloud only, with open_photos.py
import { DurableObject } from 'cloudflare:workers'; import { PAGE } from './page.js';
import { DAYS, MOST, PHOTOS, about, bare, clean, isId } from './rules.js';
export { Photos } from './photos.js';

const say = (status, body = '', more = {}) => new Response(typeof body === 'string' || body instanceof ArrayBuffer ? body : JSON.stringify(body), { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer', ...typeof body === 'object' && !(body instanceof ArrayBuffer) && { 'Content-Type': 'application/json' }, ...more } });
const hash = (t) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
async function may(q, env) { const key = q.headers.get('Authorization')?.replace(/^Bearer /, '') || ''; return !!env.KEY && env.KEY.length >= 16 && crypto.subtle.timingSafeEqual(await hash(key), await hash(env.KEY)); }

export default {
  async fetch(q, env) {
    const { pathname: p } = new URL(q.url), box = env.INBOX.get(env.INBOX.idFromName('reports'));
    const shots = env.PHOTOS.get(env.PHOTOS.idFromName('photos'));
    if (p === '/report' || p === '/photo' || p === '/photo/forget') {
      const from = q.headers.get('Origin') || '', open = env.FROM.split(' ').includes(from), cors = open ? { 'Access-Control-Allow-Origin': from, Vary: 'Origin' } : {};
      if (!open) return say(403); if (q.method === 'OPTIONS') return say(204, '', { ...cors, 'Access-Control-Allow-Methods': 'POST', 'Access-Control-Allow-Headers': 'Content-Type, About', 'Access-Control-Max-Age': '86400' }); if (q.method !== 'POST') return say(405, '', cors);
      if (p === '/photo/forget') { const id = (await q.text()).slice(0, 64); if (isId(id)) await shots.forget(id); return say(204, '', cors); }
      if (p === '/photo') {
        if (env.TAKES_PHOTOS !== 'yes') return say(503, '', cors); const size = +(q.headers.get('Content-Length') || 0); if (!size || size > PHOTOS.bytes) return say(413, '', cors);
        const r = about(q.headers.get('About') || ''); if (!r) return say(400, '', cors); const photo = bare(new Uint8Array(await q.arrayBuffer())); if (!photo) return say(415, '', cors);
        return say(await shots.leave(r.id, r.about, photo, q.headers.get('CF-Connecting-IP') || '') ? 201 : 429, '', cors);
      }
      if (+(q.headers.get('Content-Length') || 0) > MOST.bytes) return say(413, '', cors); const text = await q.text(); if (text.length > MOST.bytes) return say(413, '', cors);
      const r = clean(text); if (!r) return say(400, '', cors); return say(await box.leave(r, q.headers.get('CF-Connecting-IP') || '') ? 201 : 429, '', cors);
    }
    if (p === '/' && q.method === 'GET') return say(200, PAGE, { 'Content-Type': 'text/html; charset=utf-8', 'X-Frame-Options': 'DENY', 'Content-Security-Policy': "default-src 'none'; script-src 'sha256-" + btoa(String.fromCharCode(...new Uint8Array(await hash(PAGE.match(/<script>([\s\S]*)<\/script>/)[1])))) + "'; style-src 'unsafe-inline'; img-src blob:; connect-src 'self'; base-uri 'none'; form-action 'none'" });
    if (!await may(q, env)) return say(401); const [, what, id, n] = p.split('/');
    if (what === 'photos' && !id && q.method === 'GET') return say(200, await shots.list()); if (what === 'photos' && id === 'done' && q.method === 'POST') { await shots.done(+n); return say(204); }
    if (what === 'photos' && q.method === 'GET') { const b = await shots.photo(+id); return b ? say(200, b, { 'Content-Type': 'application/octet-stream', 'Content-Disposition': 'attachment' }) : say(404); }      // a file, never a picture that a browser would show
    if (what === 'list' && q.method === 'GET') return say(200, await box.list()); if (what === 'picture' && q.method === 'GET') { const b = await box.picture(+id); return b ? say(200, b, { 'Content-Type': 'image/jpeg' }) : say(404); }
    if (what === 'done' && q.method === 'POST') { await box.done(+id); return say(204); } return say(404);
  },
};

export class Inbox extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS reports (n INTEGER PRIMARY KEY, id TEXT UNIQUE, at INTEGER, kind TEXT, note TEXT, facts TEXT, picture BLOB)'); this.lately = new Map(); this.hour = 0; }
  // One device can't fill it up: `lately` counts by the address of the sender for an hour, only in memory, and forgets it. The same report twice is kept once
  async leave(r, who, now = Date.now()) {
    const hour = Math.floor(now / 36e5); if (hour !== this.hour) { this.hour = hour; this.lately.clear(); } const n = (this.lately.get(who) || 0) + 1; this.lately.set(who, n); if (n > MOST.hour) return false;
    if (this.sql.exec('SELECT COUNT(*) AS n FROM reports').one().n >= MOST.all || this.sql.exec('SELECT COUNT(*) AS n FROM reports WHERE at > ?', now - 864e5).one().n >= MOST.day) return false;
    this.sql.exec('INSERT OR IGNORE INTO reports (id, at, kind, note, facts, picture) VALUES (?, ?, ?, ?, ?, ?)', r.id, now, r.kind, r.note, JSON.stringify(r.facts), r.picture); if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(now + 864e5); return true;
  }
  // once a day while something lies here: what is too old goes, also when nobody writes or reads any more
  async alarm() { const now = Date.now(); this.sql.exec('DELETE FROM reports WHERE at < ?', now - DAYS * 864e5); if (this.sql.exec('SELECT COUNT(*) AS n FROM reports').one().n) await this.ctx.storage.setAlarm(now + 864e5); }
  list() { return this.sql.exec('SELECT n, at, kind, note, facts, picture IS NOT NULL AS pictured FROM reports ORDER BY n DESC LIMIT 500').toArray().map((r) => ({ ...r, facts: JSON.parse(r.facts) })); }
  picture(n) { return this.sql.exec('SELECT picture FROM reports WHERE n = ?', n).toArray()[0]?.picture || null; }
  done(n) { this.sql.exec('DELETE FROM reports WHERE n = ?', n); }
}
