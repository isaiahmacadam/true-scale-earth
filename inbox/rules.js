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
