# True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
"""The body of the people in the city, made from the open human form of the MakeHuman project.

    python3 tools/people/shape.py MPFB2_DATA OUT.json      then      node tools/people/pack.mjs OUT.json src/world/form.js

MPFB2_DATA is the folder with 3dobjs/, targets/ and rigs/ of MPFB2 (https://github.com/makehumancommunity/mpfb2), whose
data is in the public domain (CC0 1.0). What this does with it: averages the African, Asian and Caucasian forms into one woman and
one man, stands them up with their arms down on the joints of src/life/gait.js, and cuts clothes from the body itself: a jacket and
trousers that hang from the shoulders, the hips and the knees. Only the right half is kept, the game mirrors it.
Every corner gets: where it is under clothes (man), the way from there to the bare skin, the way to the woman's, and its bones."""
import gzip, json, sys
import numpy as np

D, OUT = sys.argv[1].rstrip('/') + '/', sys.argv[2]
V, G, g = [], {}, None
for l in open(D + '3dobjs/base.obj'):
    if l.startswith('v '): V.append([float(a) for a in l.split()[1:4]])
    elif l.startswith('g '): g = l.split()[1]
    elif l.startswith('f '): G.setdefault(g, []).append([int(a.split('/')[0]) - 1 for a in l.split()[1:]])
V = np.array(V)

def target(n):
    d = np.zeros_like(V)
    for l in gzip.open(D + 'targets/macrodetails/' + n + '.target.gz', 'rt'):
        a = l.split()
        if a and l[0] != '#': d[int(a[0])] = [float(x) for x in a[1:4]]
    return d

BODY = np.unique(np.concatenate([np.ravel(f) for f in G['body']]))
def figure(sex, back):
    v = V + sum(target(f'{r}-{sex}-young') / 3 for r in ('african', 'asian', 'caucasian')) + target(f'universal-{sex}-young-averagemuscle-averageweight')
    lo, hi = v[BODY, 1].min(), v[BODY, 1].max(); k = 1.72 / (hi - lo); return np.stack([v[:, 2] * k - back, (v[:, 1] - lo) * k, -v[:, 0] * k], 1)          # it looks along +x, the right hand at +z

# --- stand on the joints of the game: hip, knee, ankle, shoulder, elbow, wrist
J = dict(hip=(0, .92, .092), knee=(.006, .49, .092), ankle=(-.012, .08, .092), shoulder=(-.012, 1.392, .178), elbow=(-.012, 1.105, .196), wrist=(-.006, .858, .200))
W = {b: np.array([[int(i), w] for i, w in l]) for b, l in json.load(open(D + 'rigs/standard/weights.game_engine.json'))['weights'].items() if len(l)}
def turn(a, b):                                        # the shortest turn from one direction to another
    a, b = a / np.linalg.norm(a), b / np.linalg.norm(b); c = np.cross(a, b); s = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + s + s @ s / (1 + a @ b)
def stand(v):
    at = lambda n: v[np.unique(G['joint-' + n])].mean(0); out = np.zeros_like(v); sum_ = np.zeros(len(v)); T = {}
    neck, top = at('neck')[1], v[BODY, 1].max(); ys = np.interp(v[:, 1], [0, at('l-upper-leg')[1], at('l-shoulder')[1], neck, top], [0, .92, 1.392, 1.462, 1.72]); trunk = v.copy(); trunk[:, 1] = ys
    def bone(names, a, b, A, B):
        a, b, A, B = map(np.array, (a, b, A, B)); d = (b - a) / np.linalg.norm(b - a); R, s = turn(b - a, B - A), np.linalg.norm(B - A) / np.linalg.norm(b - a) - 1
        for n in names: T[n] = lambda p, a=a, A=A, R=R, d=d, s=s: A + (p - a + np.outer((p - a) @ d, d) * s) @ R.T
    for side, k in (('l', -1), ('r', 1)):
        P = lambda n: np.array(at(f'{side}-{n}')); m = lambda j: np.array(J[j]) * (1, 1, k); sh = m('shoulder'); sh[2] = P('shoulder')[2] * .975
        el, wr = m('elbow') + (0, 0, sh[2] - m('shoulder')[2]), m('wrist') + (0, 0, sh[2] - m('shoulder')[2])
        bone([f'upperarm_{side}'], P('shoulder'), P('elbow'), sh, el); bone([f'lowerarm_{side}'], P('elbow'), P('hand'), el, wr)
        hd = np.array([.06, -1, -.03 * k]); kn = wr + hd / np.linalg.norm(hd) * np.linalg.norm(P('finger-3-1') - P('hand')); bone([f'hand_{side}', f'thumb_01_{side}', f'thumb_02_{side}', f'thumb_03_{side}'], P('hand'), P('finger-3-1'), wr, kn); H = T[f'hand_{side}']
        for f, name in ((2, 'index'), (3, 'middle'), (4, 'ring'), (5, 'pinky')):                # a hand at rest: the fingers curl a little, the small one more
            a = H(P(f'finger-{f}-1')[None])[0]
            for s in (1, 2, 3):
                c = .16 + .30 * s + .07 * (f - 2); d = np.array([.08 - .030 * (f - 2), -np.cos(c), -k * np.sin(c)]); p, q = P(f'finger-{f}-{s}'), P(f'finger-{f}-{s + 1}'); b = a + d / np.linalg.norm(d) * np.linalg.norm(q - p); bone([f'{name}_0{s}_{side}'], p, q, a, b); a = b
        bone([f'thigh_{side}'], P('upper-leg'), P('knee'), m('hip'), m('knee')); bone([f'calf_{side}'], P('knee'), P('ankle'), m('knee'), m('ankle')); bone([f'foot_{side}', f'ball_{side}'], P('ankle'), P('ankle') + (.1, 0, .012 * k), m('ankle'), m('ankle') + (.1, 0, .012 * k))
    for b, l in W.items():
        i, w = l[:, 0].astype(int), l[:, 1]; out[i] += w[:, None] * (T[b](v[i]) if b in T else trunk[i]); sum_[i] += w
    rest = sum_ < .5; out[~rest] /= sum_[~rest, None]; out[rest] = trunk[rest]
    for side, k in (('l', -1), ('r', 1)):                                                       # hands a little smaller, the thumb closer: relaxed hands look slimmer than spread ones
        own = np.zeros(len(v))
        for b, l in W.items():
            if b.endswith('_' + side) and b.split('_')[0] in ('hand', 'thumb', 'index', 'middle', 'ring', 'pinky'): own[l[:, 0].astype(int)] += l[:, 1]
        wr = np.array(J['wrist']) * (1, 1, k); wr[2] = np.average(out[:, 2], weights=own + 1e-9); own = np.clip(own, 0, 1)[:, None]; out += (wr - out) * own * (.18, .09, .14)
    return out

man, woman = stand(figure('male', .012)), stand(figure('female', .022))
for v in (man, woman): v[:, 0] -= np.interp(v[:, 1], [1.0, 1.45], [0, .012])

# --- the bones of the game, at most two for a corner
MINE = dict(pelvis=0, spine_01=1, spine_02=2, spine_03=2, clavicle_l=2, clavicle_r=2, neck_01=3, head=4, upperarm_l=5, lowerarm_l=6, upperarm_r=8, lowerarm_r=9, thigh_l=11, calf_l=12, foot_l=13, ball_l=13, thigh_r=14, calf_r=15, foot_r=16, ball_r=16)
S = np.zeros((len(V), 17))
for b, l in W.items(): S[l[:, 0].astype(int), MINE.get(b, 7 if b.endswith('_l') else 10)] += l[:, 1]
S /= np.maximum(S.sum(1, keepdims=True), 1e-9)

F = np.array([t for q in G['body'] for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))])
def normals(v, f):
    n = np.zeros_like(v); c = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
    for k in range(3): np.add.at(n, f[:, k], c)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
E_ = np.unique(np.sort(np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]), 1), axis=0)
def smooth(v, times, where):
    n = np.zeros(len(v)); np.add.at(n, E_[:, 0], 1); np.add.at(n, E_[:, 1], 1); n = np.maximum(n, 1)[:, None]
    for _ in range(times):
        s = np.zeros_like(v); np.add.at(s, E_[:, 0], v[E_[:, 1]]); np.add.at(s, E_[:, 1], v[E_[:, 0]]); v = v + (s / n - v) * .6 * where[:, None]
    return v
FOOT, ARM, LEG = S[:, [13, 16]].sum(1), S[:, 5:11].sum(1), S[:, 11:17].sum(1)

def hang(v, axis, ys, floor, much=1):                          # cloth does not follow every hollow: seen from the axis it is at least as wide as the line between the heights ys
    x, z = axis(v[:, 1]); dx, dz = v[:, 0] - x, v[:, 2] - z; r, t = np.hypot(dx, dz), np.arctan2(dz, dx); b = np.round((t + np.pi) / (2 * np.pi) * 24).astype(int) % 24
    def widest(y, k):
        m = (abs(v[:, 1] - y) < .02) & (b == k) & floor; return r[m].max() if m.any() else 0
    ring = [np.array([widest(y, k) for k in range(24)]) for y in ys]
    ring = [np.where(q > 0, q, q[q > 0].mean()) for q in ring]; ring = [(np.roll(q, 1) + q * 2 + np.roll(q, -1)) / 4 for q in ring]; u = (t + np.pi) / (2 * np.pi) * 24; i = np.floor(u).astype(int); f = u - i
    want = np.zeros(len(v)); R = np.array([q[i % 24] * (1 - f) + q[(i + 1) % 24] * f for q in ring])
    for k in range(len(ys) - 1):
        lo, hi = sorted((ys[k], ys[k + 1])); m = (v[:, 1] >= lo) & (v[:, 1] <= hi); e = (v[m, 1] - ys[k]) / (ys[k + 1] - ys[k]); want[m] = R[k][m] * (1 - e) + R[k + 1][m] * e
    s = np.where(floor, 1 + much * np.maximum(0, want * .985 / np.maximum(r, 1e-6) - 1), 1); return np.stack([x + dx * s, v[:, 1], z + dz * s], 1)

def plain(v, wide):                                    # the front of the chest without small forms: a mean over what lies around, by the area it stands for
    m = np.flatnonzero((v[:, 0] > .02) & (v[:, 1] > 1.10) & (v[:, 1] < 1.42) & (ARM < .3) & USED); area = np.zeros(len(v)); a = np.linalg.norm(np.cross(v[F[:, 1]] - v[F[:, 0]], v[F[:, 2]] - v[F[:, 0]]), axis=1)
    for k in range(3): np.add.at(area, F[:, k], a)
    q = v[m][:, 1:]; w = np.exp(-((q[:, None] - q[None]) ** 2).sum(2) / wide ** 2) * area[m]; x = (w @ v[m, 0]) / w.sum(1); e = np.exp(-(np.maximum(0, abs(v[m, 1] - 1.265) - .05) / .04) ** 2); c = v.copy(); c[m, 0] += (x - v[m, 0]) * e; return c
USED = np.zeros(len(V), bool); USED[BODY] = True; man, woman = plain(man, .022), plain(woman, .022)
def jacket(v):
    v = plain(v, .05)
    c = smooth(v, 14, (v[:, 1] < 1.45) & (v[:, 1] > .7) & (S[:, [7, 10]].sum(1) < .5)); body = (ARM < .35) & (LEG < .9)
    c = hang(c, lambda y: (np.full_like(y, -.005), np.zeros_like(y)), [1.27, .94], body & (c[:, 1] < 1.30)); c = hang(c, lambda y: (np.full_like(y, -.005), np.zeros_like(y)), [.94, .84], body & (c[:, 1] < .95))
    for k in (-1, 1):
        a = (ARM > .6) & (np.sign(v[:, 2]) == k); z = np.median(c[a & (abs(c[:, 1] - 1.15) < .05), 2]); c = hang(c, lambda y: (np.full_like(y, -.010), np.full_like(y, z)), [1.24, .93], a & (c[:, 1] > .92), .55)
    c = smooth(c, 5, np.clip((abs(v[:, 2]) - .09) / .05, 0, 1) * np.clip((v[:, 1] - 1.28) / .05, 0, 1)); c = smooth(c, 6, (v[:, 1] < 1.45) & (v[:, 1] > .8)); d = np.interp(v[:, 1], [.86, .90, 1.36, 1.43, 1.47], [.020, .017, .016, .012, .010]); d = np.where(ARM > .5, .012, d); return c + normals(c, F) * d[:, None]
def trousers(v):
    c = smooth(v, 22, (v[:, 1] < 1.0) & (v[:, 1] > .06) & (ARM < .5)); leg = (LEG > .5) & (ARM < .5)
    for k in (-1, 1): c = hang(c, lambda y: (np.interp(y, [.08, .49, .92], [-.012, .004, 0]), np.full_like(y, .092 * k)), [.66, .30, .13], leg & (np.sign(v[:, 2]) == k) & (c[:, 1] < .68))
    c = smooth(c, 6, (v[:, 1] < .9) & (v[:, 1] > .06) & (ARM < .5)); d = np.interp(v[:, 1], [.10, .30, .60, .86, .93], [.006, .010, .009, .008, -.004]); c = c + normals(c, F) * d[:, None]
    c[:, 1] = np.where(c[:, 1] < .30, .062 + (c[:, 1] - .115) * (.238 / .185), c[:, 1]); return c          # the leg reaches down over the shoe

# --- cut into pieces where a rule is above zero, with new corners on the cut
collar = lambda p: p[:, 1] + .6 * p[:, 0] - 1.4 * np.maximum(0, abs(p[:, 2]) - .062)          # a height that follows the neck: higher behind, and never on the shoulders
def piece(name, slot, dress, faces, cuts):
    A = np.concatenate([dress(man), man - dress(man), dress(woman) - dress(man), S, man], 1) if dress else np.concatenate([man, man * 0, woman - man, S, man], 1); f = F[faces]; use, inv = np.unique(f, return_inverse=True); P = A[use]; f = inv.reshape(-1, 3)
    for n in cuts + [lambda p: p[:, 2]]:
        d = n(P[:, :3]); d[abs(d) < 1e-5] = 0; new, made = [], {}; P = list(P)
        def cut(i, j):
            key = (min(i, j), max(i, j))
            if key not in made: t = d[key[0]] / (d[key[0]] - d[key[1]]); made[key] = len(P); P.append(P[key[0]] * (1 - t) + P[key[1]] * t)
            return made[key]
        for t in f:
            s = [d[i] >= 0 for i in t]
            if all(s) and any(d[i] > 0 for i in t): new.append(t); continue
            if not any(d[i] > 0 for i in t): continue
            poly = []
            for k in range(3):
                i, j = t[k], t[(k + 1) % 3]
                if d[i] >= 0: poly.append(i)
                if (d[i] > 0 > d[j]) or (d[i] < 0 < d[j]): poly.append(cut(i, j))
            for k in range(1, len(poly) - 1): new.append((poly[0], poly[k], poly[k + 1]))
        P, f = np.array(P), np.array(new); use, inv = np.unique(f, return_inverse=True); P, f = P[use], inv.reshape(-1, 3)
    if name == 'head': P[:, 0:3:2] -= (P[:, 0:3:2] - (-.02, .0)) * np.clip((1.475 - collar(P))[:, None] / .045, 0, 1) * .16          # the neck goes in under the collar
    mid = abs(P[:, 2]) < 1e-5; P[mid, 2] = P[mid, 5] = P[mid, 8] = 0; w = P[:, 9:26].copy(); w[:, 5:8] = 0; w[:, 11:14] = 0; a = np.argsort(-w, 1)[:, :2]; q = np.take_along_axis(w, a, 1); share = q[:, 1] / np.maximum(q.sum(1), 1e-9)
    print(f'{name:8} {len(P)} corners, {len(f)} triangles'); return dict(name=name, slot=slot, p=P[:, :3].round(5).tolist(), skin=P[:, 3:6].round(5).tolist(), fem=P[:, 6:9].round(5).tolist(), bone=np.stack([a[:, 0], a[:, 1]], 1).tolist(), share=share.round(3).tolist(), f=f.tolist())
arm = (ARM[F].mean(1) > .5)
# the inside of the mouth is never seen
IN = np.zeros(len(V), bool); m = np.flatnonzero(USED & (abs(man[:, 2]) < .035) & (man[:, 1] > 1.495) & (man[:, 1] < 1.552) & (man[:, 0] > 0))
for i in m: IN[i] = man[m[np.hypot(*(man[m][:, 1:] - man[i, 1:]).T) < .006], 0].max() > man[i, 0] + .012
parts = [
    piece('head', 0, None, (S[F][:, :, 3:5].sum(2).mean(1) > .02) & ~IN[F].any(1), [lambda p: collar(p) - 1.43]),
    piece('hand', 0, None, arm, [lambda p: .900 - p[:, 1]]),
    piece('top', 2, jacket, man[F][:, :, 1].mean(1) > .80, [lambda p: p[:, 1] - .878, lambda p: 1.468 - collar(p)]),
    piece('bottom', 3, trousers, (man[F][:, :, 1].mean(1) < 1.05) & ~arm & (FOOT[F].mean(1) < .97), [lambda p: p[:, 1] - .062, lambda p: .975 - p[:, 1]]),
]
eye = np.array([t for q in G['helper-r-eye'] for t in ((q[0], q[1], q[2]), (q[0], q[2], q[3]))]); use, inv = np.unique(eye, return_inverse=True); f = inv.reshape(-1, 3); p = man[use]; c = (p.min(0) + p.max(0)) / 2; f = f[(p[f].mean(1) - c)[:, 0] > .001]; use2, inv = np.unique(f, return_inverse=True); f = inv.reshape(-1, 3); use = use[use2]
parts.append(dict(name='eye', slot=9, p=man[use].round(5).tolist(), skin=(man[use] * 0).tolist(), fem=(woman - man)[use].round(5).tolist(), bone=[[4, 4]] * len(use), share=[0] * len(use), f=f.tolist())); print('eye', len(use), 'middle', c.round(4), 'radius', ((p.max(0) - p.min(0)) / 2).round(4))
at = lambda n: man[np.unique(G['joint-' + n])].mean(0).round(4).tolist()
json.dump(dict(parts=parts, eye=c.round(5).tolist()), open(OUT, 'w')); print('mouth', at('mouth'), 'lids', at('r-upperlid'), at('r-lowerlid'))
