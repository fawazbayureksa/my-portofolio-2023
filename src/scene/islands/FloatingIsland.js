import * as THREE from 'three';
import { create as createRockCluster } from '../kits/nature/rock-cluster.js';
import { create as createReeds } from '../kits/nature/reeds.js';
import {
  createWindwrittenPine,
  createWindwrittenTree,
  TREE_PALETTES,
} from '../kits/nature/windwritten-tree.js';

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

// Building pads guarantee flush ground contact at every interactive landmark
const LANDMARK_PADS = [
  { x: 0.4, z: 3.3, y: 1.78, inner: 1.55, outer: 2.65 },   // Profile Fountain Plaza
  { x: 5.0, z: 1.0, y: 1.78, inner: 1.95, outer: 3.1 },    // Experience Village
  { x: -4.8, z: 2.5, y: 1.78, inner: 1.95, outer: 3.0 },   // Project Harbor
  { x: -3.9, z: -2.9, y: 2.16, inner: 1.7, outer: 2.9 },   // Skill Forest
  { x: 3.4, z: -2.5, y: 2.26, inner: 1.65, outer: 2.85 },  // Education House
  { x: 3.5, z: 7.3, y: 1.66, inner: 1.15, outer: 2.2 },    // Contact Dock threshold
];

export function getRiverCenterX(z) {
  return -1.45 - 0.195 * z + 0.16 * Math.sin((z - 1.0) * 0.88);
}

export function getCoastRadius(theta) {
  let r =
    8.68 +
    0.34 * Math.sin(3 * theta + 0.45) +
    0.22 * Math.cos(5 * theta - 0.75) +
    0.14 * Math.sin(7 * theta + 1.2);

  // Subtle carved spillway notch where the river meets the front-left cliff (~1.94 rad)
  const wfAngle = Math.atan2(7.52, -2.92);
  let dTheta = Math.abs(theta - wfAngle);
  if (dTheta > Math.PI) dTheta = Math.PI * 2 - dTheta;
  if (dTheta < 0.24) {
    const u = 1 - dTheta / 0.24;
    r -= 0.36 * u * u;
  }
  return r;
}

/**
 * Deterministic terrain heightfield across the floating island top:
 * - Natural rolling hills, elevated northern terraces, and mountain foothills
 * - Smoothly blended flat seats for all 6 interactive landmarks
 * - Carved 0.48 m deep winding river gorge & mountain spring basin
 */
export function sampleIslandHeight(x, z) {
  // Base rolling pastoral meadow undulation
  let h =
    1.76 +
    0.13 * Math.sin(x * 0.42 + 0.4) * Math.cos(z * 0.38 - 0.2) +
    0.08 * Math.sin(x * 0.85 - z * 0.65);

  // Elevated northern terraces & mountain foothill rise
  if (z < 0.6) {
    const northFrac = THREE.MathUtils.clamp((0.6 - z) / 5.5, 0, 1);
    h += northFrac * 0.46;
  }
  const dMtn = Math.hypot(x - 0.2, z - (-4.6));
  if (dMtn < 5.4) {
    const mFrac = 1 - dMtn / 5.4;
    h += mFrac * mFrac * 0.3;
  }

  // Gentle grassy bluff swells on outer flanks
  const dWestBluff = Math.hypot(x - (-6.2), z - (-1.4));
  if (dWestBluff < 2.6) {
    const b = 1 - dWestBluff / 2.6;
    h += b * b * 0.26;
  }
  const dEastBluff = Math.hypot(x - 6.3, z - (-0.8));
  if (dEastBluff < 2.4) {
    const b = 1 - dEastBluff / 2.4;
    h += b * b * 0.22;
  }

  // Smoothly blend landmark pads so buildings sit 100% flush
  for (let i = 0; i < LANDMARK_PADS.length; i++) {
    const pad = LANDMARK_PADS[i];
    const d = Math.hypot(x - pad.x, z - pad.z);
    if (d < pad.outer) {
      const t =
        d <= pad.inner
          ? 1
          : 1 - THREE.MathUtils.smoothstep(d, pad.inner, pad.outer);
      h = THREE.MathUtils.lerp(h, pad.y, t);
    }
  }

  // Carve spring pool basin (-1.65, 1.05) and winding river channel down to front-left spillway
  const dPool = Math.hypot((x - (-1.65)) * 0.92, z - 1.05);
  let carve = 0;
  if (dPool < 1.55) {
    const p = 1 - THREE.MathUtils.smoothstep(dPool, 0.72, 1.55);
    carve = Math.max(carve, p * 0.48);
  }
  if (z >= 0.85 && z <= 8.9) {
    const rx = getRiverCenterX(z);
    const dx = Math.abs(x - rx);
    const zFade = z < 1.25 ? (z - 0.85) / 0.4 : 1;
    if (dx < 1.28) {
      const c = (1 - THREE.MathUtils.smoothstep(dx, 0.46, 1.28)) * zFade;
      carve = Math.max(carve, c * 0.52);
    }
  }
  h -= carve;

  // Slight organic rim taper right at the outer grass edge
  const r = Math.hypot(x, z);
  const theta = Math.atan2(z, x);
  const maxR = getCoastRadius(theta);
  if (r > maxR * 0.88) {
    const edgeFrac = THREE.MathUtils.clamp((r - maxR * 0.88) / (maxR * 0.12), 0, 1);
    h -= edgeFrac * edgeFrac * 0.16;
  }

  return h;
}

function pushTri(positions, colors, a, b, c, color) {
  positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  for (let i = 0; i < 3; i++) {
    colors.push(color.r, color.g, color.b);
  }
}

function pushQuad(positions, colors, a, b, c, d, colorA, colorB = colorA) {
  pushTri(positions, colors, a, b, c, colorA);
  pushTri(positions, colors, a, c, d, colorB);
}

/**
 * Builds the contoured grass terrain mesh, overhanging turf lip, stratified warm soil band,
 * and multi-spire craggy rocky underside in crisp flat-shaded vertex-colored low-poly.
 */
function buildSculptedIslandLandmass() {
  const group = new THREE.Group();
  const rng = mulberry32(707);

  const angularSegs = 96;
  const radialRings = 26;

  // 1. Contoured Top Meadow + Carved Riverbed Mesh
  const topPos = [];
  const topCol = [];

  const grid = [];
  for (let ir = 0; ir <= radialRings; ir++) {
    const frac = ir / radialRings;
    const ring = [];
    for (let ia = 0; ia < angularSegs; ia++) {
      const theta = (ia / angularSegs) * Math.PI * 2;
      const maxR = getCoastRadius(theta);
      // Slight interior vertex jitter (zero at center & rim so boundary stays watertight)
      const jitterR =
        ir > 0 && ir < radialRings ? (rng() - 0.5) * 0.09 : 0;
      const jitterA =
        ir > 0 && ir < radialRings ? (rng() - 0.5) * 0.02 : 0;
      const r = frac * maxR + jitterR;
      const x = Math.cos(theta + jitterA) * r;
      const z = Math.sin(theta + jitterA) * r;
      const y = ir === 0 ? sampleIslandHeight(0, 0) : sampleIslandHeight(x, z);
      ring.push([x, y, z]);
    }
    grid.push(ring);
  }

  const cMeadowA = new THREE.Color('#64c86b');
  const cMeadowB = new THREE.Color('#57ba62');
  const cMeadowSun = new THREE.Color('#77d375');
  const cHighLawn = new THREE.Color('#69be5e');
  const cMossBank = new THREE.Color('#4aa35a');
  const cRiverBed = new THREE.Color('#9c8e78');
  const cTmp = new THREE.Color();

  const pickMeadowColor = (p1, p2, p3) => {
    const cx = (p1[0] + p2[0] + p3[0]) / 3;
    const cy = (p1[1] + p2[1] + p3[1]) / 3;
    const cz = (p1[2] + p2[2] + p3[2]) / 3;

    const inRiverZone =
      (cz >= 0.8 && cz <= 8.8 && Math.abs(cx - getRiverCenterX(cz)) < 1.15) ||
      Math.hypot(cx - (-1.65), cz - 1.05) < 1.4;

    if (inRiverZone && cy < 1.52) {
      cTmp.copy(cRiverBed).offsetHSL(0, 0, (rng() - 0.5) * 0.04);
      return cTmp;
    }
    if (inRiverZone && cy < 1.72) {
      cTmp.copy(cMossBank).offsetHSL(0, 0, (rng() - 0.5) * 0.04);
      return cTmp;
    }
    if (cy > 2.08) {
      cTmp.copy(cHighLawn).lerp(cMeadowSun, rng() * 0.45);
      return cTmp;
    }
    const pick = rng();
    if (pick < 0.36) cTmp.copy(cMeadowA);
    else if (pick < 0.72) cTmp.copy(cMeadowB);
    else cTmp.copy(cMeadowSun);
    cTmp.offsetHSL((rng() - 0.5) * 0.015, 0, (rng() - 0.5) * 0.03);
    return cTmp;
  };

  // Center fan + concentric quad rings (note winding order for upward +Y normals)
  const centerPt = [0, sampleIslandHeight(0, 0), 0];
  for (let ia = 0; ia < angularSegs; ia++) {
    const next = (ia + 1) % angularSegs;
    const p1 = grid[1][next];
    const p2 = grid[1][ia];
    pushTri(topPos, topCol, centerPt, p1, p2, pickMeadowColor(centerPt, p1, p2));
  }

  for (let ir = 1; ir < radialRings; ir++) {
    for (let ia = 0; ia < angularSegs; ia++) {
      const next = (ia + 1) % angularSegs;
      const a = grid[ir][ia];
      const b = grid[ir][next];
      const c = grid[ir + 1][next];
      const d = grid[ir + 1][ia];
      const col1 = pickMeadowColor(a, c, b).clone();
      const col2 = pickMeadowColor(a, d, c).clone();
      pushTri(topPos, topCol, a, b, c, col1);
      pushTri(topPos, topCol, a, c, d, col2);
    }
  }

  const topGeo = new THREE.BufferGeometry();
  topGeo.setAttribute('position', new THREE.Float32BufferAttribute(topPos, 3));
  topGeo.setAttribute('color', new THREE.Float32BufferAttribute(topCol, 3));
  smoothNormals(topGeo);

  const topMesh = new THREE.Mesh(
    topGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.85,
      metalness: 0,
    })
  );
  topMesh.castShadow = true;
  topMesh.receiveShadow = true;
  group.add(topMesh);

  // 2. Overhanging Turf Lip + Stratified Soil Cliff + Craggy Multi-Ridge Rocky Underside
  const hullPos = [];
  const hullCol = [];

  const rimRing = grid[radialRings];
  const turfLipRing = [];
  const turfUnderRing = [];
  const soilMidRing = [];
  const soilBotRing = [];

  for (let ia = 0; ia < angularSegs; ia++) {
    const [rx, ry, rz] = rimRing[ia];
    const r = Math.hypot(rx, rz);
    const ux = rx / r;
    const uz = rz / r;
    const lipJit = (rng() - 0.5) * 0.14;

    turfLipRing.push([
      rx + ux * (0.28 + lipJit),
      ry - 0.24 + (rng() - 0.5) * 0.08,
      rz + uz * (0.28 + lipJit),
    ]);
    turfUnderRing.push([
      rx - ux * 0.06,
      ry - 0.52 + (rng() - 0.5) * 0.08,
      rz - uz * 0.06,
    ]);
    soilMidRing.push([
      rx - ux * (0.24 + (rng() - 0.5) * 0.12),
      ry - 0.96 + (rng() - 0.5) * 0.1,
      rz - uz * (0.24 + (rng() - 0.5) * 0.12),
    ]);
    soilBotRing.push([
      rx - ux * (0.48 + (rng() - 0.5) * 0.16),
      0.18 + (rng() - 0.5) * 0.16,
      rz - uz * (0.48 + (rng() - 0.5) * 0.16),
    ]);
  }

  const wfAngle = Math.atan2(7.52, -2.92);
  const cTurfLip = new THREE.Color('#52b45d');
  const cTurfShade = new THREE.Color('#439a4e');
  const cSoilUpper = new THREE.Color('#b47d54');
  const cSoilLower = new THREE.Color('#966341');
  const cWetCliff = new THREE.Color('#7a6f68');

  const stitchRings = (upper, lower, baseColA, baseColB, wetCheck = false) => {
    for (let ia = 0; ia < angularSegs; ia++) {
      const next = (ia + 1) % angularSegs;
      const theta = ((ia + 0.5) / angularSegs) * Math.PI * 2;
      let dWf = Math.abs(theta - wfAngle);
      if (dWf > Math.PI) dWf = Math.PI * 2 - dWf;
      const isSpillway = wetCheck && dWf < 0.16;

      const c1 = (isSpillway ? cWetCliff : baseColA).clone().offsetHSL(0, 0, (rng() - 0.5) * 0.035);
      const c2 = (isSpillway ? cWetCliff : baseColB).clone().offsetHSL(0, 0, (rng() - 0.5) * 0.035);
      // Outward-facing normal winding
      pushQuad(hullPos, hullCol, upper[ia], lower[ia], lower[next], upper[next], c1, c2);
    }
  };

  stitchRings(rimRing, turfLipRing, cTurfLip, cTurfLip, true);
  stitchRings(turfLipRing, turfUnderRing, cTurfShade, cTurfShade, true);
  stitchRings(turfUnderRing, soilMidRing, cSoilUpper, cSoilUpper, true);
  stitchRings(soilMidRing, soilBotRing, cSoilLower, cSoilLower, true);

  // Sculpted multi-ridge craggy rocky underside rings tapering to asymmetric keel tip
  const rockDepthSteps = [
    { y: -0.65, scale: 0.94, crag: 0.45 },
    { y: -1.65, scale: 0.86, crag: 0.62 },
    { y: -2.85, scale: 0.74, crag: 0.68 },
    { y: -4.15, scale: 0.59, crag: 0.64 },
    { y: -5.45, scale: 0.43, crag: 0.52 },
    { y: -6.75, scale: 0.27, crag: 0.38 },
    { y: -7.85, scale: 0.13, crag: 0.22 },
  ];

  const rockRings = [soilBotRing];
  rockDepthSteps.forEach((step, idx) => {
    const ring = [];
    for (let ia = 0; ia < angularSegs; ia++) {
      const theta = (ia / angularSegs) * Math.PI * 2;
      const baseR = getCoastRadius(theta) * 0.92 * step.scale;
      // Asymmetric rocky ribs & cliff ledges
      const rib =
        0.48 * Math.cos(4 * theta + 0.6) +
        0.32 * Math.sin(6 * theta - 0.9) +
        0.24 * Math.cos(9 * theta + idx * 0.7);
      const r = Math.max(0.25, baseR + rib * step.crag * 1.35 + (rng() - 0.5) * 0.5);
      // Slight keel drift for natural hand-sculpted silhouette
      const driftX = 0.18 * (idx / rockDepthSteps.length);
      const driftZ = -0.14 * (idx / rockDepthSteps.length);
      const y = step.y + (rng() - 0.5) * 0.24 + (rib > 0.35 ? 0.18 : 0);
      ring.push([Math.cos(theta) * r + driftX, y, Math.sin(theta) * r + driftZ]);
    }
    rockRings.push(ring);
  });

  const cRockWarm = new THREE.Color('#b58d79');
  const cRockMid = new THREE.Color('#9f7868');
  const cRockSlate = new THREE.Color('#886a5e');
  const cRockOchre = new THREE.Color('#c29a82');
  const cStrata = new THREE.Color('#6a4e42');
  const pickRockCol = (y = 0) => {
    const r = rng();
    const base =
      r < 0.32 ? cRockWarm : r < 0.64 ? cRockMid : r < 0.84 ? cRockSlate : cRockOchre;
    const col = base.clone().offsetHSL((rng() - 0.5) * 0.012, 0, (rng() - 0.5) * 0.035);
    // Horizontal sedimentary banding, like the layered cliff faces in the reference
    if (Math.sin(y * 3.6 + rng() * 0.6) > 0.35) col.lerp(cStrata, 0.45);
    return col;
  };

  for (let ir = 0; ir < rockRings.length - 1; ir++) {
    const upper = rockRings[ir];
    const lower = rockRings[ir + 1];
    for (let ia = 0; ia < angularSegs; ia++) {
      const next = (ia + 1) % angularSegs;
      pushQuad(
        hullPos,
        hullCol,
        upper[ia],
        lower[ia],
        lower[next],
        upper[next],
        pickRockCol((upper[ia][1] + lower[ia][1]) / 2),
        pickRockCol((upper[next][1] + lower[next][1]) / 2)
      );
    }
  }

  // Close bottom keel apex
  const lastRing = rockRings[rockRings.length - 1];
  const keelApex = [0.22, -8.75, -0.15];
  for (let ia = 0; ia < angularSegs; ia++) {
    const next = (ia + 1) % angularSegs;
    pushTri(hullPos, hullCol, lastRing[ia], keelApex, lastRing[next], pickRockCol());
  }

  const hullGeo = new THREE.BufferGeometry();
  hullGeo.setAttribute('position', new THREE.Float32BufferAttribute(hullPos, 3));
  hullGeo.setAttribute('color', new THREE.Float32BufferAttribute(hullCol, 3));
  smoothNormals(hullGeo);

  const hullMesh = new THREE.Mesh(
    hullGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0,
    })
  );
  hullMesh.castShadow = true;
  hullMesh.receiveShadow = true;
  group.add(hullMesh);

  // Secondary craggy hanging rock buttresses & mid-cliff splash outcrop
  const cragSpecs = [
    { pos: [-4.4, -2.5, 3.2], r: 2.6, h: 4.4, rotZ: 0.18, seed: 51, color: '#9c7666' },
    { pos: [4.5, -2.4, 1.8], r: 2.5, h: 4.3, rotZ: -0.2, seed: 52, color: '#ad8674' },
    { pos: [0.6, -3.4, -4.2], r: 2.9, h: 4.8, rotZ: 0.09, seed: 53, color: '#936f61' },
    { pos: [-2.95, -1.75, 7.25], r: 0.95, h: 1.45, rotZ: 0.12, seed: 54, color: '#847870' }, // Mid-waterfall rock shelf
  ];
  cragSpecs.forEach((s) => {
    const cRng = mulberry32(s.seed);
    const geo = new THREE.ConeGeometry(s.r, s.h, 8, 3);
    geo.rotateX(Math.PI);
    const p = geo.attributes.position;
    const map = new Map();
    for (let i = 0; i < p.count; i++) {
      const k = `${Math.round(p.getX(i) * 1e3)},${Math.round(p.getY(i) * 1e3)},${Math.round(p.getZ(i) * 1e3)}`;
      if (!map.has(k)) {
        map.set(k, [(cRng() - 0.5) * 0.55, (cRng() - 0.5) * 0.3, (cRng() - 0.5) * 0.55]);
      }
      const off = map.get(k);
      p.setXYZ(i, p.getX(i) + off[0], p.getY(i) + off[1], p.getZ(i) + off[2]);
    }
    geo.computeVertexNormals();
    const m = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({ color: s.color, roughness: 0.89, flatShading: true })
    );
    m.position.set(...s.pos);
    m.rotation.z = s.rotZ;
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
  });

  return group;
}

/**
 * Sculpts a stylized multi-ridge low-poly alpine peak with sharp rocky aretes,
 * concave snow couloirs, stepped cliff benches, and natural slope-aware rock-to-snow vertex colors.
 */
function buildAlpinePeakMesh({
  baseRadius = 3.95,
  height = 5.35,
  radialSegs = 28,
  heightRings = 15,
  snowStartFrac = 0.56,
  leanX = 0.24,
  leanZ = -0.18,
  seed = 303,
}) {
  const rng = mulberry32(seed);
  const rings = [];

  for (let ih = 0; ih < heightRings; ih++) {
    const t = ih / heightRings; // 0 .. ~0.93
    // Slightly concave alpine profile with subtle cliff bench steps
    const bench = Math.sin(t * Math.PI * 5) * 0.032 * (1 - t);
    const profile = Math.pow(1 - t, 0.92) + bench;

    const ring = [];
    for (let ia = 0; ia < radialSegs; ia++) {
      const theta = (ia / radialSegs) * Math.PI * 2;
      // Sharp ridge ribs (+cos) alternating with concave snow couloir gullies (-cos)
      const ridge =
        0.24 * Math.cos(3 * theta + seed * 0.4) +
        0.16 * Math.cos(5 * theta - 1.15) +
        0.09 * Math.sin(8 * theta + 1.9);

      const jitter = ih > 0 ? (rng() - 0.5) * 0.14 * (1 - t * 0.6) : (rng() - 0.5) * 0.18;
      const r = Math.max(0.08, baseRadius * profile * (1 + ridge * (0.55 + 0.45 * t)) + jitter);

      const x = Math.cos(theta) * r + leanX * Math.pow(t, 1.3);
      const z = Math.sin(theta) * r + leanZ * Math.pow(t, 1.3);
      const y = height * t + (ih > 0 ? (rng() - 0.5) * 0.12 * (1 - t) : -0.15);

      ring.push({ pt: [x, y, z], ridge, theta, t });
    }
    rings.push(ring);
  }

  const summitPt = [leanX, height, leanZ];
  const positions = [];
  const colors = [];

  const cSnowSun = new THREE.Color('#ffffff');
  const cSnowWarm = new THREE.Color('#f6fafe');
  const cSnowCool = new THREE.Color('#d9ecfb');
  const cRockLight = new THREE.Color('#c29c87');
  const cRockMid = new THREE.Color('#a88371');
  const cRockSteep = new THREE.Color('#8f7063');
  const cFoothillMoss = new THREE.Color('#719c5b');

  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  const norm = new THREE.Vector3();

  const addAlpineTri = (p1, p2, p3, avgRidge, avgT) => {
    vA.set(...p1);
    vB.set(...p2);
    vC.set(...p3);
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    norm.crossVectors(e1, e2).normalize();

    // Snow clings lower inside concave gullies (avgRidge < 0), while steep rocky ribs punch higher up;
    // clamp avgT >= 0.44 so stray isolated snow facets never appear down on the lower brown foothills.
    const snowLine =
      snowStartFrac +
      avgRidge * 0.22 -
      Math.max(0, norm.y - 0.36) * 0.16 +
      (rng() - 0.5) * 0.03;

    let col;
    if (avgT >= 0.44 && avgT >= snowLine) {
      const sunDot = norm.x * 0.55 + norm.y * 0.65 + norm.z * 0.45;
      col = (sunDot > 0.38 ? cSnowSun : sunDot > 0.05 ? cSnowWarm : cSnowCool).clone();
      col.offsetHSL(0, 0, (rng() - 0.5) * 0.02);
    } else if (avgT < 0.14 && norm.y > 0.36 && rng() < 0.48) {
      col = cFoothillMoss.clone().offsetHSL((rng() - 0.5) * 0.02, 0, (rng() - 0.5) * 0.04);
    } else {
      const steep = norm.y < 0.32;
      const sunDot = norm.x * 0.55 + norm.z * 0.45;
      const base = steep ? cRockSteep : sunDot > 0.15 ? cRockLight : cRockMid;
      col = base.clone().offsetHSL((rng() - 0.5) * 0.015, 0, (rng() - 0.5) * 0.04);
    }

    pushTri(positions, colors, p1, p2, p3, col);
  };

  for (let ih = 0; ih < heightRings - 1; ih++) {
    const lower = rings[ih];
    const upper = rings[ih + 1];
    for (let ia = 0; ia < radialSegs; ia++) {
      const next = (ia + 1) % radialSegs;
      const a = lower[ia];
      const b = lower[next];
      const c = upper[next];
      const d = upper[ia];

      addAlpineTri(
        a.pt,
        b.pt,
        c.pt,
        (a.ridge + b.ridge + c.ridge) / 3,
        (a.t + b.t + c.t) / 3
      );
      addAlpineTri(
        a.pt,
        c.pt,
        d.pt,
        (a.ridge + c.ridge + d.ridge) / 3,
        (a.t + c.t + d.t) / 3
      );
    }
  }

  // Summit pyramid fan
  const topRing = rings[heightRings - 1];
  for (let ia = 0; ia < radialSegs; ia++) {
    const next = (ia + 1) % radialSegs;
    const a = topRing[ia];
    const b = topRing[next];
    addAlpineTri(a.pt, b.pt, summitPt, (a.ridge + b.ridge) * 0.5, 0.97);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0,
      flatShading: true,
    })
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function smoothNormals(geo) {
  const pos = geo.attributes.position;
  const key = (i) =>
    `${Math.round(pos.getX(i) * 1e3)},${Math.round(pos.getY(i) * 1e3)},${Math.round(pos.getZ(i) * 1e3)}`;
  const acc = new Map();
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const c = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i);
    b.fromBufferAttribute(pos, i + 1);
    c.fromBufferAttribute(pos, i + 2);
    n.crossVectors(b.sub(a), c.sub(a));
    for (let v = 0; v < 3; v++) {
      const k = key(i + v);
      const s = acc.get(k) || new THREE.Vector3();
      s.add(n);
      acc.set(k, s);
    }
  }
  const out = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const s = acc.get(key(i)).clone().normalize();
    out[i * 3] = s.x;
    out[i * 3 + 1] = s.y;
    out[i * 3 + 2] = s.z;
  }
  geo.setAttribute('normal', new THREE.BufferAttribute(out, 3));
}

/**
 * Mount Fuji: a single symmetric stratovolcano with a concave exponential skirt, a truncated
 * crater, radial erosion gullies, and a ragged snow line with fingers of snow running down the gullies.
 * Built as one indexed, smooth-shaded vertex-colored mesh.
 */
function buildFujiMesh({
  baseRadius = 4.7,
  height = 3.9,
  radialSegs = 112,
  heightRings = 64,
  seed = 808,
}) {
  const rng = mulberry32(seed);
  const profile = [];
  for (let ih = 0; ih <= heightRings; ih++) {
    const t = ih / heightRings;
    profile.push({ t, r: baseRadius * (0.13 + 0.87 * Math.pow(1 - t, 1.7)), y: height * t - 0.25 });
  }
  const rimR = profile[profile.length - 1].r;
  profile.push({ t: 1, r: rimR * 0.8, y: height - 0.08 });
  profile.push({ t: 1, r: rimR * 0.45, y: height - 0.3 });
  profile.push({ t: 1, r: rimR * 0.15, y: height - 0.36 });

  const rock = [new THREE.Color('#6b5a50'), new THREE.Color('#85705f'), new THREE.Color('#574841')];
  const forest = new THREE.Color('#4f8a49');
  const snow = new THREE.Color('#f8fbff');
  const snowShade = new THREE.Color('#d3e3f4');
  const tmp = new THREE.Color();

  const positions = [];
  const colors = [];
  const smooth = (x, e0, e1) => THREE.MathUtils.smoothstep(x, e0, e1);

  profile.forEach((p) => {
    for (let ia = 0; ia < radialSegs; ia++) {
      const th = (ia / radialSegs) * Math.PI * 2;
      const gully =
        0.5 * Math.cos(9 * th + 0.8) + 0.32 * Math.cos(17 * th - 1.4) + 0.2 * Math.cos(31 * th + 2.2);
      const mid = Math.sin(Math.min(1, p.t) * Math.PI) * 0.6 + 0.15;
      const r = p.r * (1 + 0.04 * gully * mid) + (rng() - 0.5) * 0.03 * mid;
      positions.push(Math.cos(th) * r, p.y + (rng() - 0.5) * 0.02, Math.sin(th) * r);

      const snowLine = 0.6 + 0.075 * Math.cos(13 * th + 1.0) + 0.05 * Math.cos(27 * th) - 0.06 * gully;
      const s = smooth(p.t, snowLine - 0.025, snowLine + 0.025);
      const pick = 0.5 + 0.5 * Math.sin(th * 7 + p.t * 30);
      tmp.copy(rock[0]).lerp(rock[1], pick).lerp(rock[2], Math.max(0, -gully) * 0.5);
      tmp.lerp(forest, 1 - smooth(p.t, 0.08, 0.2));
      tmp.lerp(s > 0.5 ? snow : snowShade, s > 0 ? Math.min(1, s * 1.2) : 0);
      colors.push(tmp.r, tmp.g, tmp.b);
    }
  });
  const last = profile[profile.length - 1];
  positions.push(0, last.y - 0.02, 0);
  colors.push(snowShade.r, snowShade.g, snowShade.b);

  const idx = [];
  for (let i = 0; i < profile.length - 1; i++) {
    for (let ia = 0; ia < radialSegs; ia++) {
      const nx = (ia + 1) % radialSegs;
      const a = i * radialSegs + ia;
      const b = i * radialSegs + nx;
      const c = (i + 1) * radialSegs + nx;
      const d = (i + 1) * radialSegs + ia;
      idx.push(a, c, b, a, d, c);
    }
  }
  const center = profile.length * radialSegs;
  const lastBase = (profile.length - 1) * radialSegs;
  for (let ia = 0; ia < radialSegs; ia++) {
    idx.push(lastBase + ia, center, lastBase + ((ia + 1) % radialSegs));
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.92,
      metalness: 0,
      side: THREE.DoubleSide,
    })
  );
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

const FUJI_DIMS = { baseRadius: 4.7, height: 3.6 };

/**
 * Active-volcano effects parented to the mountain mesh (local coordinates): a glowing crater lava lake,
 * a pulsing lava dome, glowing lava streams running down the slopes, ballistic lava bombs, and smoke puffs.
 */
function createVolcanoLava({ baseRadius, height }) {
  const group = new THREE.Group();
  const profileR = (t) => baseRadius * (0.13 + 0.87 * Math.pow(1 - t, 1.7));
  const profileY = (t) => height * t - 0.25;
  const makeLavaMat = () =>
    new THREE.MeshStandardMaterial({
      color: '#ff8a1f',
      emissive: '#ff4a05',
      emissiveIntensity: 1.5,
      roughness: 0.5,
    });
  const disposables = [];

  const poolMat = makeLavaMat();
  const pool = new THREE.Mesh(new THREE.CircleGeometry(0.42, 20), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.y = height - 0.18;
  const mound = new THREE.Mesh(new THREE.IcosahedronGeometry(0.27, 1), poolMat);
  mound.position.y = height - 0.12;
  group.add(pool, mound);
  disposables.push(pool.geometry, mound.geometry, poolMat);

  // Lava flows: wide, irregular ribbons hugging the slope. They start narrow at the rim, spread into
  // lobed tongues downhill, and fade from a white-yellow molten core to a dark cooled crust at the edges.
  const FLOW_COLS = 9;
  const FLOW_ROWS = 44;
  const coreColors = ['#fff1a8', '#ffc83d', '#ff8a1f', '#e24a0c', '#7a2108'].map(
    (c) => new THREE.Color(c)
  );
  const flowDefs = [
    { ang: 0.35, reach: 0.3, wide: 1.0 },
    { ang: 1.35, reach: 0.42, wide: 0.7 },
    { ang: 2.2, reach: 0.26, wide: 1.15 },
    { ang: 3.45, reach: 0.38, wide: 0.85 },
    { ang: 4.55, reach: 0.28, wide: 1.1 },
    { ang: 5.5, reach: 0.4, wide: 0.75 },
  ];
  const tmpCol = new THREE.Color();
  const streams = flowDefs.map((def, i) => {
    const positions = [];
    const colors = [];
    const indices = [];
    for (let k = 0; k <= FLOW_ROWS; k++) {
      const u = k / FLOW_ROWS;
      const t = 0.99 - u * (0.99 - def.reach);
      const meander = 0.09 * Math.sin(u * 7 + i * 1.9) + 0.05 * Math.sin(u * 17 + i);
      const baseR = profileR(t) + 0.09 + (1 - t) * 0.05;
      const noise = 1 + 0.28 * Math.sin(k * 1.7 + i * 2.1) + 0.14 * Math.sin(k * 4.3 + i);
      let halfW = (0.05 + 0.26 * Math.pow(u, 0.75)) * def.wide * noise;
      // rounded, lobed tongue at the flow front
      if (u > 0.86) halfW *= Math.sqrt(Math.max(0.02, 1 - (u - 0.86) / 0.14));
      const heat = 1 - u * 0.55 + 0.18 * Math.sin(u * 20 + i * 3);
      for (let c = 0; c < FLOW_COLS; c++) {
        const s = (c / (FLOW_COLS - 1)) * 2 - 1;
        const th = def.ang + meander + (s * halfW) / baseR;
        const lift = 0.1 - Math.abs(s) * 0.04;
        positions.push(Math.cos(th) * baseR, profileY(t) + lift, Math.sin(th) * baseR);
        const edge = Math.abs(s);
        const coolness = THREE.MathUtils.clamp(edge * 1.15 + (1 - heat) * 0.7, 0, 0.999);
        const f = coolness * (coreColors.length - 1);
        const lo = Math.floor(f);
        tmpCol.copy(coreColors[lo]).lerp(coreColors[lo + 1], f - lo);
        colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
      }
    }
    for (let k = 0; k < FLOW_ROWS; k++) {
      for (let c = 0; c < FLOW_COLS - 1; c++) {
        const a = k * FLOW_COLS + c;
        const b = a + 1;
        const d = a + FLOW_COLS;
        indices.push(a, d, b, b, d, d + 1);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      fog: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    group.add(new THREE.Mesh(geo, mat));
    disposables.push(geo, mat);
    return { mat };
  });

  const light = new THREE.PointLight('#ff6a1a', 5, 9, 2);
  light.position.y = height + 0.7;
  group.add(light);

  // Lava bombs thrown out of the crater
  const count = 44;
  const pos = new Float32Array(count * 3);
  const vel = new Float32Array(count * 3);
  const age = new Float32Array(count);
  const life = new Float32Array(count);
  const respawn = (i, startAge) => {
    const a = Math.random() * Math.PI * 2;
    const h = 0.25 + Math.random() * 0.55;
    pos[i * 3] = Math.cos(a) * 0.1;
    pos[i * 3 + 1] = height - 0.1;
    pos[i * 3 + 2] = Math.sin(a) * 0.1;
    vel[i * 3] = Math.cos(a) * h;
    vel[i * 3 + 1] = 1.9 + Math.random() * 1.3;
    vel[i * 3 + 2] = Math.sin(a) * h;
    life[i] = 1.2 + Math.random() * 1.0;
    age[i] = startAge;
  };
  for (let i = 0; i < count; i++) respawn(i, Math.random() * 1.5);
  const bombGeo = new THREE.BufferGeometry();
  bombGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const bombMat = new THREE.PointsMaterial({
    color: '#ff8a2b',
    size: 0.16,
    transparent: true,
    opacity: 0.95,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: false,
  });
  const bombs = new THREE.Points(bombGeo, bombMat);
  bombs.frustumCulled = false;
  group.add(bombs);
  disposables.push(bombGeo, bombMat);

  // Smoke plume
  const puffGeo = new THREE.IcosahedronGeometry(1, 1);
  const puffs = Array.from({ length: 6 }, (_, i) => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#4b4650',
      roughness: 1,
      transparent: true,
      opacity: 0.4,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(puffGeo, mat);
    group.add(mesh);
    disposables.push(mat);
    return { mesh, mat, phase: i / 6 };
  });
  disposables.push(puffGeo);

  return {
    group,
    animate(elapsed, dt) {
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.4);
      poolMat.emissiveIntensity = 1.5 + pulse * 1.0;
      mound.scale.set(1 + 0.14 * pulse, 0.6 + 0.3 * pulse, 1 + 0.14 * pulse);
      streams.forEach((s, i) => {
        s.mat.color.setScalar(0.82 + 0.18 * Math.sin(elapsed * 1.8 - i * 1.3));
      });
      light.intensity = 4 + pulse * 3;

      for (let i = 0; i < count; i++) {
        age[i] += dt;
        vel[i * 3 + 1] -= 2.4 * dt;
        pos[i * 3] += vel[i * 3] * dt;
        pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
        pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
        if (age[i] > life[i]) respawn(i, 0);
      }
      bombGeo.attributes.position.needsUpdate = true;

      puffs.forEach((p) => {
        const u = (elapsed * 0.16 + p.phase) % 1;
        p.mesh.position.set(0.5 * u, height + 0.1 + u * 2.4, 0.2 * u);
        p.mesh.scale.setScalar(0.22 + u * 0.75);
        p.mat.opacity = (1 - u) * 0.45;
      });
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}

function createAlpineMountainMassif() {
  const massif = new THREE.Group();

  const fuji = buildFujiMesh({ ...FUJI_DIMS });
  fuji.position.set(0.2, 2.1, -4.4);
  massif.add(fuji);
  const lava = createVolcanoLava(FUJI_DIMS);
  fuji.add(lava.group);

  // Low craggy foothill ridges flanking the volcano (no snow)
  [
    { x: -3.4, z: -6.6, r: 1.7, h: 2.0, seed: 411, lean: -0.2 },
    { x: 3.8, z: -6.2, r: 1.5, h: 1.7, seed: 412, lean: 0.2 },
  ].forEach((s) => {
    const ridge = buildAlpinePeakMesh({
      baseRadius: s.r,
      height: s.h,
      radialSegs: 18,
      heightRings: 9,
      snowStartFrac: 2,
      leanX: s.lean,
      leanZ: 0,
      seed: s.seed,
    });
    ridge.position.set(s.x, 2.0, s.z);
    massif.add(ridge);
  });

  return { group: massif, animate: lava.animate, dispose: lava.dispose };
}

/**
 * Refined arched wooden footbridge with cut-stone bank abutments, laminated arch stringers,
 * 11 multi-tone cambered wooden planks, finial-capped posts, double rails, and bridge lantern.
 */
function createWoodenBridge() {
  const bridge = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    color: '#9aa5b1',
    roughness: 0.88,
    flatShading: true,
  });
  const stoneCapMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.84,
    flatShading: true,
  });
  const darkTimberMat = new THREE.MeshStandardMaterial({
    color: '#6b442a',
    roughness: 0.85,
    flatShading: true,
  });
  const plankMats = ['#c48e5c', '#ad7647', '#b98352'].map(
    (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.78, flatShading: true })
  );

  // Stone masonry abutments anchored into both riverbanks
  [-1.08, 1.08].forEach((x) => {
    const abutment = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 1.24), stoneMat);
    abutment.position.set(x, -0.05, 0);
    abutment.castShadow = true;
    abutment.receiveShadow = true;
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.3), stoneCapMat);
    cap.position.set(x, 0.15, 0);
    cap.receiveShadow = true;
    bridge.add(abutment, cap);
  });

  // Twin curved laminated timber arch ribs underneath the planks
  [-0.42, 0.42].forEach((z) => {
    const archCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-1.05, 0.08, z),
      new THREE.Vector3(-0.52, 0.25, z),
      new THREE.Vector3(0, 0.31, z),
      new THREE.Vector3(0.52, 0.25, z),
      new THREE.Vector3(1.05, 0.08, z),
    ]);
    const rib = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 12, 0.045, 6, false), darkTimberMat);
    rib.castShadow = true;
    bridge.add(rib);
  });

  // Eleven individual multi-tone cambered wooden planks
  const plankCount = 11;
  for (let i = 0; i < plankCount; i++) {
    const u = i / (plankCount - 1) - 0.5; // -0.5 .. 0.5
    const x = u * 2.02;
    const archY = Math.cos(u * Math.PI) * 0.22;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(0.155, 0.055, 1.06 + ((i % 2) * 0.03)),
      plankMats[i % plankMats.length]
    );
    plank.position.set(x, 0.14 + archY, 0);
    plank.rotation.z = -Math.sin(u * Math.PI) * 0.21;
    plank.castShadow = true;
    plank.receiveShadow = true;
    bridge.add(plank);
  }

  // Six chamfered railing posts with pyramid caps + curved top & mid handrails
  const postXs = [-0.96, -0.48, 0, 0.48, 0.96];
  [-0.48, 0.48].forEach((z) => {
    const railPtsTop = [];
    const railPtsMid = [];
    postXs.forEach((x) => {
      const u = x / 2.02;
      const archY = Math.cos(u * Math.PI) * 0.22;
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.044, 0.48, 6), darkTimberMat);
      post.position.set(x, 0.38 + archY, z);
      post.castShadow = true;
      const cap = new THREE.Mesh(new THREE.ConeGeometry(0.058, 0.07, 4), plankMats[0]);
      cap.rotation.y = Math.PI / 4;
      cap.position.set(x, 0.64 + archY, z);
      bridge.add(post, cap);

      railPtsTop.push(new THREE.Vector3(x, 0.58 + archY, z));
      railPtsMid.push(new THREE.Vector3(x, 0.38 + archY, z));
    });

    const topRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsTop), 14, 0.026, 5, false),
      plankMats[1]
    );
    const midRail = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(railPtsMid), 14, 0.02, 5, false),
      darkTimberMat
    );
    topRail.castShadow = true;
    bridge.add(topRail, midRail);
  });

  // Small warm hanging lantern on the bridge center post
  const lanternArm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.22, 0.16), darkTimberMat);
  lanternArm.position.set(0, 0.92, -0.52);
  const lanternGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.085, 0),
    new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#f59e0b',
      emissiveIntensity: 0.75,
      flatShading: true,
    })
  );
  lanternGlow.position.set(0, 0.84, -0.58);
  bridge.add(lanternArm, lanternGlow);

  return bridge;
}

/**
 * Builds the winding river ribbon mesh inside the carved river gorge and the 3D curved
 * parabolic waterfall cascade pouring off the front-left cliff notch.
 */
function createRiverAndWaterfallSystem(swayCallbacks) {
  const group = new THREE.Group();

  // Flowing stylized turquoise water CanvasTexture with foam ribbons
  const wfCanvas = document.createElement('canvas');
  wfCanvas.width = 128;
  wfCanvas.height = 256;
  const ctx = wfCanvas.getContext('2d');
  const bgGrad = ctx.createLinearGradient(0, 0, 128, 0);
  bgGrad.addColorStop(0, '#38bdf8');
  bgGrad.addColorStop(0.25, '#0ea5e9');
  bgGrad.addColorStop(0.5, '#22d3ee');
  bgGrad.addColorStop(0.75, '#0284c7');
  bgGrad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 128, 256);

  // Soft aqua streaks & whitewater foam highlights
  ctx.fillStyle = 'rgba(186, 230, 253, 0.65)';
  ctx.fillRect(10, 0, 16, 256);
  ctx.fillRect(58, 0, 20, 256);
  ctx.fillRect(98, 0, 14, 256);

  ctx.fillStyle = 'rgba(240, 249, 255, 0.92)';
  [
    [14, 18, 9, 46],
    [62, 74, 11, 58],
    [36, 138, 8, 44],
    [100, 182, 9, 52],
    [64, 210, 10, 38],
  ].forEach(([x, y, w, h]) => ctx.fillRect(x, y, w, h));

  const wfTex = new THREE.CanvasTexture(wfCanvas);
  wfTex.wrapS = THREE.RepeatWrapping;
  wfTex.wrapT = THREE.RepeatWrapping;
  wfTex.repeat.set(1, 2.3);
  wfTex.colorSpace = THREE.SRGBColorSpace;

  const riverTex = wfTex.clone();
  riverTex.needsUpdate = true;
  riverTex.wrapS = THREE.RepeatWrapping;
  riverTex.wrapT = THREE.RepeatWrapping;
  riverTex.repeat.set(1, 2.2);
  riverTex.colorSpace = THREE.SRGBColorSpace;

  // 1. Mountain Spring Pool sitting inside the carved spring basin
  const pondMat = new THREE.MeshStandardMaterial({
    color: '#29b6f6',
    emissive: '#0369a1',
    emissiveIntensity: 0.2,
    roughness: 0.16,
    metalness: 0.08,
    transparent: true,
    opacity: 0.92,
    flatShading: true,
  });
  const pond = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.0, 0.08, 12), pondMat);
  pond.position.set(-1.65, 1.57, 1.05);
  group.add(pond);

  // Concentric animated ripple ring on the spring pool
  const pondRippleMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#bae6fd',
    emissiveIntensity: 0.25,
    roughness: 0.3,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
  });
  const pondRipple = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.5, 14), pondRippleMat);
  pondRipple.rotation.x = -Math.PI / 2;
  pondRipple.position.set(-1.65, 1.615, 1.05);
  group.add(pondRipple);

  // 2. Winding River Ribbon Mesh following getRiverCenterX(z) inside the carved river gorge
  const rLenSegs = 20;
  const rWidSegs = 4;
  const rVerts = [];
  const rUvs = [];
  const rIndices = [];

  for (let iz = 0; iz <= rLenSegs; iz++) {
    const v = iz / rLenSegs;
    const z = 1.05 + v * 6.52; // 1.05 -> 7.57 (cliff spillway)
    const cx = getRiverCenterX(z);
    // Gentle downstream hydraulic slope from 1.57 down to 1.47 at spillway lip
    const wy = 1.57 - Math.pow(v, 1.6) * 0.1;
    const halfW = 0.58 + Math.sin(v * Math.PI * 2) * 0.06;

    for (let ix = 0; ix <= rWidSegs; ix++) {
      const u = ix / rWidSegs;
      const offset = (u - 0.5) * 2 * halfW;
      const rippleY = (ix > 0 && ix < rWidSegs ? 0.015 * Math.sin(iz * 1.3 + ix) : 0);
      rVerts.push(cx + offset, wy + rippleY, z);
      rUvs.push(u, v);
    }
  }
  for (let iz = 0; iz < rLenSegs; iz++) {
    for (let ix = 0; ix < rWidSegs; ix++) {
      const a = iz * (rWidSegs + 1) + ix;
      const b = a + 1;
      const c = a + (rWidSegs + 1);
      const d = c + 1;
      rIndices.push(a, c, b, b, c, d);
    }
  }
  const riverGeo = new THREE.BufferGeometry();
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(rVerts, 3));
  riverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(rUvs, 2));
  riverGeo.setIndex(rIndices);
  riverGeo.computeVertexNormals();

  const riverMat = new THREE.MeshStandardMaterial({
    color: '#7dd3fc',
    map: riverTex,
    emissive: '#0284c7',
    emissiveIntensity: 0.2,
    roughness: 0.16,
    metalness: 0.06,
    transparent: true,
    opacity: 0.93,
    flatShading: true,
  });
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  group.add(riverMesh);

  // 3. Curved 3D Parabolic Waterfall Cascade with longitudinal chute ridges & side thickness
  const wfDropSegs = 16;
  const wfWidSegs = 7;
  const wfVerts = [];
  const wfUvs = [];
  const wfIndices = [];
  const spillX = getRiverCenterX(7.55);
  const spillZ = 7.55;
  const spillY = 1.47;

  for (let iy = 0; iy <= wfDropSegs; iy++) {
    const v = iy / wfDropSegs; // 0 (lip) -> 1 (plunge pool)
    // Parabolic outward arc over the cliff lip + slight splash kick over mid-cliff rock shelf
    const shelfBump = Math.exp(-((v - 0.45) ** 2) / 0.012) * 0.18;
    const forward = 0.56 * Math.pow(v, 0.72) + shelfBump;
    const y = spillY - 5.65 * Math.pow(v, 1.2);
    const halfW = 0.56 + v * 0.22;

    for (let ix = 0; ix <= wfWidSegs; ix++) {
      const u = ix / wfWidSegs; // 0 .. 1
      const across = (u - 0.5) * 2; // -1 .. 1
      // Curved horseshoe cross-section + faceted chute ridges for volumetric depth
      const wrapBack = -(across * across) * 0.26;
      const chuteRidge = Math.sin(u * Math.PI * 5) * 0.055 * (1 - 0.3 * v);

      const wx = spillX + across * halfW * 0.96 - forward * 0.24;
      const wz = spillZ + forward * 0.97 + wrapBack + chuteRidge;
      wfVerts.push(wx, y, wz);
      wfUvs.push(u, 1 - v);
    }
  }
  for (let iy = 0; iy < wfDropSegs; iy++) {
    for (let ix = 0; ix < wfWidSegs; ix++) {
      const a = iy * (wfWidSegs + 1) + ix;
      const b = a + 1;
      const c = a + (wfWidSegs + 1);
      const d = c + 1;
      wfIndices.push(a, c, b, b, c, d);
    }
  }
  const wfGeo = new THREE.BufferGeometry();
  wfGeo.setAttribute('position', new THREE.Float32BufferAttribute(wfVerts, 3));
  wfGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wfUvs, 2));
  wfGeo.setIndex(wfIndices);
  wfGeo.computeVertexNormals();

  const waterfallMat = new THREE.MeshStandardMaterial({
    color: '#93ddfd',
    map: wfTex,
    emissive: '#0284c7',
    emissiveIntensity: 0.24,
    roughness: 0.18,
    metalness: 0.06,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  const waterfallMesh = new THREE.Mesh(wfGeo, waterfallMat);
  group.add(waterfallMesh);

  // 4. Crest whitewater rollers, mid-ledge spray, and animated plunge splash crown
  const foamMat = new THREE.MeshStandardMaterial({
    color: '#f4fbff',
    emissive: '#bae6fd',
    emissiveIntensity: 0.26,
    roughness: 0.55,
    transparent: true,
    opacity: 0.86,
    flatShading: true,
  });

  const crestRollers = [-0.34, 0, 0.34].map((ox, i) => {
    const puff = new THREE.Mesh(new THREE.IcosahedronGeometry(0.24 + (i === 1 ? 0.06 : 0), 1), foamMat);
    puff.position.set(spillX + ox, spillY + 0.04, spillZ + 0.08);
    puff.scale.set(1.2, 0.45, 0.85);
    group.add(puff);
    return puff;
  });

  // Mid-cliff rock shelf splash puffs
  const midSplash = new THREE.Mesh(new THREE.IcosahedronGeometry(0.34, 1), foamMat);
  midSplash.position.set(spillX - 0.12, -1.35, spillZ + 0.44);
  midSplash.scale.set(1.45, 0.45, 0.9);
  group.add(midSplash);

  // Plunge foam crown + expanding splash ring at bottom (framed cleanly above bottom HUD in Overview)
  const plungeX = spillX - 0.14;
  const plungeY = spillY - 5.62;
  const plungeZ = spillZ + 0.54;

  const mistPuffs = [
    { mesh: new THREE.Mesh(new THREE.IcosahedronGeometry(0.58, 1), foamMat), base: [plungeX, plungeY, plungeZ], phase: 0 },
    { mesh: new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), foamMat), base: [plungeX - 0.54, plungeY + 0.08, plungeZ - 0.14], phase: 1.4 },
    { mesh: new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), foamMat), base: [plungeX + 0.52, plungeY + 0.06, plungeZ + 0.08], phase: 2.7 },
    { mesh: new THREE.Mesh(new THREE.IcosahedronGeometry(0.32, 1), foamMat), base: [plungeX - 0.18, plungeY + 0.34, plungeZ + 0.36], phase: 4.0 },
    { mesh: new THREE.Mesh(new THREE.IcosahedronGeometry(0.3, 1), foamMat), base: [plungeX + 0.25, plungeY + 0.3, plungeZ + 0.32], phase: 5.1 },
  ];
  mistPuffs.forEach((p) => {
    p.mesh.position.set(...p.base);
    group.add(p.mesh);
  });

  const plungeRingMat = pondRippleMat.clone();
  const plungeRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.88, 16), plungeRingMat);
  plungeRing.rotation.x = -Math.PI / 2;
  plungeRing.position.set(plungeX, plungeY - 0.12, plungeZ);
  group.add(plungeRing);

  // 5. Riverbank boulders & swaying water reeds (3dviz-pro-max reeds kit)
  const bankRocks = [
    { pos: [-2.75, 1.56, 1.35], scale: 0.52, seed: 111, color: '#8c857d' },
    { pos: [-0.75, 1.62, 1.65], scale: 0.46, seed: 112, color: '#978e84' },
    { pos: [-3.18, 1.58, 5.65], scale: 0.48, seed: 113, color: '#888178' },
    { pos: [-1.78, 1.58, 6.15], scale: 0.44, seed: 114, color: '#948b82' },
    { pos: [spillX - 0.75, 1.52, 7.25], scale: 0.62, seed: 115, color: '#837b73' },
    { pos: [spillX + 0.74, 1.52, 7.3], scale: 0.58, seed: 116, color: '#8f867d' },
  ];
  bankRocks.forEach((br) => {
    const rc = createRockCluster({ count: 5, seed: br.seed, spread: 0.75, rock: br.color });
    rc.group.position.set(...br.pos);
    rc.group.scale.setScalar(br.scale);
    rc.group.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    group.add(rc.group);
  });

  const reedSpots = [
    { pos: [-0.82, 1.52, 0.78], count: 22, height: 0.85, spread: 0.36, seed: 21 },
    { pos: [-2.55, 1.5, 2.25], count: 20, height: 0.78, spread: 0.34, seed: 22 },
    { pos: [-1.55, 1.5, 2.95], count: 18, height: 0.74, spread: 0.32, seed: 23 },
    { pos: [-3.22, 1.48, 6.45], count: 20, height: 0.8, spread: 0.34, seed: 24 },
  ];
  reedSpots.forEach((rs) => {
    const reeds = createReeds({
      count: rs.count,
      seed: rs.seed,
      spread: rs.spread,
      height: rs.height,
      blade: '#6fa352',
    });
    reeds.group.position.set(...rs.pos);
    group.add(reeds.group);
    if (reeds.animate) swayCallbacks.push(reeds.animate);
  });

  // 6. Arched Wooden Footbridge spanning bank-to-bank at z = 4.25
  const bridge = createWoodenBridge();
  bridge.position.set(getRiverCenterX(4.25), 1.66, 4.25);
  bridge.rotation.y = -0.19;
  group.add(bridge);

  return {
    group,
    animate(elapsed, dt) {
      wfTex.offset.y += dt * 1.05;
      riverTex.offset.y -= dt * 0.48;
      waterfallMat.emissiveIntensity = 0.22 + Math.sin(elapsed * 3.2) * 0.05;

      // Pond & plunge ripple rings expand and fade cyclically
      const ripplePhase = (elapsed * 0.55) % 1;
      pondRipple.scale.setScalar(0.65 + ripplePhase * 1.15);
      pondRippleMat.opacity = (1 - ripplePhase) * 0.55;

      const plungePhase = ((elapsed * 0.75) + 0.4) % 1;
      plungeRing.scale.setScalar(0.75 + plungePhase * 1.1);
      plungeRingMat.opacity = (1 - plungePhase) * 0.65;

      crestRollers.forEach((puff, idx) => {
        const s = 1 + Math.sin(elapsed * 4.4 + idx * 1.3) * 0.12;
        puff.scale.set(1.2 * s, 0.45 * s, 0.85 * s);
      });
      midSplash.scale.set(
        1.45 * (1 + Math.sin(elapsed * 5.0) * 0.1),
        0.45,
        0.9 * (1 + Math.cos(elapsed * 4.6) * 0.1)
      );

      mistPuffs.forEach((p, idx) => {
        const s = 1 + Math.sin(elapsed * 3.1 + p.phase) * 0.17;
        p.mesh.scale.set(s * 1.15, s * 0.62, s);
        p.mesh.position.y = p.base[1] + Math.sin(elapsed * 2.4 + idx) * 0.1;
      });
    },
    dispose() {
      wfTex.dispose();
      riverTex.dispose();
      wfGeo.dispose();
      riverGeo.dispose();
    },
  };
}

function createSatelliteIslet({ radius, depth, seed, deco }) {
  const group = new THREE.Group();
  const rng = mulberry32(seed);

  const jitterMeshGeo = (geo, amtXZ, amtY, s) => {
    const r = mulberry32(s);
    const p = geo.attributes.position;
    const m = new Map();
    for (let i = 0; i < p.count; i++) {
      const k = `${Math.round(p.getX(i) * 1e3)},${Math.round(p.getY(i) * 1e3)},${Math.round(p.getZ(i) * 1e3)}`;
      if (!m.has(k)) {
        m.set(k, [(r() - 0.5) * 2 * amtXZ, (r() - 0.5) * 2 * amtY, (r() - 0.5) * 2 * amtXZ]);
      }
      const o = m.get(k);
      p.setXYZ(i, p.getX(i) + o[0], p.getY(i) + o[1], p.getZ(i) + o[2]);
    }
    geo.computeVertexNormals();
    return geo;
  };

  // Sculpted rocky cone underside
  const rockGeo = jitterMeshGeo(
    new THREE.ConeGeometry(radius * 0.94, depth, 9, 3),
    radius * 0.24,
    depth * 0.12,
    seed
  );
  rockGeo.rotateX(Math.PI);
  const rock = new THREE.Mesh(
    rockGeo,
    new THREE.MeshStandardMaterial({ color: '#a68070', roughness: 0.88, flatShading: true })
  );
  rock.position.y = -depth * 0.5 - 0.12;
  rock.castShadow = true;
  rock.receiveShadow = true;
  group.add(rock);

  // Warm soil layer
  const soilGeo = jitterMeshGeo(
    new THREE.CylinderGeometry(radius * 0.98, radius * 0.9, 0.34, 9, 1),
    radius * 0.1,
    0.05,
    seed + 5
  );
  const soil = new THREE.Mesh(
    soilGeo,
    new THREE.MeshStandardMaterial({ color: '#a9744e', roughness: 0.9, flatShading: true })
  );
  soil.position.y = -0.02;
  soil.castShadow = true;
  soil.receiveShadow = true;
  group.add(soil);

  // Overhanging lush grass cap
  const grassGeo = jitterMeshGeo(
    new THREE.CylinderGeometry(radius * 1.03, radius * 1.09, 0.38, 9, 1),
    radius * 0.12,
    0.07,
    seed + 10
  );
  const grass = new THREE.Mesh(
    grassGeo,
    new THREE.MeshStandardMaterial({ color: '#63c76a', roughness: 0.8, flatShading: true })
  );
  grass.position.y = 0.24;
  grass.castShadow = true;
  grass.receiveShadow = true;
  group.add(grass);

  if (deco === 'cottage') {
    // Detailed miniature gable lookout cottage matching main island house craft
    const hut = new THREE.Group();
    hut.position.y = 0.42;
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(1.02, 0.16, 0.92),
      new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.88, flatShading: true })
    );
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(0.92, 0.62, 0.82),
      new THREE.MeshStandardMaterial({ color: '#fde6b8', roughness: 0.78, flatShading: true })
    );
    wall.position.y = 0.36;
    wall.castShadow = true;

    const roofMat = new THREE.MeshStandardMaterial({ color: '#d9534f', roughness: 0.66, flatShading: true });
    const roofL = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.07, 0.98), roofMat);
    roofL.position.set(-0.24, 0.86, 0);
    roofL.rotation.z = 0.62;
    roofL.castShadow = true;
    const roofR = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.07, 0.98), roofMat);
    roofR.position.set(0.24, 0.86, 0);
    roofR.rotation.z = -0.62;
    roofR.castShadow = true;

    const gableShape = new THREE.Shape();
    gableShape.moveTo(-0.46, 0);
    gableShape.lineTo(0.46, 0);
    gableShape.lineTo(0, 0.36);
    gableShape.closePath();
    const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.82, bevelEnabled: false });
    gableGeo.translate(0, 0.67, -0.41);
    const gable = new THREE.Mesh(
      gableGeo,
      new THREE.MeshStandardMaterial({ color: '#fde6b8', roughness: 0.78, flatShading: true })
    );

    const door = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.36, 0.07),
      new THREE.MeshStandardMaterial({ color: '#6b442a', roughness: 0.85, flatShading: true })
    );
    door.position.set(-0.14, 0.24, 0.42);
    const win = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.18, 0.07),
      new THREE.MeshStandardMaterial({
        color: '#fef08a',
        emissive: '#f59e0b',
        emissiveIntensity: 0.35,
        flatShading: true,
      })
    );
    win.position.set(0.2, 0.38, 0.42);
    hut.add(plinth, wall, roofL, roofR, gable, door, win);
    group.add(hut);
  } else if (deco === 'trees') {
    const miniPine = createWindwrittenPine({ height: 1.48, seed: seed + 21 });
    miniPine.group.position.set(-0.34, 0.4, -0.15);
    const miniRound = createWindwrittenTree({
      height: 1.32,
      seed: seed + 22,
      palette: TREE_PALETTES.meadow,
      leavesPerTwig: 18,
      withPebbles: false,
    });
    miniRound.group.position.set(0.38, 0.4, 0.22);
    group.add(miniPine.group, miniRound.group);
  } else if (deco === 'rocks') {
    const rc = createRockCluster({ count: 4, seed: seed + 31, spread: 0.55, rock: '#948b82' });
    rc.group.position.set(-0.15, 0.42, 0.05);
    rc.group.scale.setScalar(0.55);
    const miniTree = createWindwrittenPine({ height: 1.28, seed: seed + 33 });
    miniTree.group.position.set(0.28, 0.4, -0.18);
    group.add(rc.group, miniTree.group);
  }

  // Tiny cliff stone accent
  if (rng() > 0.2) {
    const cliffRock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.22, 0),
      new THREE.MeshStandardMaterial({ color: '#948b82', roughness: 0.9, flatShading: true })
    );
    cliffRock.position.set(radius * 0.72, 0.36, -radius * 0.35);
    group.add(cliffRock);
  }

  return group;
}

/**
 * Assembles the complete Phase 7.1 refined floating island landmass, multi-peak alpine mountain,
 * foothill rock formations, carved river + reeds + arched bridge + parabolic waterfall, and islets.
 */
export function createFloatingIsland() {
  const group = new THREE.Group();
  const swayCallbacks = [];

  // 1. Contoured island terrain, overhanging turf, soil strata, and craggy rocky underside
  group.add(buildSculptedIslandLandmass());

  // 2. Stylized multi-peak alpine mountain massif
  const massifRig = createAlpineMountainMassif();
  group.add(massifRig.group);

  // 3. Natural boulder & cliff formations across foothills and meadow rims
  const rockFormations = [
    { pos: [-1.85, sampleIslandHeight(-1.85, -0.55), -0.55], scale: 0.72, seed: 11, color: '#948b84' },
    { pos: [2.25, sampleIslandHeight(2.25, -0.85), -0.85], scale: 0.66, seed: 17, color: '#8f847c' },
    { pos: [-6.45, sampleIslandHeight(-6.45, -1.6), -1.6], scale: 0.58, seed: 41, color: '#8d857d' },
    { pos: [6.4, sampleIslandHeight(6.4, -0.85), -0.85], scale: 0.54, seed: 43, color: '#968d84' },
    { pos: [0.85, sampleIslandHeight(0.85, 7.1), 7.1], scale: 0.48, seed: 47, color: '#91887f' },
  ];
  rockFormations.forEach((rf) => {
    const rc = createRockCluster({ count: 5, seed: rf.seed, spread: 0.85, rock: rf.color });
    rc.group.position.set(...rf.pos);
    rc.group.scale.setScalar(rf.scale);
    rc.group.traverse((c) => {
      if (c.isMesh) {
        c.castShadow = true;
        c.receiveShadow = true;
      }
    });
    group.add(rc.group);
  });

  // 4. Spring pool, carved river, swaying reeds, arched bridge, and parabolic waterfall
  const waterSystem = createRiverAndWaterfallSystem(swayCallbacks);
  group.add(waterSystem.group);

  // 5. Three decorated floating satellite islets
  const islets = [
    {
      mesh: createSatelliteIslet({ radius: 1.9, depth: 2.95, seed: 601, deco: 'cottage' }),
      basePos: [-9.5, -3.2, 3.2],
      phase: 0.0,
    },
    {
      mesh: createSatelliteIslet({ radius: 1.42, depth: 2.25, seed: 602, deco: 'trees' }),
      basePos: [-1.35, -4.55, 8.95],
      phase: 1.8,
    },
    {
      mesh: createSatelliteIslet({ radius: 1.28, depth: 2.0, seed: 603, deco: 'rocks' }),
      basePos: [9.0, -3.8, 2.4],
      phase: 3.4,
    },
  ];
  islets.forEach((item) => {
    item.mesh.position.set(...item.basePos);
    group.add(item.mesh);
  });

  return {
    group,
    animate(elapsed, dt = 0.016) {
      islets.forEach((item) => {
        item.mesh.position.y =
          item.basePos[1] + Math.sin(elapsed * 0.9 + item.phase) * 0.22;
      });
      waterSystem.animate(elapsed, dt);
      massifRig.animate(elapsed, dt);
      swayCallbacks.forEach((fn) => fn(dt));
    },
    dispose() {
      waterSystem.dispose();
      massifRig.dispose();
    },
  };
}
