import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {
  createWindwrittenPine,
  createWindwrittenTree,
  TREE_PALETTES,
} from '../kits/nature/windwritten-tree.js';
import {
  getCoastRadius,
  getRiverCenterX,
  sampleIslandHeight,
} from '../islands/FloatingIsland.js';

function mat(color, roughness = 0.78, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    flatShading: true,
    ...extra,
  });
}

function tagInteractive(group, locationId) {
  group.userData.locationId = locationId;
  group.userData.baseY = group.position.y;
  group.userData.hoverAmount = 0;
  group.traverse((child) => {
    if (child.isMesh) {
      child.userData.locationId = locationId;
      child.castShadow = true;
      child.receiveShadow = true;
      if (child.material && child.material.isMeshStandardMaterial) {
        child.material = child.material.clone();
        child.userData.baseEmissiveHex = child.material.emissive.getHex();
        child.userData.baseEmissiveIntensity = child.material.emissiveIntensity ?? 0;
      }
    }
  });
  return group;
}

/**
 * Builds a pitched gable roof with overhanging eaves, gable wall fill, and timber ridge beam.
 */
function buildGableRoof({ width, depth, pitchHeight, roofColor, wallColor, trimColor = '#6b4631' }) {
  const g = new THREE.Group();
  const overhangX = 0.18;
  const overhangZ = 0.2;
  const halfW = width * 0.5;
  const slopeLen = Math.hypot(halfW + overhangX, pitchHeight);
  const angle = Math.atan2(pitchHeight, halfW + overhangX);
  const roofMat = mat(roofColor, 0.64);
  const trimMat = mat(trimColor, 0.84);

  const plateL = new THREE.Mesh(
    new THREE.BoxGeometry(slopeLen, 0.09, depth + overhangZ * 2),
    roofMat
  );
  plateL.position.set(-(halfW + overhangX) * 0.5, pitchHeight * 0.5, 0);
  plateL.rotation.z = angle;

  const plateR = new THREE.Mesh(
    new THREE.BoxGeometry(slopeLen, 0.09, depth + overhangZ * 2),
    roofMat
  );
  plateR.position.set((halfW + overhangX) * 0.5, pitchHeight * 0.5, 0);
  plateR.rotation.z = -angle;

  const ridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.14, depth + overhangZ * 2 + 0.08),
    trimMat
  );
  ridge.position.y = pitchHeight + 0.02;

  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(0, pitchHeight);
  shape.closePath();
  const gableGeo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false });
  gableGeo.translate(0, 0, -depth * 0.5);
  const gableFill = new THREE.Mesh(gableGeo, mat(wallColor, 0.78));

  g.add(plateL, plateR, ridge, gableFill);
  return g;
}

function buildFramedWindow({ w = 0.28, h = 0.32, frameColor = '#6b4631', sill = true } = {}) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.07, h + 0.07, 0.06), mat(frameColor, 0.84));
  const glass = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.075),
    mat('#fef08a', 0.35, { emissive: '#f59e0b', emissiveIntensity: 0.32 })
  );
  const mullionV = new THREE.Mesh(new THREE.BoxGeometry(0.03, h, 0.085), mat(frameColor, 0.84));
  const mullionH = new THREE.Mesh(new THREE.BoxGeometry(w, 0.03, 0.085), mat(frameColor, 0.84));
  g.add(frame, glass, mullionV, mullionH);

  if (sill) {
    const sillBox = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.12, 0.05, 0.12),
      mat('#8c5e3c', 0.85)
    );
    sillBox.position.set(0, -h * 0.5 - 0.03, 0.03);
    g.add(sillBox);
  }
  return g;
}

function buildDoorWithStep({ w = 0.34, h = 0.56, doorColor = '#7c4d2b' } = {}) {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(new THREE.BoxGeometry(w + 0.09, h + 0.06, 0.07), mat('#543622', 0.86));
  frame.position.y = h * 0.5;
  const leaf = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.085), mat(doorColor, 0.78));
  leaf.position.y = h * 0.5;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.11), mat('#fbbf24', 0.4));
  handle.position.set(w * 0.3, h * 0.46, 0.02);
  const step = new THREE.Mesh(new THREE.BoxGeometry(w + 0.22, 0.09, 0.26), mat('#cbd5e1', 0.88));
  step.position.set(0, 0.045, 0.11);
  g.add(frame, leaf, handle, step);
  return g;
}

function buildChimney(color = '#b85d43') {
  const g = new THREE.Group();
  const stack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 0.24), mat(color, 0.86));
  stack.position.y = 0.27;
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.07, 0.3), mat('#78716c', 0.88));
  cap.position.y = 0.56;
  g.add(stack, cap);
  return g;
}

function buildLanternPost(height = 1.05) {
  const g = new THREE.Group();
  const wood = mat('#6b4631', 0.85);
  const iron = mat('#3f4854', 0.55, { metalness: 0.25 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.058, height, 6), wood);
  pole.position.y = height * 0.5;
  const baseCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, 0.12, 6), mat('#94a3b8', 0.86));
  baseCollar.position.y = 0.06;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.042, 0.042), wood);
  arm.position.set(0.11, height - 0.04, 0);
  const brace = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.03), wood);
  brace.position.set(0.07, height - 0.11, 0);
  brace.rotation.z = 0.65;
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.08, 5), iron);
  cap.position.set(0.22, height - 0.08, 0);
  const lamp = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.1, 0),
    mat('#fef08a', 0.28, { emissive: '#f59e0b', emissiveIntensity: 0.8 })
  );
  lamp.position.set(0.22, height - 0.17, 0);
  g.add(pole, baseCollar, arm, brace, cap, lamp);
  return g;
}

function buildCrate(size = 0.28) {
  const g = new THREE.Group();
  const core = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), mat('#c28a52', 0.82));
  const trim = mat('#996638', 0.85);
  const battenTop = new THREE.Mesh(new THREE.BoxGeometry(size * 1.04, size * 0.14, size * 1.04), trim);
  battenTop.position.y = size * 0.43;
  const battenBot = new THREE.Mesh(new THREE.BoxGeometry(size * 1.04, size * 0.14, size * 1.04), trim);
  battenBot.position.y = -size * 0.43;
  g.add(core, battenTop, battenBot);
  return g;
}

function buildBarrel() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.125, 0.34, 8), mat('#9c6639', 0.82));
  body.position.y = 0.17;
  const belly = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.16, 8), mat('#a97142', 0.8));
  belly.position.y = 0.17;
  const hoopMat = mat('#475569', 0.55, { metalness: 0.25 });
  const hoopTop = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.148, 0.032, 8), hoopMat);
  hoopTop.position.y = 0.26;
  const hoopBot = new THREE.Mesh(new THREE.CylinderGeometry(0.146, 0.146, 0.032, 8), hoopMat);
  hoopBot.position.y = 0.08;
  g.add(body, belly, hoopTop, hoopBot);
  return g;
}

/**
 * Builds a cohesive stylized low-poly Fantasy Traveler / Developer Avatar
 * (clear body proportions, layered tunic/cloak/hood, boots, belt, backpack, and articulated arms;
 * generic stylized fantasy character with zero invented personal traits).
 */
function buildStylizedAvatar() {
  const avatar = new THREE.Group();

  const bootMat = mat('#4e321f', 0.85);
  const cuffMat = mat('#784e30', 0.82);
  const trouserMat = mat('#3c536e', 0.8);
  const tunicMat = mat('#e08a2e', 0.72);
  const beltMat = mat('#4a2f1d', 0.84);
  const brassMat = mat('#fbbf24', 0.42, { metalness: 0.25 });
  const cloakMat = mat('#b84b34', 0.76);
  const skinMat = mat('#f5d5ae', 0.7);
  const packMat = mat('#8a5836', 0.82);
  const rollMat = mat('#ebe0c9', 0.82);

  // Boots + cuffs + tapered legs
  [-0.085, 0.085].forEach((x) => {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.16), bootMat);
    foot.position.set(x, 0.04, 0.025);
    const bootShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.056, 0.15, 6), bootMat);
    bootShaft.position.set(x, 0.13, 0);
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.056, 0.045, 6), cuffMat);
    cuff.position.set(x, 0.2, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.048, 0.2, 6), trouserMat);
    leg.position.set(x, 0.31, 0);
    avatar.add(foot, bootShaft, cuff, leg);
  });

  // Belted explorer tunic skirt + upper torso + belt & brass buckle
  const tunicSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.2, 0.2, 7), tunicMat);
  tunicSkirt.position.y = 0.46;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.156, 0.055, 7), beltMat);
  belt.position.y = 0.54;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.06, 0.04), brassMat);
  buckle.position.set(0, 0.54, 0.145);

  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.145, 0.3, 7), tunicMat);
  chest.position.y = 0.7;

  // Traveler shoulder mantle & flowing back cape
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.22, 0.14, 7), cloakMat);
  mantle.position.y = 0.81;
  const backCape = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.46, 0.05), cloakMat);
  backCape.position.set(0, 0.57, -0.14);
  backCape.rotation.x = 0.16;

  // Expedition backpack + strapped bedroll
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.25, 0.13), packMat);
  pack.position.set(0, 0.66, -0.19);
  const flap = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.08, 0.14), cuffMat);
  flap.position.set(0, 0.76, -0.19);
  const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.26, 6), rollMat);
  bedroll.rotation.z = Math.PI / 2;
  bedroll.position.set(0, 0.84, -0.19);

  // Articulated arms & hands (right arm slightly raised in friendly welcome)
  const armL = new THREE.Group();
  armL.position.set(-0.19, 0.79, 0);
  armL.rotation.z = 0.22;
  armL.rotation.x = -0.1;
  const sleeveL = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.28, 6), tunicMat);
  sleeveL.position.y = -0.13;
  const handL = new THREE.Mesh(new THREE.DodecahedronGeometry(0.044, 0), skinMat);
  handL.position.y = -0.29;
  armL.add(sleeveL, handL);

  const armR = new THREE.Group();
  armR.position.set(0.19, 0.79, 0);
  armR.rotation.z = -0.45;
  armR.rotation.x = -0.35;
  const sleeveR = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.04, 0.28, 6), tunicMat);
  sleeveR.position.y = -0.13;
  const handR = new THREE.Mesh(new THREE.DodecahedronGeometry(0.044, 0), skinMat);
  handR.position.y = -0.29;
  armR.add(sleeveR, handR);

  // Faceted head + stylized adventurer hood/cap
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.99, 0.01);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(0.135, 1), skinMat);
  // Stylized pointed adventurer hood/cap framing the head cleanly
  const hoodRim = new THREE.Mesh(new THREE.CylinderGeometry(0.142, 0.152, 0.09, 7), cloakMat);
  hoodRim.position.set(0, 0.05, -0.015);
  hoodRim.rotation.x = -0.15;
  const hoodCrown = new THREE.Mesh(new THREE.ConeGeometry(0.152, 0.24, 7), cloakMat);
  hoodCrown.position.set(0, 0.16, -0.05);
  hoodCrown.rotation.x = -0.38;
  const hoodBand = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.148, 0.032, 7), brassMat);
  hoodBand.position.set(0, 0.075, -0.01);
  hoodBand.rotation.x = -0.15;
  headGroup.add(head, hoodRim, hoodCrown, hoodBand);

  avatar.add(
    tunicSkirt,
    belt,
    buckle,
    chest,
    mantle,
    backCape,
    pack,
    flap,
    bedroll,
    armL,
    armR,
    headGroup
  );
  return avatar;
}

/**
 * Builds a recognizable stylized Fantasy Village Fountain with carved octagonal stone basin,
 * shimmering water, tiered pedestal, upper catch-bowl, 4 arcing water jets, splash droplets,
 * and floating sky-crystal finial.
 */
function buildVillageFountain() {
  const fountain = new THREE.Group();
  const stoneBaseMat = mat('#9aa6b2', 0.88);
  const stoneCarvedMat = mat('#d6dde6', 0.82);
  const stoneTrimMat = mat('#eaeff5', 0.78);
  const waterMat = mat('#29b6f6', 0.16, {
    emissive: '#0284c7',
    emissiveIntensity: 0.24,
    metalness: 0.08,
    transparent: true,
    opacity: 0.9,
  });
  const spoutMat = mat('#bae6fd', 0.18, {
    emissive: '#38bdf8',
    emissiveIntensity: 0.3,
    transparent: true,
    opacity: 0.84,
  });

  // Stepped octagonal foundation plinth
  const stepBase = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.98, 0.12, 8), stoneBaseMat);
  stepBase.position.y = 0.06;
  const basinFloor = new THREE.Mesh(new THREE.CylinderGeometry(0.76, 0.82, 0.12, 8), stoneBaseMat);
  basinFloor.position.y = 0.14;
  fountain.add(stepBase, basinFloor);

  // Carved 8-sided hollow outer basin walls + moulded coping rim blocks
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const wallR = 0.78;
    const sideLen = 2 * wallR * Math.tan(Math.PI / 8) * 0.96;

    const wall = new THREE.Mesh(new THREE.BoxGeometry(sideLen, 0.32, 0.11), stoneCarvedMat);
    wall.position.set(Math.sin(a) * wallR, 0.28, Math.cos(a) * wallR);
    wall.rotation.y = a;

    const coping = new THREE.Mesh(new THREE.BoxGeometry(sideLen + 0.06, 0.075, 0.17), stoneTrimMat);
    coping.position.set(Math.sin(a) * wallR, 0.455, Math.cos(a) * wallR);
    coping.rotation.y = a;

    const cornerPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.38, 6), stoneTrimMat);
    const ca = (i / 8) * Math.PI * 2;
    cornerPillar.position.set(Math.sin(ca) * 0.83, 0.3, Math.cos(ca) * 0.83);

    fountain.add(wall, coping, cornerPillar);
  }

  // Shimmering lower basin water surface + animated ripple ring
  const waterDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.73, 0.73, 0.06, 8), waterMat);
  waterDisc.position.y = 0.36;
  waterDisc.rotation.y = Math.PI / 8;

  const rippleRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.35, 16),
    mat('#f0f9ff', 0.25, {
      emissive: '#bae6fd',
      emissiveIntensity: 0.3,
      transparent: true,
      opacity: 0.6,
      side: THREE.DoubleSide,
    })
  );
  rippleRing.rotation.x = -Math.PI / 2;
  rippleRing.position.y = 0.398;
  fountain.add(waterDisc, rippleRing);

  // Tiered central carved column + upper catch-bowl
  const colPlinth = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.36, 8), stoneBaseMat);
  colPlinth.position.y = 0.36;
  const colShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.48, 8), stoneCarvedMat);
  colShaft.position.y = 0.74;
  const upperBowl = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.16, 0.18, 8), stoneTrimMat);
  upperBowl.position.y = 1.02;
  const upperWater = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.32, 0.05, 8), waterMat);
  upperWater.position.y = 1.095;
  const finialSpire = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.12, 0.24, 6), stoneCarvedMat);
  finialSpire.position.y = 1.21;
  fountain.add(colPlinth, colShaft, upperBowl, upperWater, finialSpire);

  // Four arcing parabolic water jets pouring from upper bowl into lower basin + splash puffs
  const splashDroplets = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const sx = Math.sin(a);
    const sz = Math.cos(a);
    const jetCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(sx * 0.32, 1.07, sz * 0.32),
      new THREE.Vector3(sx * 0.48, 0.96, sz * 0.48),
      new THREE.Vector3(sx * 0.56, 0.4, sz * 0.56),
    ]);
    const jet = new THREE.Mesh(new THREE.TubeGeometry(jetCurve, 10, 0.024, 5, false), spoutMat);
    const splash = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.065, 0),
      mat('#f0f9ff', 0.4, { emissive: '#bae6fd', emissiveIntensity: 0.3, transparent: true, opacity: 0.85 })
    );
    splash.position.set(sx * 0.56, 0.41, sz * 0.56);
    splashDroplets.push(splash);
    fountain.add(jet, splash);
  }

  // Floating rotating sky-crystal finial above the fountain crown
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.17, 0),
    mat('#38bdf8', 0.22, { emissive: '#0ea5e9', emissiveIntensity: 0.58 })
  );
  crystal.position.y = 1.54;
  crystal.scale.set(0.82, 1.35, 0.82);
  fountain.add(crystal);

  return { fountain, crystal, rippleRing, splashDroplets };
}

/**
 * 1. PROFILE PEAK PLAZA — Cobblestone courtyard, stylized Fantasy Village Fountain,
 *    cohesive low-poly Traveler/Developer Avatar, stone bench, and twin-arrow signpost.
 */
function buildProfileLandmark() {
  const g = new THREE.Group();

  // Ground-anchored cobblestone plaza with warm cut-stone kerb blocks
  const foundation = new THREE.Mesh(
    new THREE.CylinderGeometry(1.56, 1.7, 0.34, 12),
    mat('#9aa5b1', 0.88)
  );
  foundation.position.y = -0.05;
  const cobbleDeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.44, 1.5, 0.1, 12),
    mat('#e4dfd5', 0.84)
  );
  cobbleDeck.position.y = 0.15;
  g.add(foundation, cobbleDeck);

  // Twelve alternating sandstone & limestone perimeter kerb blocks
  const kerbMatA = mat('#d4cdc0', 0.86);
  const kerbMatB = mat('#c2b8a8', 0.88);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const kerb = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.1, 0.17),
      i % 2 === 0 ? kerbMatA : kerbMatB
    );
    kerb.position.set(Math.cos(a) * 1.44, 0.21, Math.sin(a) * 1.44);
    kerb.rotation.y = -a + Math.PI / 2;
    g.add(kerb);
  }

  // Stylized Fantasy Village Fountain (slightly back-right on plaza)
  const { fountain, crystal, rippleRing, splashDroplets } = buildVillageFountain();
  fountain.position.set(0.22, 0.19, -0.14);
  g.add(fountain);

  // Cohesive Low-Poly Traveler Avatar standing foreground-left beside the fountain
  const avatar = buildStylizedAvatar();
  avatar.position.set(-0.62, 0.2, 0.42);
  avatar.rotation.y = 0.34;
  g.add(avatar);

  // Small stone-and-timber plaza bench
  const bench = new THREE.Group();
  bench.position.set(-0.98, 0.2, -0.36);
  bench.rotation.y = 0.72;
  const legA = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.22), mat('#94a3b8', 0.88));
  legA.position.set(-0.22, 0.09, 0);
  const legB = legA.clone();
  legB.position.x = 0.22;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.055, 0.24), mat('#b58052', 0.78));
  seat.position.y = 0.2;
  bench.add(legA, legB, seat);
  g.add(bench);

  // Crafted twin-arrow wooden village signpost
  const signpost = new THREE.Group();
  signpost.position.set(1.08, 0.2, 0.32);
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.058, 1.08, 6), mat('#6b4631', 0.85));
  post.position.y = 0.54;
  const postCap = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.09, 5), mat('#8c5e3c', 0.82));
  postCap.position.y = 1.11;
  const signA = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.14, 0.05), mat('#d99b52', 0.78));
  signA.position.set(0.12, 0.9, 0);
  signA.rotation.y = -0.28;
  const signB = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.13, 0.05), mat('#c88842', 0.8));
  signB.position.set(-0.1, 0.72, 0.04);
  signB.rotation.y = 0.42;
  signpost.add(post, postCap, signA, signB);
  g.add(signpost);

  return { group: g, crystal, avatar, rippleRing, splashDroplets };
}

/**
 * 2. EXPERIENCE VILLAGE — Preserved Guild Clocktower + Half-Timbered Artisan Cottage + props.
 */
function buildExperienceVillage() {
  const cluster = new THREE.Group();

  const tower = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.38, 1.22), mat('#94a3b8', 0.88));
  plinth.position.y = 0.05;
  const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.04, 1.45, 1.04), mat('#fff8e7', 0.78));
  shaft.position.y = 0.95;

  const beamMat = mat('#6b4631', 0.85);
  [
    [-0.51, -0.51],
    [0.51, -0.51],
    [-0.51, 0.51],
    [0.51, 0.51],
  ].forEach(([x, z]) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.46, 0.08), beamMat);
    p.position.set(x, 0.95, z);
    tower.add(p);
  });

  const belfryTrim = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 1.2), beamMat);
  belfryTrim.position.y = 1.72;
  const belfry = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.65, 1.12), mat('#fef3c7', 0.76));
  belfry.position.y = 2.1;

  const dial = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 10), mat('#ffffff', 0.6));
  dial.rotation.x = Math.PI / 2;
  dial.position.set(0, 2.12, 0.56);
  const dialRim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 10), mat('#d97706', 0.5));
  dialRim.rotation.x = Math.PI / 2;
  dialRim.position.set(0, 2.12, 0.55);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.92, 1.05, 4), mat('#e05d44', 0.64));
  spire.rotation.y = Math.PI / 4;
  spire.position.y = 2.95;

  const door = buildDoorWithStep({ w: 0.32, h: 0.54 });
  door.position.set(0, 0.24, 0.52);
  const win = buildFramedWindow({ w: 0.24, h: 0.28 });
  win.position.set(0, 1.18, 0.53);

  tower.add(plinth, shaft, belfryTrim, belfry, dialRim, dial, spire, door, win);

  const cottage = new THREE.Group();
  cottage.position.set(1.45, 0, 0.42);
  cottage.rotation.y = -0.36;

  const cPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.34, 1.12), mat('#94a3b8', 0.88));
  cPlinth.position.y = 0.03;
  const cBody = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.92, 1.02), mat('#fde6b8', 0.78));
  cBody.position.y = 0.66;
  const cRoof = buildGableRoof({
    width: 1.26,
    depth: 1.02,
    pitchHeight: 0.62,
    roofColor: '#c84b31',
    wallColor: '#fde6b8',
  });
  cRoof.position.y = 1.12;
  const chimney = buildChimney('#a84a32');
  chimney.position.set(0.34, 1.32, -0.2);

  const cDoor = buildDoorWithStep({ w: 0.3, h: 0.5 });
  cDoor.position.set(-0.22, 0.2, 0.51);
  const cWin = buildFramedWindow({ w: 0.26, h: 0.26 });
  cWin.position.set(0.3, 0.68, 0.52);

  cottage.add(cPlinth, cBody, cRoof, chimney, cDoor, cWin);

  const lantern = buildLanternPost(1.0);
  lantern.position.set(0.75, 0.18, 0.88);
  const barrel = buildBarrel();
  barrel.position.set(0.62, 0.18, 0.42);

  cluster.add(tower, cottage, lantern, barrel);
  return cluster;
}

/**
 * 3. PROJECT HARBOR — Preserved Maritime Engineering Hall + Coral Studio Annex.
 */
function buildProjectHarbor() {
  const cluster = new THREE.Group();

  const hall = new THREE.Group();
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.36, 1.32), mat('#94a3b8', 0.88));
  plinth.position.y = 0.04;
  const walls = new THREE.Mesh(new THREE.BoxGeometry(1.54, 1.15, 1.22), mat('#f8fafc', 0.78));
  walls.position.y = 0.78;

  const roof = buildGableRoof({
    width: 1.54,
    depth: 1.22,
    pitchHeight: 0.74,
    roofColor: '#3876a8',
    wallColor: '#f8fafc',
    trimColor: '#475569',
  });
  roof.position.y = 1.35;

  const craneBeam = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 0.75), mat('#6b4631', 0.85));
  craneBeam.position.set(0, 1.82, 0.72);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.55, 4), mat('#d6c7b2', 0.9));
  rope.position.set(0, 1.52, 0.98);
  const hungCrate = buildCrate(0.24);
  hungCrate.position.set(0, 1.18, 0.98);
  hungCrate.rotation.y = 0.3;

  const bayDoor = buildDoorWithStep({ w: 0.48, h: 0.64, doorColor: '#5c3d28' });
  bayDoor.position.set(-0.26, 0.22, 0.61);
  const hallWin = buildFramedWindow({ w: 0.32, h: 0.32, frameColor: '#334155' });
  hallWin.position.set(0.38, 0.82, 0.62);

  hall.add(plinth, walls, roof, craneBeam, rope, hungCrate, bayDoor, hallWin);

  const annex = new THREE.Group();
  annex.position.set(-1.38, 0, 0.48);
  annex.rotation.y = 0.38;

  const aPlinth = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.32, 1.04), mat('#94a3b8', 0.88));
  aPlinth.position.y = 0.02;
  const aWalls = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.85, 0.94), mat('#fff5eb', 0.78));
  aWalls.position.y = 0.6;
  const aRoof = buildGableRoof({
    width: 1.04,
    depth: 0.94,
    pitchHeight: 0.54,
    roofColor: '#e06d53',
    wallColor: '#fff5eb',
  });
  aRoof.position.y = 1.02;
  const aDoor = buildDoorWithStep({ w: 0.28, h: 0.48 });
  aDoor.position.set(0, 0.18, 0.47);
  const aWin = buildFramedWindow({ w: 0.22, h: 0.24 });
  aWin.position.set(0.28, 0.64, 0.48);

  annex.add(aPlinth, aWalls, aRoof, aDoor, aWin);

  const crateA = buildCrate(0.26);
  crateA.position.set(0.95, 0.31, 0.55);
  const crateB = buildCrate(0.22);
  crateB.position.set(0.98, 0.55, 0.52);
  crateB.rotation.y = 0.4;

  cluster.add(hall, annex, crateA, crateB);
  return cluster;
}

/**
 * 4. SKILL FOREST SANCTUARY — Preserved Windwritten Elder Tree + companions + 5 domain rune stones.
 */
function buildSkillForest(swayCallbacks) {
  const grove = new THREE.Group();

  const ringBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.48, 1.64, 0.28, 9),
    mat('#9aa5b1', 0.88)
  );
  ringBase.position.y = -0.02;
  grove.add(ringBase);

  const elder = createWindwrittenTree({
    height: 3.05,
    seed: 12,
    palette: TREE_PALETTES.windwritten,
    leavesPerTwig: 28,
    withPebbles: true,
  });
  elder.group.position.set(0.05, 0.12, 0.22);

  const autumnTree = createWindwrittenTree({
    height: 2.15,
    seed: 28,
    palette: TREE_PALETTES.autumn,
    leavesPerTwig: 24,
    withPebbles: false,
  });
  autumnTree.group.position.set(1.32, 0.08, -0.42);

  const pineTree = createWindwrittenPine({
    height: 2.68,
    seed: 36,
    palette: TREE_PALETTES.pine,
  });
  pineTree.group.position.set(-1.26, 0.08, -0.36);

  grove.add(elder.group, autumnTree.group, pineTree.group);
  swayCallbacks.push(elder.animate, autumnTree.animate, pineTree.animate);

  const runeColors = ['#38bdf8', '#f59e0b', '#34d399', '#fb7185', '#facc15'];
  runeColors.forEach((c, idx) => {
    const a = (idx / 5) * Math.PI * 1.35 - Math.PI * 0.18;
    const r = 1.18;
    const stone = new THREE.Group();
    stone.position.set(Math.cos(a) * r, 0.12, Math.sin(a) * r + 0.16);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.14), mat('#64748b', 0.88));
    pillar.position.y = 0.21;
    const gem = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.09, 0),
      mat(c, 0.3, { emissive: c, emissiveIntensity: 0.55 })
    );
    gem.position.y = 0.5;
    stone.add(pillar, gem);
    grove.add(stone);
  });

  return grove;
}

/**
 * 5. EDUCATION HOUSE — Preserved Storybook Academy Hall with amber gable roof & bell cupola.
 */
function buildEducationHouse() {
  const academy = new THREE.Group();

  const plinth = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.36, 1.28), mat('#94a3b8', 0.88));
  plinth.position.y = 0.02;

  const body = new THREE.Mesh(new THREE.BoxGeometry(1.44, 1.06, 1.16), mat('#fff8e7', 0.78));
  body.position.y = 0.72;

  const roof = buildGableRoof({
    width: 1.44,
    depth: 1.16,
    pitchHeight: 0.68,
    roofColor: '#d97706',
    wallColor: '#fff8e7',
    trimColor: '#6b4631',
  });
  roof.position.y = 1.25;

  const cupolaBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.38), mat('#fef3c7', 0.78));
  cupolaBase.position.y = 1.98;
  const cupolaSpire = new THREE.Mesh(new THREE.ConeGeometry(0.34, 0.42, 4), mat('#b45309', 0.64));
  cupolaSpire.rotation.y = Math.PI / 4;
  cupolaSpire.position.y = 2.36;

  const door = buildDoorWithStep({ w: 0.34, h: 0.56, doorColor: '#7c4d2b' });
  door.position.set(0, 0.2, 0.58);

  const canopy = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.32), mat('#b45309', 0.7));
  canopy.position.set(0, 0.88, 0.7);
  [-0.26, 0.26].forEach((x) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.64, 6), mat('#e2e8f0', 0.8));
    col.position.set(x, 0.54, 0.78);
    academy.add(col);
  });

  const winL = buildFramedWindow({ w: 0.24, h: 0.38 });
  winL.position.set(-0.46, 0.74, 0.59);
  const winR = buildFramedWindow({ w: 0.24, h: 0.38 });
  winR.position.set(0.46, 0.74, 0.59);

  const lecternStand = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.42, 5), mat('#6b4631', 0.85));
  lecternStand.position.set(0.92, 0.36, 0.52);
  const openBook = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.05, 0.18), mat('#f8fafc', 0.7));
  openBook.position.set(0.92, 0.58, 0.52);
  openBook.rotation.x = 0.35;

  academy.add(plinth, body, roof, cupolaBase, cupolaSpire, door, canopy, winL, winR, lecternStand, openBook);
  return academy;
}

/**
 * 6. CONTACT DOCK — Refined Sky-Harbor Wooden Pier with stone threshold, multi-tone deck planks,
 *    diagonal X-braced timber pilings, post-and-rope railings, bollards, cargo props,
 *    coral postbox, hanging iron-bracket lantern, and crafted clinker-style wooden skiff.
 */
function buildContactDock() {
  const g = new THREE.Group();
  const plankMats = ['#c48e5c', '#ad7647', '#b98352', '#cc9866'].map((c) => mat(c, 0.78));
  const beamMat = mat('#6b442a', 0.86);
  const ropeMat = mat('#dfd1b8', 0.9);
  const ironMat = mat('#475569', 0.55, { metalness: 0.25 });
  const stoneMat = mat('#9aa5b1', 0.88);

  // Stone shore abutment & timber approach step anchoring pier to the cliff rim
  const shoreAbutment = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.38, 0.52), stoneMat);
  shoreAbutment.position.set(0, 0.18, -0.68);
  const shoreStep = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.09, 0.32), plankMats[1]);
  shoreStep.position.set(0, 0.34, -0.78);
  g.add(shoreAbutment, shoreStep);

  // Longitudinal stringer beams + transverse cross-bearers
  [-0.56, 0.56].forEach((x) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.13, 2.95), beamMat);
    beam.position.set(x, 0.3, 0.82);
    g.add(beam);
  });
  [-0.35, 0.85, 2.05].forEach((z) => {
    const bearer = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.1, 0.11), beamMat);
    bearer.position.set(0, 0.24, z);
    g.add(bearer);
  });

  // Thirteen individual multi-tone weathered wooden deck planks with subtle variation
  for (let i = 0; i < 13; i++) {
    const wJit = 1.48 + ((i % 3) - 1) * 0.03;
    const plank = new THREE.Mesh(
      new THREE.BoxGeometry(wJit, 0.068, 0.195),
      plankMats[i % plankMats.length]
    );
    plank.position.set(((i % 2) - 0.5) * 0.015, 0.395 + ((i % 3) - 1) * 0.004, -0.52 + i * 0.228);
    plank.rotation.y = ((i % 3) - 1) * 0.008;
    g.add(plank);
  }

  // Side timber curb rails along deck edges
  [-0.7, 0.7].forEach((x) => {
    const curb = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 2.86), beamMat);
    curb.position.set(x, 0.44, 0.84);
    g.add(curb);
  });

  // Six heavy chamfered pilings with iron collars, rope coils, and diagonal X-bracing
  const pilingZs = [-0.35, 0.85, 2.05];
  pilingZs.forEach((z, idx) => {
    [-0.64, 0.64].forEach((x) => {
      const postHeight = idx === 0 ? 1.35 : 1.75;
      const post = new THREE.Mesh(
        new THREE.CylinderGeometry(0.082, 0.095, postHeight, 7),
        beamMat
      );
      post.position.set(x, 0.92 - postHeight * 0.5, z);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.086, 0.05, 7), plankMats[0]);
      cap.position.set(x, 0.94, z);

      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 7), ironMat);
      band.position.set(x, 0.78, z);

      const ropeRing = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.02, 5, 10), ropeMat);
      ropeRing.rotation.x = Math.PI / 2;
      ropeRing.position.set(x, 0.56, z);

      g.add(post, cap, band, ropeRing);
    });

    // Transverse diagonal X-bracing under the outer bents
    if (idx > 0) {
      const braceA = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.065, 0.065), beamMat);
      braceA.position.set(0, -0.18, z);
      braceA.rotation.z = 0.46;
      const braceB = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.065, 0.065), beamMat);
      braceB.position.set(0, -0.18, z);
      braceB.rotation.z = -0.46;
      g.add(braceA, braceB);
    }
  });

  // Catenary hemp safety ropes hung between the pilings on the right side (leaving left side open for skiff boarding)
  for (let seg = 0; seg < 2; seg++) {
    const z0 = pilingZs[seg];
    const z1 = pilingZs[seg + 1];
    const ropeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.64, 0.82, z0),
      new THREE.Vector3(0.64, 0.69, (z0 + z1) * 0.5),
      new THREE.Vector3(0.64, 0.82, z1),
    ]);
    const rope = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 10, 0.018, 5, false), ropeMat);
    g.add(rope);
  }
  // Shoreward safety rope on the left span
  const leftRopeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.64, 0.82, pilingZs[0]),
    new THREE.Vector3(-0.64, 0.7, (pilingZs[0] + pilingZs[1]) * 0.5),
    new THREE.Vector3(-0.64, 0.82, pilingZs[1]),
  ]);
  g.add(new THREE.Mesh(new THREE.TubeGeometry(leftRopeCurve, 10, 0.018, 5, false), ropeMat));

  // Coiled rope & iron mooring cleat near pier tip
  const cleat = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.05, 0.24), ironMat);
  cleat.position.set(-0.56, 0.45, 1.62);
  const coilA = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 5, 10), ropeMat);
  coilA.rotation.x = Math.PI / 2;
  coilA.position.set(0.42, 0.445, 1.55);
  const coilB = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 5, 10), ropeMat);
  coilB.rotation.x = Math.PI / 2;
  coilB.position.set(0.42, 0.47, 1.55);
  g.add(cleat, coilA, coilB);

  // Cargo barrel & crate at shoreward corner
  const dockBarrel = buildBarrel();
  dockBarrel.position.set(0.42, 0.43, 0.05);
  const dockCrate = buildCrate(0.24);
  dockCrate.position.set(0.4, 0.55, 0.38);
  dockCrate.rotation.y = -0.28;
  g.add(dockBarrel, dockCrate);

  // Coral harbor postbox with vaulted top & brass mail slot + Harbor signboard
  const boxPost = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.58, 6), beamMat);
  boxPost.position.set(-0.48, 0.7, -0.22);
  const mailboxBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.28), mat('#e06d53', 0.64));
  mailboxBody.position.set(-0.48, 1.0, -0.22);
  const mailboxVault = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.28, 8),
    mat('#c9563d', 0.64)
  );
  mailboxVault.rotation.x = Math.PI / 2;
  mailboxVault.position.set(-0.48, 1.11, -0.22);
  const mailSlot = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.03, 0.03), mat('#fbbf24', 0.4));
  mailSlot.position.set(-0.48, 1.04, -0.075);
  g.add(boxPost, mailboxBody, mailboxVault, mailSlot);

  // Wrought-iron bracket lantern at pier end
  const lantern = buildLanternPost(1.26);
  lantern.position.set(0.5, 0.43, 1.98);
  lantern.rotation.y = -Math.PI * 0.35;
  g.add(lantern);

  // Crafted clinker-style wooden sky-skiff moored beside the pier
  const skiff = new THREE.Group();
  skiff.position.set(-1.26, 0.14, 1.48);
  skiff.rotation.y = 0.16;

  // Outer hull shell + dark floorboards + raised gunwale trim + bow/stern stem posts
  const hullOuterGeo = new THREE.CylinderGeometry(0.42, 0.24, 1.38, 7);
  hullOuterGeo.rotateZ(Math.PI / 2);
  hullOuterGeo.rotateY(Math.PI / 2);
  hullOuterGeo.scale(0.8, 0.48, 1);
  const hullOuter = new THREE.Mesh(hullOuterGeo, mat('#c97a32', 0.72));

  const floorDeck = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.05, 1.02), beamMat);
  floorDeck.position.y = 0.04;

  const sideWallL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 1.12), plankMats[0]);
  sideWallL.position.set(-0.28, 0.14, 0);
  sideWallL.rotation.z = 0.18;
  const sideWallR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.16, 1.12), plankMats[0]);
  sideWallR.position.set(0.28, 0.14, 0);
  sideWallR.rotation.z = -0.18;

  const bowStem = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.3, 0.12), beamMat);
  bowStem.position.set(0, 0.18, 0.64);
  bowStem.rotation.x = 0.32;
  const sternTransom = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.2, 0.07), beamMat);
  sternTransom.position.set(0, 0.14, -0.58);

  // Two rowing thwarts (benches) + resting wooden oar + furled canvas sail bundle
  const thwartA = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.045, 0.15), plankMats[2]);
  thwartA.position.set(0, 0.15, 0.18);
  const thwartB = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.045, 0.15), plankMats[2]);
  thwartB.position.set(0, 0.15, -0.24);

  const oarShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.018, 0.96, 5), plankMats[3]);
  oarShaft.rotation.x = Math.PI / 2 + 0.04;
  oarShaft.rotation.z = 0.12;
  oarShaft.position.set(0.14, 0.19, -0.04);
  const oarBlade = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.018, 0.24), plankMats[3]);
  oarBlade.position.set(0.09, 0.18, -0.44);

  const furledSail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.058, 0.88, 6),
    mat('#fff8e7', 0.8)
  );
  furledSail.rotation.x = Math.PI / 2;
  furledSail.rotation.z = -0.1;
  furledSail.position.set(-0.14, 0.19, 0.04);

  skiff.add(
    hullOuter,
    floorDeck,
    sideWallL,
    sideWallR,
    bowStem,
    sternTransom,
    thwartA,
    thwartB,
    oarShaft,
    oarBlade,
    furledSail
  );
  g.add(skiff);

  // Mooring tether rope linking dock cleat to skiff bow
  const tetherCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.56, 0.45, 1.62),
    new THREE.Vector3(-0.88, 0.26, 1.82),
    new THREE.Vector3(-1.16, 0.3, 2.02),
  ]);
  const tether = new THREE.Mesh(new THREE.TubeGeometry(tetherCurve, 8, 0.015, 4, false), ropeMat);
  g.add(tether);

  return { group: g, skiff };
}

/**
 * Ground-seated stepping-stone pathways, wildflower shrubs, grass tufts, and rustic fence rails
 * placed using sampleIslandHeight(x, z) so every detail contacts the contoured terrain cleanly.
 */
function createWorldScenery() {
  const scenery = new THREE.Group();
  const stoneMatA = mat('#dfd8cc', 0.88);
  const stoneMatB = mat('#cbbba7', 0.9);
  const pebbleMat = mat('#b3a89a', 0.9);

  // Curved stepping-stone trails radiating from Profile Fountain Plaza
  const pathXZ = [
    // Profile -> Experience Village
    [1.85, 2.85], [2.55, 2.42], [3.28, 1.95], [4.0, 1.52],
    // Profile -> Wooden Arch Bridge -> Project Harbor
    [-0.82, 3.85], [-1.3, 4.1], [-3.42, 3.92], [-4.05, 3.35],
    // Profile -> Contact Dock
    [1.35, 4.55], [2.1, 5.45], [2.85, 6.32],
    // Upper trails toward Skill Forest & Education House
    [-2.45, -1.55], [-3.02, -2.15],
    [2.15, -1.78], [2.78, -2.15],
  ];

  pathXZ.forEach(([x, z], i) => {
    const y = sampleIslandHeight(x, z);
    const stone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 + (i % 3) * 0.035, 0.27 + (i % 2) * 0.04, 0.09, 7),
      i % 2 === 0 ? stoneMatA : stoneMatB
    );
    stone.position.set(x, y + 0.02, z);
    stone.rotation.y = i * 0.92;
    stone.scale.set(1.18, 1, 0.86);
    stone.receiveShadow = true;
    scenery.add(stone);

    // Small companion kerb pebble beside every second stepping stone
    if (i % 2 === 0) {
      const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(0.085, 0), pebbleMat);
      peb.position.set(x + 0.26, sampleIslandHeight(x + 0.26, z + 0.14) + 0.02, z + 0.14);
      peb.scale.set(1.2, 0.65, 1);
      scenery.add(peb);
    }
  });

  // Short rustic split-rail wooden fence accents framing meadow edges
  const fenceWood = mat('#8a5c3a', 0.85);
  const buildShortFence = (x, z, rotY) => {
    const f = new THREE.Group();
    f.position.set(x, sampleIslandHeight(x, z), z);
    f.rotation.y = rotY;
    [-0.55, 0, 0.55].forEach((px) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.048, 0.48, 5), fenceWood);
      p.position.set(px, 0.22, 0);
      p.castShadow = true;
      f.add(p);
    });
    [0.18, 0.34].forEach((ry) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.045, 0.038), fenceWood);
      rail.position.set(0, ry, 0);
      rail.castShadow = true;
      f.add(rail);
    });
    scenery.add(f);
  };
  buildShortFence(5.25, 3.85, -0.58);
  buildShortFence(-5.65, 0.65, 0.35);

  // Low-poly flowering bushes & berry shrubs seated on exact terrain elevation
  const bushSpecs = [
    { xz: [1.75, 3.55], scale: 0.35, leaf: '#48bb78', flower: '#f6ad55' },
    { xz: [-1.05, 2.55], scale: 0.32, leaf: '#38a169', flower: '#fc8181' },
    { xz: [4.15, 2.3], scale: 0.38, leaf: '#48bb78', flower: '#fbd38d' },
    { xz: [-3.8, 1.5], scale: 0.35, leaf: '#52b788', flower: '#f6ad55' },
    { xz: [2.4, -2.95], scale: 0.34, leaf: '#38a169', flower: '#f6e05e' },
    { xz: [-5.45, 3.65], scale: 0.39, leaf: '#48bb78', flower: '#f6ad55' },
    { xz: [4.85, 5.75], scale: 0.35, leaf: '#52b788', flower: '#fc8181' },
    { xz: [0.85, 6.35], scale: 0.33, leaf: '#48bb78', flower: '#f6e05e' },
    { xz: [6.55, 1.95], scale: 0.34, leaf: '#38a169', flower: '#fbd38d' },
    { xz: [-4.95, -1.35], scale: 0.36, leaf: '#48bb78', flower: '#f6e05e' },
  ];

  bushSpecs.forEach((b, idx) => {
    const [bx, bz] = b.xz;
    const bush = new THREE.Group();
    bush.position.set(bx, sampleIslandHeight(bx, bz) + 0.04, bz);
    const lMat = mat(b.leaf, 0.8);
    const fMat = mat(b.flower, 0.65);

    const mainLobe = new THREE.Mesh(new THREE.IcosahedronGeometry(b.scale, 1), lMat);
    mainLobe.scale.y = 0.78;
    mainLobe.castShadow = true;
    const sideLobe = new THREE.Mesh(new THREE.IcosahedronGeometry(b.scale * 0.72, 1), lMat);
    sideLobe.position.set(b.scale * 0.65, -0.04, 0.08);
    sideLobe.castShadow = true;
    bush.add(mainLobe, sideLobe);

    [
      [0.08, b.scale * 0.72, 0.12],
      [-0.14, b.scale * 0.55, 0.18],
      [b.scale * 0.6, b.scale * 0.45, 0.16],
    ].forEach(([fx, fy, fz]) => {
      const bloom = new THREE.Mesh(new THREE.DodecahedronGeometry(0.065, 0), fMat);
      bloom.position.set(fx, fy, fz);
      bush.add(bloom);
    });

    bush.rotation.y = idx * 1.1;
    scenery.add(bush);
  });

  // Low-poly multi-blade grass tufts & meadow wildflower sprigs
  const bladeGeo = new THREE.ConeGeometry(0.052, 0.32, 4);
  bladeGeo.translate(0, 0.16, 0);
  const grassTuftMat = mat('#43a047', 0.8);
  const tuftXZ = [
    [-0.95, 5.65], [-0.15, 5.95], [1.9, 6.75], [5.75, 4.6],
    [6.55, -0.35], [-6.35, 1.2], [-5.8, -1.9], [1.4, -0.45],
    [-0.85, -0.6], [2.65, 3.85], [-4.2, 4.85], [3.6, 4.65],
    [-6.65, 3.1], [6.8, 2.8],
  ];
  tuftXZ.forEach(([x, z], idx) => {
    const tuft = new THREE.Group();
    tuft.position.set(x, sampleIslandHeight(x, z) - 0.02, z);
    [-0.24, 0, 0.24].forEach((tilt, bi) => {
      const blade = new THREE.Mesh(bladeGeo, grassTuftMat);
      blade.rotation.z = tilt;
      blade.rotation.y = bi * 1.05 + idx;
      blade.scale.y = 0.82 + (bi % 2) * 0.3;
      tuft.add(blade);
    });
    scenery.add(tuft);
  });

  // Batch all static non-interactive scenery into 1 vertex-colored draw call for high GPU efficiency
  scenery.updateMatrixWorld(true);
  const bakedParts = [];
  const cTmp = new THREE.Color();
  scenery.traverse((child) => {
    if (!child.isMesh) return;
    const g = child.geometry.index ? child.geometry.toNonIndexed() : child.geometry.clone();
    g.applyMatrix4(child.matrixWorld);
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (!g.attributes.normal) g.computeVertexNormals();

    const count = g.attributes.position.count;
    const cols = new Float32Array(count * 3);
    cTmp.copy(child.material.color);
    for (let i = 0; i < count; i++) {
      cols[i * 3] = cTmp.r;
      cols[i * 3 + 1] = cTmp.g;
      cols[i * 3 + 2] = cTmp.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    bakedParts.push(g);
  });

  const mergedSceneryGeo = mergeGeometries(bakedParts, false);
  bakedParts.forEach((g) => g.dispose());
  const mergedSceneryMesh = new THREE.Mesh(
    mergedSceneryGeo,
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.84,
      metalness: 0,
      flatShading: true,
    })
  );
  mergedSceneryMesh.castShadow = true;
  mergedSceneryMesh.receiveShadow = true;
  return mergedSceneryMesh;
}

/**
 * Populates all 6 interactive landmarks (preserving existing houses & Windwritten trees while
 * upgrading the Village Fountain, Traveler Avatar, and Sky-Harbor Dock) plus contoured scenery.
 */
export function createInteractiveBuildings(locations) {
  const root = new THREE.Group();
  const interactiveGroups = new Map();
  const swayCallbacks = [];
  let profileRefs = null;
  let dockSkiff = null;
  let elapsedAcc = 0;

  const builders = {
    profile: () => {
      profileRefs = buildProfileLandmark();
      return profileRefs.group;
    },
    experience: () => buildExperienceVillage(),
    projects: () => buildProjectHarbor(),
    skills: () => buildSkillForest(swayCallbacks),
    education: () => buildEducationHouse(),
    contact: () => {
      const res = buildContactDock();
      dockSkiff = res.skiff;
      return res.group;
    },
  };

  locations.forEach((loc) => {
    const builder = builders[loc.id];
    if (!builder) return;
    const obj = builder();
    obj.position.set(...loc.position);
    tagInteractive(obj, loc.id);
    root.add(obj);
    interactiveGroups.set(loc.id, obj);
  });

  root.add(createWorldScenery());

  // Preserved Windwritten broadleaf & pine trees seated on contoured terrain heights
  const decorPlacements = [
    { type: 'pine', xz: [-2.15, -2.45], height: 2.4, seed: 71, palette: TREE_PALETTES.pine },
    { type: 'pine', xz: [2.45, -1.65], height: 2.48, seed: 72, palette: TREE_PALETTES.pine },
    { type: 'pine', xz: [6.2, -2.2], height: 2.15, seed: 73, palette: TREE_PALETTES.pine },
    { type: 'broadleaf', xz: [-6.15, -0.5], height: 2.05, seed: 74, palette: TREE_PALETTES.meadow, pebbles: true },
    { type: 'broadleaf', xz: [2.65, 2.45], height: 1.85, seed: 75, palette: TREE_PALETTES.windwritten, pebbles: true },
    { type: 'pine', xz: [-1.18, 5.35], height: 1.95, seed: 76, palette: TREE_PALETTES.pine },
    { type: 'broadleaf', xz: [6.2, 3.5], height: 1.92, seed: 77, palette: TREE_PALETTES.autumn, pebbles: true },
    { type: 'pine', xz: [-5.7, -3.4], height: 2.25, seed: 78, palette: TREE_PALETTES.pine },
    { type: 'broadleaf', xz: [5.45, -3.85], height: 1.82, seed: 79, palette: TREE_PALETTES.spring, pebbles: false },
  ];

  decorPlacements.forEach((p) => {
    const [tx, tz] = p.xz;
    const ty = sampleIslandHeight(tx, tz);
    const tree =
      p.type === 'pine'
        ? createWindwrittenPine({ height: p.height, seed: p.seed, palette: p.palette })
        : createWindwrittenTree({
            height: p.height,
            seed: p.seed,
            palette: p.palette,
            leavesPerTwig: 22,
            withPebbles: !!p.pebbles,
          });
    tree.group.position.set(tx, ty - 0.02, tz);
    root.add(tree.group);
    if (tree.animate) swayCallbacks.push(tree.animate);
  });

  // Dense forest around the volcano skirt and island flanks, kept clear of landmarks, river, and pool
  let forestSeed = 90210;
  const frand = () => {
    forestSeed = (forestSeed * 1664525 + 1013904223) % 4294967296;
    return forestSeed / 4294967296;
  };
  const forestPalettes = [
    TREE_PALETTES.pine,
    TREE_PALETTES.pine,
    TREE_PALETTES.autumn,
    TREE_PALETTES.windwritten,
    TREE_PALETTES.meadow,
  ];
  let placedTrees = 0;
  for (let tries = 0; tries < 900 && placedTrees < 30; tries++) {
    const ang = frand() * Math.PI * 2;
    const rad = 2.5 + frand() * 6;
    const tx = Math.cos(ang) * rad;
    const tz = Math.sin(ang) * rad;
    const coast = getCoastRadius(Math.atan2(tz, tx));
    if (rad > coast * 0.84) continue;
    if (!(tz < 1.2 || rad > coast * 0.7)) continue;
    if (Math.hypot(tx - 0.2, tz + 4.6) < 3.1) continue;
    if (locations.some((l) => Math.hypot(tx - l.position[0], tz - l.position[2]) < 2.7)) continue;
    if (tz > 0.5 && Math.abs(tx - getRiverCenterX(tz)) < 1.7) continue;
    if (Math.hypot((tx + 1.65) * 0.92, tz - 1.05) < 2.0) continue;
    if (decorPlacements.some((p) => Math.hypot(tx - p.xz[0], tz - p.xz[1]) < 1.1)) continue;
    const palette = forestPalettes[Math.floor(frand() * forestPalettes.length)];
    const isPine = palette === TREE_PALETTES.pine;
    const height = 1.7 + frand() * 1.0;
    const seed = 200 + placedTrees;
    const tree = isPine
      ? createWindwrittenPine({ height, seed, palette })
      : createWindwrittenTree({ height, seed, palette, leavesPerTwig: 14, withPebbles: false });
    tree.group.position.set(tx, sampleIslandHeight(tx, tz) - 0.02, tz);
    root.add(tree.group);
    if (tree.animate) swayCallbacks.push(tree.animate);
    placedTrees++;
  }

  const hoverHighlightColor = new THREE.Color('#fde68a');
  const tmpEmissive = new THREE.Color();

  return {
    group: root,
    interactiveGroups,
    setHovered(hoveredId, dt = 0.016) {
      const alpha = 1 - Math.exp(-12 * Math.min(dt, 0.05));
      interactiveGroups.forEach((grp, id) => {
        const target = id === hoveredId ? 1 : 0;
        const curr = grp.userData.hoverAmount ?? 0;
        const next = curr + (target - curr) * alpha;
        grp.userData.hoverAmount = Math.abs(target - next) < 0.002 ? target : next;

        const amt = grp.userData.hoverAmount;
        const s = 1 + 0.05 * amt;
        grp.scale.set(s, s, s);
        grp.position.y = grp.userData.baseY + 0.14 * amt;

        grp.traverse((child) => {
          if (child.isMesh && child.userData.baseEmissiveHex !== undefined) {
            tmpEmissive.setHex(child.userData.baseEmissiveHex);
            child.material.emissive.copy(tmpEmissive).lerp(hoverHighlightColor, amt * 0.35);
            child.material.emissiveIntensity =
              child.userData.baseEmissiveIntensity + amt * 0.13;
          }
        });
      });
    },
    animate(dt) {
      elapsedAcc += dt;
      swayCallbacks.forEach((fn) => fn(dt));
      if (profileRefs) {
        profileRefs.crystal.rotation.y = elapsedAcc * 0.9;
        profileRefs.crystal.position.y = 1.54 + Math.sin(elapsedAcc * 2.2) * 0.06;
        profileRefs.avatar.position.y = 0.2 + Math.sin(elapsedAcc * 1.8) * 0.012;
        const rPhase = (elapsedAcc * 0.65) % 1;
        profileRefs.rippleRing.scale.setScalar(0.75 + rPhase * 0.95);
        profileRefs.splashDroplets.forEach((d, idx) => {
          const pulse = 0.85 + Math.sin(elapsedAcc * 5.2 + idx * 1.5) * 0.25;
          d.scale.setScalar(pulse);
        });
      }
      if (dockSkiff) {
        dockSkiff.position.y = 0.14 + Math.sin(elapsedAcc * 1.6) * 0.05;
        dockSkiff.rotation.z = Math.sin(elapsedAcc * 1.3) * 0.04;
      }
    },
  };
}
