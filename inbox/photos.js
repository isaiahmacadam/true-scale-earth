// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Photos that people send from site/photos.html: what the inbox takes, and the box they lie in until somebody has read the details off them.
import { DurableObject } from 'cloudflare:workers'; import { PHOTOS } from './rules.js';

export class Photos extends DurableObject {
  constructor(ctx, env) { super(ctx, env); this.sql = ctx.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS photos (n INTEGER PRIMARY KEY, id TEXT UNIQUE, at INTEGER, about TEXT, photo BLOB)'); this.lately = new Map(); this.hour = 0; }
  // The limits keep it far below what the free plan stores, so it can never cost anything: past them it says "full" and takes nothing. Addresses are counted in memory for an hour and forgotten
  async leave(id, about, photo, who, now = Date.now()) {
    const hour = Math.floor(now / 36e5); if (hour !== this.hour) { this.hour = hour; this.lately.clear(); } const n = (this.lately.get(who) || 0) + 1; this.lately.set(who, n); if (n > PHOTOS.hour) return false;
    const { all, day } = this.sql.exec('SELECT COUNT(*) AS "all", COALESCE(SUM(at > ?), 0) AS day FROM photos', now - 864e5).one(); if (all >= PHOTOS.all || day >= PHOTOS.day) return false;
    this.sql.exec('INSERT OR IGNORE INTO photos (id, at, about, photo) VALUES (?, ?, ?, ?)', id, now, JSON.stringify(about), photo); if (await this.ctx.storage.getAlarm() === null) await this.ctx.storage.setAlarm(now + 864e5); return true;
  }
  async alarm() { const now = Date.now(); this.sql.exec('DELETE FROM photos WHERE at < ?', now - PHOTOS.days * 864e5); if (this.sql.exec('SELECT COUNT(*) AS n FROM photos').one().n) await this.ctx.storage.setAlarm(now + 864e5); }
  // whoever sent a photo knows its number, a long one made up on their device, and nobody else does
  forget(id) { this.sql.exec('DELETE FROM photos WHERE id = ?', id); }
  list() { return this.sql.exec('SELECT n, at, about, LENGTH(photo) AS size FROM photos ORDER BY n LIMIT 500').toArray().map(({ about, ...r }) => ({ ...r, ...JSON.parse(about) })); }
  photo(n) { return this.sql.exec('SELECT photo FROM photos WHERE n = ?', n).toArray()[0]?.photo || null; }
  done(n) { this.sql.exec('DELETE FROM photos WHERE n = ?', n); }
}
