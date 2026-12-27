import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const TREE_PALETTES = {
  // Signature palette directly inspired by https://3dviz.dev/examples/tree/ ("The Windwritten Tree")
  windwritten: ['#4b705e', '#8caa76', '#bdad6b'],
  // Lush sunlit island meadow palette
  meadow: ['#2f6e49', '#64b067', '#a9d677'],
  // Fresh spring canopy palette
  spring: ['#3b7d4f', '#74c365', '#c5e384'],
  // Warm golden-ochre autumn palette
  autumn: ['#b85328', '#e58b2e', '#f4c75b'],
  // Deep alpine pine / spruce palette
  pine: ['#1e5438', '#357a50', '#69a76e'],
};

const SHARED_LEAF_GEO = new THREE.IcosahedronGeometry(1, 0);
const SHARED_PEBBLE_GEO = new THREE.IcosahedronGeometry(1, 1);

function mulberry32(seed) {
  let a = (seed >>> 0) || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function prepForMerge(geo) {
  const nonIndexed = geo.index ? geo.toNonIndexed() : geo;
  if (nonIndexed.attributes.uv) {
    nonIndexed.deleteAttribute('uv');
  }
  if (!nonIndexed.attributes.normal) {
    nonIndexed.computeVertexNormals();
  }
  return nonIndexed;
}

function mergeBarkParts(parts) {
  const prepped = parts.map(prepForMerge);
  const merged = mergeGeometries(prepped, false);
  prepped.forEach((g) => g.dispose());
  return merged;
}

/**
 * Builds an expressive branching broadleaf tree inspired by "The Windwritten Tree"
 * (https://3dviz.dev/examples/tree/):
 * - S-curved spline trunk + 8 arcing exposed roots + optional spiral river pebbles
 * - 11 golden-angle curved primary branches + 33 fine twigs with open canopy gaps
 * - Individually oriented 3D almond-blade leaves distributed across 3 InstancedMesh tone layers
 * - Gentle mid-trunk crown wind sway (`animate(dt)`) while roots stay planted
 */
export function createWindwrittenTree({
  height = 2.4,
  seed = 1,
  palette = TREE_PALETTES.windwritten,
  barkColor = '#665346',
  leavesPerTwig = 26,
  withPebbles = true,
} = {}) {
  const rng = mulberry32(seed);
  const root = new THREE.Group();
  const baseAngle = rng() * Math.PI * 2;
  const swayDir = rng() > 0.5 ? 1 : -1;

  const barkMat = new THREE.MeshStandardMaterial({
    color: barkColor,
    roughness: 0.88,
    metalness: 0,
  });

  const lowerBarkGeos = [];
  const upperBarkGeos = [];
  const pivotY = 1.08;

  // 1. Curved S-posture trunk (CatmullRomCurve3)
  const leanX = (0.08 + rng() * 0.05) * swayDir;
  const leanZ = (rng() - 0.5) * 0.06;
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, 0),
    new THREE.Vector3(-leanX, 0.45, leanZ),
    new THREE.Vector3(leanX * 0.45, 1.0, 0),
    new THREE.Vector3(-leanX * 1.1, 1.6, leanZ * 1.2),
    new THREE.Vector3(0, 2.18, 0),
  ]);
  lowerBarkGeos.push(new THREE.TubeGeometry(trunkCurve, 24, 0.125, 8, false));

  // Tapered upper trunk tip inside the crown
  const topCap = new THREE.ConeGeometry(0.115, 0.28, 8);
  topCap.translate(0, 2.28, 0);
  lowerBarkGeos.push(topCap);

  // 2. Eight exposed arcing roots splaying into the turf
  for (let e = 0; e < 8; e++) {
    const r = (e / 8) * Math.PI * 2 + baseAngle * 0.35 + (rng() - 0.5) * 0.18;
    const reach = 0.46 + rng() * 0.1;
    const rootCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.16, 0),
      new THREE.Vector3(Math.sin(r) * (reach * 0.48), 0.065, Math.cos(r) * (reach * 0.48)),
      new THREE.Vector3(Math.sin(r) * reach, -0.025, Math.cos(r) * reach),
    ]);
    lowerBarkGeos.push(new THREE.TubeGeometry(rootCurve, 12, 0.038, 7, false));
  }

  // 3. Eleven golden-angle curved primary branches + 33 fine twigs
  const twigTips = [];
  const upVec = new THREE.Vector3(0, 1, 0);

  for (let e = 0; e < 11; e++) {
    const r = e * 2.399 + baseAngle;
    const p = 0.52 + (e % 3) * 0.13 + (rng() - 0.5) * 0.05;
    const i = 1.25 + e * 0.076;

    const uStart = Math.min(Math.max((i - 0.48) / 2.2, 0.15), 0.88);
    const startPt = trunkCurve.getPoint(uStart);
    const midPt = new THREE.Vector3(
      startPt.x * 0.4 + Math.sin(r) * p * 0.52,
      i + 0.05,
      startPt.z * 0.4 + Math.cos(r) * p * 0.52
    );
    const tipPt = new THREE.Vector3(Math.sin(r) * p, i + 0.34, Math.cos(r) * p);

    const branchCurve = new THREE.CatmullRomCurve3([startPt, midPt, tipPt]);
    const branchGeo = new THREE.TubeGeometry(branchCurve, 14, 0.036, 7, false);
    branchGeo.translate(0, -pivotY, 0);
    upperBarkGeos.push(branchGeo);

    // Three fine twigs per branch
    for (let m = 0; m < 3; m++) {
      const twigEnd = new THREE.Vector3(
        tipPt.x + Math.sin(r + m * 2.0) * 0.22,
        tipPt.y + 0.03 + m * 0.07,
        tipPt.z + Math.cos(r + m * 2.0) * 0.22
      );
      const dir = new THREE.Vector3().subVectors(twigEnd, tipPt);
      const len = dir.length();
      const twigGeo = new THREE.CylinderGeometry(0.009, 0.015, len, 6);
      const quat = new THREE.Quaternion().setFromUnitVectors(upVec, dir.clone().normalize());
      const mid = new THREE.Vector3().addVectors(tipPt, twigEnd).multiplyScalar(0.5);
      mid.y -= pivotY;
      const mat4 = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
      twigGeo.applyMatrix4(mat4);
      upperBarkGeos.push(twigGeo);

      twigTips.push(twigEnd);
    }
  }

  const lowerBarkMesh = new THREE.Mesh(mergeBarkParts(lowerBarkGeos), barkMat);
  lowerBarkMesh.castShadow = true;
  lowerBarkMesh.receiveShadow = true;
  root.add(lowerBarkMesh);

  // Crown group pivots around mid-trunk for subtle natural wind motion
  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, pivotY, 0);

  const upperBarkMesh = new THREE.Mesh(mergeBarkParts(upperBarkGeos), barkMat);
  upperBarkMesh.castShadow = true;
  upperBarkMesh.receiveShadow = true;
  crownGroup.add(upperBarkMesh);

  // 4. Individually oriented 3D almond-blade leaves across 3 InstancedMesh tone layers
  const totalLeaves = twigTips.length * leavesPerTwig;
  const dummy = new THREE.Object3D();
  const roughnesses = [0.8, 0.77, 0.73];

  for (let layer = 0; layer < 3; layer++) {
    const indices = [];
    for (let idx = layer; idx < totalLeaves; idx += 3) {
      indices.push(idx);
    }

    const leafMat = new THREE.MeshStandardMaterial({
      color: palette[layer % palette.length],
      roughness: roughnesses[layer],
      metalness: 0,
      flatShading: true,
    });

    const inst = new THREE.InstancedMesh(SHARED_LEAF_GEO, leafMat, indices.length);
    inst.castShadow = true;
    inst.receiveShadow = true;

    indices.forEach((i, slot) => {
      const tip = twigTips[Math.floor(i / leavesPerTwig)];
      const m = i * 2.399 + baseAngle;
      const g = (i % leavesPerTwig) / leavesPerTwig;
      const radial = 0.23 * Math.sqrt(g);

      dummy.position.set(
        tip.x + Math.cos(m) * radial,
        tip.y - pivotY + Math.sin(i * 3.4) * 0.125,
        tip.z + Math.sin(m) * radial
      );
      dummy.rotation.set(i * 0.31 + seed * 0.1, i * 0.67, i * 0.4);
      const sizeJitter = 0.92 + ((i * 7) % 5) * 0.04;
      dummy.scale.set(0.084 * sizeJitter, 0.017 * sizeJitter, 0.039 * sizeJitter);
      dummy.updateMatrix();
      inst.setMatrixAt(slot, dummy.matrix);
    });

    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingBox();
    inst.computeBoundingSphere();
    crownGroup.add(inst);
  }

  root.add(crownGroup);

  // 5. Spiral ground pebbles nestled between the roots
  if (withPebbles) {
    const pebbleGeos = [];
    for (let e = 0; e < 12; e++) {
      const r = e * 2.4 + baseAngle;
      const d = 0.26 + e * 0.018;
      const pg = SHARED_PEBBLE_GEO.clone();
      pg.scale(0.085, 0.034, 0.06);
      pg.rotateY(r * 1.3);
      pg.translate(Math.sin(r) * d, 0.02, Math.cos(r) * d);
      pebbleGeos.push(pg);
    }
    const pebbleMesh = new THREE.Mesh(
      mergeBarkParts(pebbleGeos),
      new THREE.MeshStandardMaterial({
        color: '#8a958d',
        roughness: 0.86,
        metalness: 0,
        flatShading: true,
      })
    );
    pebbleMesh.castShadow = true;
    pebbleMesh.receiveShadow = true;
    root.add(pebbleMesh);
  }

  // Normalize model height (~2.68 model units) to requested world height in metres
  const unitHeight = 2.68;
  root.scale.setScalar(height / unitHeight);

  let tAcc = rng() * 10;
  const speed = 1.15 + rng() * 0.35;

  return {
    group: root,
    animate(dt) {
      if (dt <= 0) return false;
      tAcc += dt * speed;
      crownGroup.rotation.z = Math.sin(tAcc) * 0.026;
      crownGroup.rotation.x = Math.cos(tAcc * 0.82) * 0.018;
      return true;
    },
  };
}

/**
 * Companion conifer/pine crafted with the same Windwritten philosophy:
 * gently curved trunk, exposed roots, tiered sweeping boughs, and 3-tone instanced 3D needle sprays.
 */
export function createWindwrittenPine({
  height = 2.5,
  seed = 1,
  palette = TREE_PALETTES.pine,
  barkColor = '#5e493c',
  withPebbles = false,
} = {}) {
  const rng = mulberry32(seed);
  const root = new THREE.Group();
  const baseAngle = rng() * Math.PI * 2;
  const lean = (rng() - 0.5) * 0.1;

  const barkMat = new THREE.MeshStandardMaterial({
    color: barkColor,
    roughness: 0.88,
    metalness: 0,
  });

  const lowerGeos = [];
  const upperGeos = [];
  const pivotY = 0.85;

  // Tapered slightly curved pine bole
  const boleCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.04, 0),
    new THREE.Vector3(lean * 0.5, 0.75, 0),
    new THREE.Vector3(-lean * 0.35, 1.65, lean * 0.3),
    new THREE.Vector3(0, 2.55, 0),
  ]);
  lowerGeos.push(new THREE.TubeGeometry(boleCurve, 20, 0.095, 7, false));

  const spireTip = new THREE.ConeGeometry(0.085, 0.45, 7);
  spireTip.translate(0, 2.72, 0);
  lowerGeos.push(spireTip);

  // Six exposed root flares
  for (let e = 0; e < 6; e++) {
    const r = (e / 6) * Math.PI * 2 + baseAngle;
    const rc = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.14, 0),
      new THREE.Vector3(Math.sin(r) * 0.2, 0.05, Math.cos(r) * 0.2),
      new THREE.Vector3(Math.sin(r) * 0.4, -0.025, Math.cos(r) * 0.4),
    ]);
    lowerGeos.push(new THREE.TubeGeometry(rc, 10, 0.032, 6, false));
  }

  // Tiered whorls of curved boughs + needle spray anchor tips
  const sprayAnchors = [];
  const tiers = 7;
  for (let tier = 0; tier < tiers; tier++) {
    const frac = tier / (tiers - 1);
    const y = 0.78 + frac * 1.82;
    const reach = (0.76 - frac * 0.56) * (0.94 + rng() * 0.12);
    const boughCount = tier < 3 ? 6 : 5;

    for (let b = 0; b < boughCount; b++) {
      const a = (b / boughCount) * Math.PI * 2 + tier * 0.95 + baseAngle;
      const start = boleCurve.getPoint(Math.min(y / 2.6, 0.95));
      const mid = new THREE.Vector3(
        start.x + Math.sin(a) * reach * 0.55,
        y - 0.1,
        start.z + Math.cos(a) * reach * 0.55
      );
      const end = new THREE.Vector3(
        start.x + Math.sin(a) * reach,
        y - 0.03,
        start.z + Math.cos(a) * reach
      );
      const bough = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([start, mid, end]), 8, 0.024, 5, false);
      bough.translate(0, -pivotY, 0);
      upperGeos.push(bough);

      sprayAnchors.push({ pos: mid, angle: a, spread: 0.16 * (1 - frac * 0.4) });
      sprayAnchors.push({ pos: end, angle: a, spread: 0.18 * (1 - frac * 0.45) });
    }
  }
  // Leader crown sprays
  sprayAnchors.push({ pos: new THREE.Vector3(0, 2.78, 0), angle: 0, spread: 0.11 });

  const lowerMesh = new THREE.Mesh(mergeBarkParts(lowerGeos), barkMat);
  lowerMesh.castShadow = true;
  lowerMesh.receiveShadow = true;
  root.add(lowerMesh);

  const crownGroup = new THREE.Group();
  crownGroup.position.set(0, pivotY, 0);

  const upperMesh = new THREE.Mesh(mergeBarkParts(upperGeos), barkMat);
  upperMesh.castShadow = true;
  upperMesh.receiveShadow = true;
  crownGroup.add(upperMesh);

  // Instanced 3D pine-needle clusters across 3 tone layers
  const needlesPerAnchor = 7;
  const totalNeedles = sprayAnchors.length * needlesPerAnchor;
  const dummy = new THREE.Object3D();

  for (let layer = 0; layer < 3; layer++) {
    const indices = [];
    for (let idx = layer; idx < totalNeedles; idx += 3) {
      indices.push(idx);
    }
    const needleMat = new THREE.MeshStandardMaterial({
      color: palette[layer % palette.length],
      roughness: 0.78 - layer * 0.03,
      metalness: 0,
      flatShading: true,
    });
    const inst = new THREE.InstancedMesh(SHARED_LEAF_GEO, needleMat, indices.length);
    inst.castShadow = true;
    inst.receiveShadow = true;

    indices.forEach((i, slot) => {
      const anchor = sprayAnchors[Math.floor(i / needlesPerAnchor)];
      const k = i % needlesPerAnchor;
      const phi = k * 2.399 + anchor.angle;
      const rad = anchor.spread * Math.sqrt((k + 0.5) / needlesPerAnchor);

      dummy.position.set(
        anchor.pos.x + Math.cos(phi) * rad,
        anchor.pos.y - pivotY + ((k % 3) - 1) * 0.045,
        anchor.pos.z + Math.sin(phi) * rad
      );
      dummy.rotation.set((k - 3) * 0.22, -phi + Math.PI * 0.5, 0.18);
      dummy.scale.set(0.105, 0.024, 0.042);
      dummy.updateMatrix();
      inst.setMatrixAt(slot, dummy.matrix);
    });

    inst.instanceMatrix.needsUpdate = true;
    inst.computeBoundingBox();
    inst.computeBoundingSphere();
    crownGroup.add(inst);
  }

  root.add(crownGroup);

  if (withPebbles) {
    const pebbleGeos = [];
    for (let e = 0; e < 8; e++) {
      const r = e * 2.4 + baseAngle;
      const d = 0.24 + e * 0.018;
      const pg = SHARED_PEBBLE_GEO.clone();
      pg.scale(0.075, 0.03, 0.055);
      pg.rotateY(r);
      pg.translate(Math.sin(r) * d, 0.02, Math.cos(r) * d);
      pebbleGeos.push(pg);
    }
    const pm = new THREE.Mesh(
      mergeBarkParts(pebbleGeos),
      new THREE.MeshStandardMaterial({ color: '#8a958d', roughness: 0.86, flatShading: true })
    );
    pm.castShadow = true;
    pm.receiveShadow = true;
    root.add(pm);
  }

  const unitHeight = 2.95;
  root.scale.setScalar(height / unitHeight);

  let tAcc = rng() * 10;
  const speed = 1.05 + rng() * 0.3;

  return {
    group: root,
    animate(dt) {
      if (dt <= 0) return false;
      tAcc += dt * speed;
      crownGroup.rotation.z = Math.sin(tAcc) * 0.02;
      crownGroup.rotation.x = Math.cos(tAcc * 0.8) * 0.015;
      return true;
    },
  };
}
