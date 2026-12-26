// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// What the inbox takes: a report as src/core/reports.js sends it, and nothing that is larger or looks different.
export const DAYS = 180;                               // after which a report is deleted by itself
export const MOST = { bytes: 1.5e6, note: 2000, facts: 24, name: 40, value: 400, hour: 30, day: 1000, all: 8000 };      // letters of a whole report, its parts, and how many: from one address in an hour, from everybody in a day, and in all
const KINDS = ['bug', 'wrong', 'idea', 'other', 'loading'], line = (t, n) => String(t).replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, ' ').slice(0, n);

// the report, tidied, or null. Its number comes from the device, so that a report that is sent twice because the answer got lost is kept once
export function clean(text) {
  let r; try { r = JSON.parse(text); } catch { return null; } if (!r || typeof r !== 'object' || !Number.isSafeInteger(r.id) || typeof (r.note ?? '') !== 'string' || !Array.isArray(r.facts)) return null;
  const facts = r.facts.slice(0, MOST.facts).filter((f) => Array.isArray(f) && f.length === 2).map(([k, v]) => [line(k, MOST.name), line(v, MOST.value)]), note = line(r.note ?? '', MOST.note).trim(), kind = KINDS.includes(r.kind) ? r.kind : ''; let picture = null;
  if (typeof r.picture === 'string') { try { const b = Uint8Array.from(atob(r.picture), (c) => c.charCodeAt(0)); if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) picture = b.buffer; } catch { /* then without it */ } }
  if (!note && !picture && kind !== 'loading' || !facts.length) return null; const place = facts.find(([k]) => k === 'Device')?.[1] || ''; return { id: `${r.id} ${place}`, kind, note, facts, picture };
}

// Photos (site/photos.html). Bytes of one, the longer side in pixels, letters of each word that goes along, how many from one address in an hour, from everybody in a day and in all, and after how many days one is deleted by itself.
// 500 photos of 1.5 MB are 750 MB, and one box may hold 1 GB on the free plan
export const PHOTOS = { bytes: 1.5e6, side: 2400, place: 160, note: 500, name: 60, hour: 40, day: 200, all: 500, days: 60 };
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
export const isId = (t) => ID.test(t);

// the picture alone: a JPEG without place, camera, thumbnail or notes in it, whatever program sent it. null when it isn't one, or too large
export function bare(b) {
  if (b.length > PHOTOS.bytes || b[0] !== 0xff || b[1] !== 0xd8 || b[b.length - 2] !== 0xff || b[b.length - 1] !== 0xd9) return null; const keep = [b.subarray(0, 2)]; let p = 2, side = 0;
  while (p + 4 < b.length) {
    const kind = b[p + 1], long = b[p + 2] << 8 | b[p + 3]; if (b[p] !== 0xff || kind < 0xc0 || (kind >= 0xd0 && kind <= 0xd9) || long < 2 || p + 2 + long > b.length) return null;
    if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind)) { const h = b[p + 5] << 8 | b[p + 6], w = b[p + 7] << 8 | b[p + 8]; side = Math.max(w, h); if (Math.min(w, h) < 200 || side > PHOTOS.side) return null; }
    if (kind === 0xda) { if (!side) return null; keep.push(b.subarray(p)); const out = new Uint8Array(keep.reduce((n, k) => n + k.length, 0)); let o = 0; for (const k of keep) { out.set(k, o); o += k.length; } return out.buffer; }
    if (kind < 0xe0 || kind === 0xe0 || kind === 0xee) keep.push(b.subarray(p, p + 2 + long)); p += 2 + long;       // e1 to ef and fe hold what programs and cameras write down. e0 and ee only say how the colours are stored
  }
  return null;
}
// what goes along with a photo, tidied: where it is, the month it was taken, a word about it, and a name for the About page if somebody wants to be there. null without a number or a place
export function about(text) {
  let r; try { r = JSON.parse(decodeURIComponent(text)); } catch { return null; } if (!r || typeof r !== 'object' || !isId(r.id)) return null;
  const word = (k) => typeof r[k] === 'string' ? line(r[k], PHOTOS[k]).trim() : '', at = Array.isArray(r.at) && r.at.length === 2 && r.at.every(Number.isFinite) && Math.abs(r.at[0]) <= 90 && Math.abs(r.at[1]) <= 180 ? r.at.map((v) => +v.toFixed(5)) : null, place = word('place'); if (!at && !place) return null;
  return { id: r.id, about: { at, place, taken: /^\d{4}-(0[1-9]|1[0-2])$/.test(r.taken) ? r.taken : '', note: word('note'), name: word('name') } };
}
