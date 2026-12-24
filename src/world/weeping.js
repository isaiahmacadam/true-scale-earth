// True Scale Earth, © 2026 Isaiah Macadam and contributors. AGPL-3.0-or-later with additional terms: LICENSE-EXCEPTION.md
// How a weeping willow hangs: from the outer branches long thin twigs fall almost straight down, some nearly to the ground, close
// together like a curtain with a few gaps. branches.js calls this in place of the short sprays that other trees carry.
// Source: own design, after the willows at the entrance to Granville Island (photos of 2010 and 2012). 3D made with: Claude Opus 5.6
import * as THREE from 'three';

const PIECE = .44, SHARE = .68, WIDE = .1;      // in crown radii: a length of curtain and half its width; the share of the branches' ends that carry one
const X = new THREE.Vector3(), N = new THREE.Vector3();

// Gives the function that hangs a curtain at the end of a twig. S: the shape, `skirt` is how far up from the ground most of them end.
// Every length goes into `tips` for the leaves and as a picture of bare twigs into `fine`.
export function curtain({ fine, tips, r, spray, S }) {
  const H = S.tall;
  return (p, way) => {
    const out = Math.hypot(p.x, p.z); if (out < .3 && p.y < H * .8 || r() > SHARE) return;
    const a = Math.atan2(p.z, p.x) + (r() - .5) * .5, end = H * (S.skirt + .5 * r() ** 2.2), at = p.clone(), turn = r() * 6.283; let lean = .5;      // it leaves the branch outward and soon hangs
    for (let i = 0; at.y > end && i < 9; i++) {
      const down = new THREE.Vector3(Math.cos(a) * lean + (r() - .5) * .1, -1, Math.sin(a) * lean + (r() - .5) * .1).normalize(), long = Math.min(PIECE, at.y - end + .12) * (.92 + r() * .16), roll = turn + (r() - .5) * .9, b = fine.pos.length / 3;
      tips.push({ p: at.clone(), way: down, long, roll }); X.set(Math.cos(roll), 0, Math.sin(roll)); N.crossVectors(X, down);
      for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = (u - .5) * 2 * WIDE; fine.pos.push(at.x + X.x * q + down.x * v * long, at.y + down.y * v * long, at.z + X.z * q + down.z * v * long); fine.nor.push(Math.cos(a) * .7 + N.x * .3, .5, Math.sin(a) * .7 + N.z * .3); fine.uv.push(spray[0] + u * spray[2], spray[1] + v * spray[2]); fine.shade.push(.7 + .3 * at.y / H); }
      fine.idx.push(b, b + 1, b + 2, b, b + 2, b + 3); at.addScaledVector(down, long * .8); lean *= .35;
    }
  };
}
