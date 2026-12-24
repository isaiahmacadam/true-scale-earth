// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// Faces, hands and shoes for statues, to be added to a Sculpt inside a frame: s.in([x, y, z], front, up, size, (q) => face(q, { ... })).
// Measured for a person 1.8 m tall, so that `size` is 1. A likeness comes from hair, beard and how the head is held. 3D made with: Claude Opus 5.6

// The head: the middle between the ears is the origin, y is the way it looks. `neck` is how far the neck goes down, false for none.
export function face(q, { neck = .15, jaw = 1, nose = 1, brow = 1, age = 0 } = {}) {
  const B = { both: true }, soft = { k: .018 }, fine = { k: .009 };
  q.ball([0, -.014, .032], [.076, .096, .09]).ball([0, .024, -.03], [.064, .066, .086], { k: .03 }).limb([[.047, .004, -.048, .02], [.02 * jaw, .062, -.096, .02]], { ...B, k: .028 }).ball([0, .078, -.094], [.021 * jaw, .018, .016], soft);
  if (neck) q.limb([[0, -.022, -.05, .054], [0, -.036, -.05 - neck, .06]], { k: .03 }).limb([[.045, -.03, -.05, .013], [.012, .012, -.05 - neck, .012]], { ...B, k: .02 });
  q.ball([.043, .057, -.022], [.021, .021, .017], { ...B, k: .024 }).limb([[.006, .089, .026, .011], [.034, .082, .032 + .003 * brow, .0115], [.058, .055, .02, .0105]], { ...B, k: .016 });
  q.ball([.031, .099, .006], [.02, .017, .0125], { ...B, cut: true, k: .014 }).ball([.031, .0725, .004], [.0145, .0135, .0115], { ...B, k: .005 });
  q.press([[.015, .087, .003], [.024, .092, .0125], [.036, .09, .013], [.047, .078, .005]], .005, -.0022, B).press([[.016, .087, .002], [.03, .09, -.006], [.046, .078, .002]], .0045, -.0016, B);
  q.limb([[0, .09, .022, .0085], [0, .1 + .008 * nose, -.006, .0095], [0, .106 + .009 * nose, -.024, .0115]], { k: .013 }).ball([.0105, .1, -.028], [.0085, .0105, .0075], { ...B, k: .008 });
  q.limb([[.021, .083, -.0575, .0048], [.004, .0965, -.0535, .0066]], { ...B, ...fine }).limb([[.018, .083, -.062, .005], [0, .094, -.0665, .0075]], { ...B, ...fine }).press([[-.024, .082, -.0585], [0, .1, -.0595], [.024, .082, -.0585]], .005, .0032);
  q.ball([.078, -.008, -.004], [.0095, .02, .031], { ...B, k: .006 }).press([[.09, .004, .014], [.091, -.012, .016], [.09, -.018, 0], [.088, -.004, -.022]], .006, .003, B);
  if (age) q.press([[.02, .094, -.028], [.037, .078, -.055], [.038, .07, -.075]], .008, .003 * age, B).press([[-.035, .076, .058], [0, .085, .062], [.035, .076, .058]], .007, .0022 * age);
}

// A right hand (turn: 1) or a left one (-1): the wrist is the origin, z runs along the fingers, the palm looks along y. `curl` bends the
// fingers, `spread` opens them, `thumb` moves the thumb away from the hand
export function hand(q, { turn = 1, curl = .25, spread = .12, thumb = .5 } = {}) {
  const T = turn; q.limb([[0, 0, -.03, .027], [0, 0, .012, .025]], { flat: [[0, 1, 0], .78], k: .02 }).ball([.002 * T, .001, .052], [.041, .0165, .047], { k: .02 }).ball([-.026 * T, .012, .034], [.018, .014, .03], { k: .014 }); 
  [[-.031, .072, .0095], [-.0105, .081, .0098], [.0105, .076, .0095], [.031, .06, .0085]].forEach(([x, l, r], i) => {
    const a = (i - 1.4) * spread, p = [x * T, .001, .088 - Math.abs(i - 1.3) * .004], o = [[...p, r]]; let b = curl * .6; for (const [m, w] of [[.46, 1], [.3, .95], [.24, .85]]) { const s = l * m; p[0] += Math.sin(a) * Math.cos(b) * s * T; p[1] += Math.sin(b) * s; p[2] += Math.cos(a) * Math.cos(b) * s; o.push([...p, r * w]); b += curl; } q.limb(o, { k: .005 });
  });
  q.limb([[-.026 * T, .008, .026, .014], [-(.038 + thumb * .014) * T, .016, .058, .0118], [-(.042 + thumb * .036) * T, .018, .084, .0105], [-(.042 + thumb * .05) * T, .016, .106, .009]], { k: .008 });
}

// A shoe or the foot of a boot: the ankle above the heel is the origin, y runs along the foot, the sole lies .085 below. turn: 1 for the right foot, -1 for the left
export function shoe(q, { turn = 1, wide = 1 } = {}) {
  const T = -turn, sole = [[0, -.045, -.074, .033 * wide], [.004 * T, .03, -.074, .035 * wide], [.012 * T, .11, -.074, .044 * wide], [.004 * T, .17, -.074, .034 * wide]];
  q.limb([[0, -.03, -.03, .042], [.002 * T, .05, -.035, .043], [.008 * T, .115, -.05, .04], [.005 * T, .165, -.057, .03]], { k: .02 }).limb(sole, { flat: [[0, 0, 1], .28], k: .006, square: true }).part((x, y, z) => -.086 - z, [-.12, -.12, -.2], [.12, .26, -.07], { cut: true, k: .003 });
}
