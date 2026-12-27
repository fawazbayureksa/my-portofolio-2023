import * as THREE from 'three';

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

const CLOUD_ARCHETYPES = {
  // Tall billowy cumulus with distinct central dome and separated flanking puffs
  cumulus: [
    [0.08, 0.44, 0.0, 0.92],
    [-0.98, 0.04, 0.1, 0.72],
    [1.04, 0.12, -0.08, 0.76],
    [-0.46, 0.34, -0.22, 0.64],
    [0.52, 0.38, 0.2, 0.62],
    [-1.68, -0.14, -0.04, 0.5],
    [1.72, -0.12, 0.06, 0.52],
  ],
  // Wide multi-puff drifting stratocumulus
  stratocumulus: [
    [-0.64, 0.24, 0.05, 0.78],
    [0.66, 0.32, -0.06, 0.84],
    [0.02, 0.14, 0.18, 0.68],
    [-1.48, -0.02, -0.06, 0.62],
    [1.54, 0.04, 0.08, 0.65],
    [-2.12, -0.16, 0.02, 0.46],
    [2.16, -0.14, -0.03, 0.48],
  ],
  // Compact fair-weather 4-puff cloudlet
  wisp: [
    [-0.12, 0.26, 0.0, 0.76],
    [-0.92, 0.0, 0.06, 0.56],
    [0.88, 0.05, -0.05, 0.6],
    [0.32, 0.28, 0.14, 0.52],
  ],
};

/**
 * Sculpts a single seamless, flat-bottomed organic low-poly cumulus cloud
 * by evaluating the exact outer ray-sphere Boolean union across distinct puffs
 * (crisp multi-dome cumulus silhouette with zero internal intersecting spheres).
 */
function createOrganicCloud({ archetype = 'cumulus', scale = 1, seed = 1 } = {}) {
  const rng = mulberry32(seed);
  const baseLobes = CLOUD_ARCHETYPES[archetype] || CLOUD_ARCHETYPES.cumulus;

  const lobes = baseLobes.map(([lx, ly, lz, lr]) => [
    lx + (rng() - 0.5) * 0.12,
    ly + (rng() - 0.5) * 0.08,
    lz + (rng() - 0.5) * 0.1,
    lr * (0.94 + rng() * 0.12),
  ]);

  // Detail-3 icosahedron captures crisp low-poly valleys between distinct cloud domes
  const baseGeo = new THREE.IcosahedronGeometry(1, 3);
  const geo = baseGeo.index ? baseGeo.toNonIndexed() : baseGeo;
  const pos = geo.attributes.position;

  const weldedMap = new Map();
  const keyOf = (x, y, z) =>
    `${Math.round(x * 1e4)},${Math.round(y * 1e4)},${Math.round(z * 1e4)}`;

  let minY = Infinity;
  let maxY = -Infinity;

  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i);
    const uy = pos.getY(i);
    const uz = pos.getZ(i);
    const k = keyOf(ux, uy, uz);

    let out = weldedMap.get(k);
    if (!out) {
      // Anisotropic ray sweep spans wide horizontal puff clusters cleanly
      const dir = new THREE.Vector3(ux * 2.15, uy * 1.0, uz * 1.05).normalize();

      // Exact outer Boolean union distance across all intersected puff spheres
      let maxDist = 0.35;
      for (let l = 0; l < lobes.length; l++) {
        const [cx, cy, cz, cr] = lobes[l];
        const b = dir.x * cx + dir.y * cy + dir.z * cz;
        const c2 = cx * cx + cy * cy + cz * cz - cr * cr;
        const disc = b * b - c2;
        if (disc > 0) {
          const tExit = b + Math.sqrt(disc);
          if (tExit > maxDist) maxDist = tExit;
        }
      }

      let fx = dir.x * maxDist + (rng() - 0.5) * 0.035;
      let fy = dir.y * maxDist + (rng() - 0.5) * 0.03;
      let fz = dir.z * maxDist + (rng() - 0.5) * 0.035;

      // Stylized flat-bottomed cumulus base with gentle puff undulation
      const baseFloor = -0.26 + Math.sin(fx * 2.1 + seed) * 0.035;
      if (fy < baseFloor) {
        fy = baseFloor + (fy - baseFloor) * 0.14;
      }

      out = [fx, fy, fz];
      weldedMap.set(k, out);
      if (fy < minY) minY = fy;
      if (fy > maxY) maxY = fy;
    }
    pos.setXYZ(i, out[0], out[1], out[2]);
  }

  geo.computeVertexNormals();

  // Soft vertical atmospheric tint: sky-lit underside (#d6ecfa) -> warm sunlit crown (#ffffff)
  const colors = new Float32Array(pos.count * 3);
  const bellyColor = new THREE.Color('#d2eaf9');
  const midColor = new THREE.Color('#f4faff');
  const crownColor = new THREE.Color('#ffffff');
  const cTmp = new THREE.Color();
  const spanY = Math.max(0.01, maxY - minY);

  for (let tri = 0; tri < pos.count; tri += 3) {
    const avgY = (pos.getY(tri) + pos.getY(tri + 1) + pos.getY(tri + 2)) / 3;
    const t = THREE.MathUtils.clamp((avgY - minY) / spanY, 0, 1);
    if (t < 0.38) {
      cTmp.copy(bellyColor).lerp(midColor, t / 0.38);
    } else {
      cTmp.copy(midColor).lerp(crownColor, (t - 0.38) / 0.62);
    }
    for (let v = 0; v < 3; v++) {
      colors[(tri + v) * 3] = cTmp.r;
      colors[(tri + v) * 3 + 1] = cTmp.g;
      colors[(tri + v) * 3 + 2] = cTmp.b;
    }
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0,
    emissive: '#cfeafa',
    emissiveIntensity: 0.15,
    flatShading: true,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.scale.setScalar(scale);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  return mesh;
}

function createSailboat(hullColor, trimColor = '#fff8e7') {
  const boat = new THREE.Group();

  const hullMat = new THREE.MeshStandardMaterial({
    color: hullColor,
    roughness: 0.65,
    flatShading: true,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: '#6e492e',
    roughness: 0.84,
    flatShading: true,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: trimColor,
    roughness: 0.72,
    flatShading: true,
  });

  // Tapered faceted hull + timber gunwale rim + bowsprit
  const hullGeo = new THREE.CylinderGeometry(0.56, 0.28, 1.55, 7);
  hullGeo.rotateZ(Math.PI / 2);
  hullGeo.scale(1, 0.52, 0.74);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.castShadow = true;
  boat.add(hull);

  const gunwale = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.07, 0.74), woodMat);
  gunwale.position.y = 0.17;
  boat.add(gunwale);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.44), trimMat);
  cabin.position.set(-0.2, 0.26, 0);
  boat.add(cabin);

  const bowsprit = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.032, 0.55, 5), woodMat);
  bowsprit.rotation.z = -Math.PI / 2 + 0.22;
  bowsprit.position.set(0.88, 0.24, 0);
  boat.add(bowsprit);

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.044, 1.75, 6), woodMat);
  mast.position.set(0.06, 0.92, 0);
  boat.add(mast);

  // Billowing curved low-poly mainsail + foresail jib
  const sailMat = new THREE.MeshStandardMaterial({
    color: '#fffdf7',
    roughness: 0.74,
    side: THREE.DoubleSide,
    flatShading: true,
  });

  const mainSailGeo = new THREE.BufferGeometry();
  mainSailGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0.06, 1.72, 0,
        -0.36, 0.92, 0.11,
        0.06, 0.38, 0,

        0.06, 1.72, 0,
        -0.72, 0.42, 0.04,
        -0.36, 0.92, 0.11,

        0.06, 0.38, 0,
        -0.36, 0.92, 0.11,
        -0.72, 0.42, 0.04,
      ]),
      3
    )
  );
  mainSailGeo.computeVertexNormals();
  const mainSail = new THREE.Mesh(mainSailGeo, sailMat);
  mainSail.castShadow = true;

  const jibGeo = new THREE.BufferGeometry();
  jibGeo.setAttribute(
    'position',
    new THREE.BufferAttribute(
      new Float32Array([
        0.08, 1.52, 0,
        0.52, 0.82, 0.08,
        1.02, 0.32, 0,

        0.08, 1.52, 0,
        1.02, 0.32, 0,
        0.22, 0.38, 0,
      ]),
      3
    )
  );
  jibGeo.computeVertexNormals();
  const jibSail = new THREE.Mesh(jibGeo, sailMat);
  jibSail.castShadow = true;

  boat.add(mainSail, jibSail);
  return boat;
}

function createLowPolyBird(bodyColor = '#fef3c7') {
  const bird = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.75,
    flatShading: true,
  });

  const body = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.26, 4), mat);
  body.rotation.x = Math.PI / 2;
  bird.add(body);

  const wingGeo = new THREE.BoxGeometry(0.24, 0.02, 0.1);
  wingGeo.translate(0.12, 0, 0);
  const rightWing = new THREE.Mesh(wingGeo, mat);

  const leftWingGeo = new THREE.BoxGeometry(0.24, 0.02, 0.1);
  leftWingGeo.translate(-0.12, 0, 0);
  const leftWing = new THREE.Mesh(leftWingGeo, mat);

  bird.add(leftWing, rightWing);
  return { bird, leftWing, rightWing };
}

function createAmbientParticles(count = 40) {
  const positions = new Float32Array(count * 3);
  const phases = new Float32Array(count);
  const speeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.4;
    const radius = 5.5 + (i % 7) * 1.15;
    positions[i * 3] = Math.cos(angle) * radius;
    positions[i * 3 + 1] = 1.2 + (i % 8) * 0.9;
    positions[i * 3 + 2] = Math.sin(angle) * radius;
    phases[i] = i * 0.7;
    speeds[i] = 0.22 + (i % 4) * 0.06;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));

  const mat = new THREE.PointsMaterial({
    color: '#fef9c3',
    size: 0.13,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });

  const points = new THREE.Points(geo, mat);
  return { points, positions, phases, speeds, count };
}

/**
 * Creates organic sculpted low-poly clouds, sky-sailboats, bird flocks, and ambient particles.
 */
export function createSkyElements() {
  const group = new THREE.Group();

  // Six varied sculpted cumulus, stratocumulus, and fair-weather wisp clouds
  const clouds = [
    {
      mesh: createOrganicCloud({ archetype: 'cumulus', scale: 1.28, seed: 11 }),
      base: [-9.2, 8.4, -5.2],
      speed: 0.38,
      phase: 0,
    },
    {
      mesh: createOrganicCloud({ archetype: 'wisp', scale: 0.88, seed: 23 }),
      base: [-14.8, 5.8, 2.2],
      speed: 0.26,
      phase: 1.5,
    },
    {
      mesh: createOrganicCloud({ archetype: 'stratocumulus', scale: 1.15, seed: 37 }),
      base: [9.8, 7.9, -4.2],
      speed: 0.33,
      phase: 2.7,
    },
    {
      mesh: createOrganicCloud({ archetype: 'cumulus', scale: 1.05, seed: 53 }),
      base: [3.2, 9.5, -9.8],
      speed: 0.29,
      phase: 4.1,
    },
    {
      mesh: createOrganicCloud({ archetype: 'wisp', scale: 0.78, seed: 67 }),
      base: [-19.5, 7.0, -6.8],
      speed: 0.22,
      phase: 0.9,
    },
    {
      mesh: createOrganicCloud({ archetype: 'stratocumulus', scale: 0.92, seed: 83 }),
      base: [16.5, 6.4, -7.2],
      speed: 0.25,
      phase: 3.3,
    },
  ];
  clouds.forEach((c) => {
    c.mesh.position.set(...c.base);
    group.add(c.mesh);
  });

  const boats = [
    { mesh: createSailboat('#e89830'), base: [-11.2, 5.8, -0.6], rotY: 0.32, phase: 0.4 },
    { mesh: createSailboat('#d96b4e'), base: [10.6, 5.2, 0.2], rotY: -2.65, phase: 2.1 },
  ];
  boats.forEach((b) => {
    b.mesh.position.set(...b.base);
    b.mesh.rotation.y = b.rotY;
    group.add(b.mesh);
  });

  // Two small bird flocks orbiting the island
  const birds = [];
  const flockDefs = [
    { radiusX: 10.5, radiusZ: 7.5, y: 6.4, speed: 0.28, offset: 0.0, count: 3, color: '#ffffff' },
    { radiusX: 8.5, radiusZ: 10.2, y: 7.9, speed: -0.22, offset: 2.4, count: 3, color: '#fef3c7' },
  ];
  flockDefs.forEach((flock) => {
    for (let i = 0; i < flock.count; i++) {
      const b = createLowPolyBird(flock.color);
      birds.push({
        ...b,
        flock,
        lag: i * 0.26,
        yOffset: (i % 2 === 0 ? 1 : -1) * i * 0.14,
        flapPhase: i * 1.4,
      });
      group.add(b.bird);
    }
  });

  const particles = createAmbientParticles(40);
  group.add(particles.points);

  // Night-only stars and moon (fog disabled so they stay crisp at distance)
  const starCount = 260;
  const starPos = new Float32Array(starCount * 3);
  const starRng = mulberry32(4242);
  for (let i = 0; i < starCount; i++) {
    const theta = starRng() * Math.PI * 2;
    const phi = Math.acos(0.08 + starRng() * 0.9);
    const r = 95;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * r;
    starPos[i * 3 + 1] = Math.cos(phi) * r;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * r - 20;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#f1f5ff',
    size: 0.9,
    sizeAttenuation: true,
    fog: false,
    transparent: true,
    opacity: 0.9,
    depthWrite: false,
  });
  const stars = new THREE.Points(starGeo, starMat);
  const moonMat = new THREE.MeshBasicMaterial({ color: '#f4f1de', fog: false });
  const moon = new THREE.Mesh(new THREE.IcosahedronGeometry(4.2, 2), moonMat);
  moon.position.set(-38, 34, -70);
  stars.visible = false;
  moon.visible = false;
  group.add(stars, moon);

  const cloudDay = new THREE.Color('#ffffff');
  const cloudNight = new THREE.Color('#6d7aa8');
  const cloudTwilight = new THREE.Color('#ffc9a8');

  return {
    group,
    setPhase(phase) {
      const night = phase === 'night';
      const twilight = phase === 'sunrise' || phase === 'sunset';
      stars.visible = night || twilight;
      starMat.opacity = night ? 0.9 : 0.35;
      moon.visible = night;
      clouds.forEach((c) => {
        c.mesh.material.color.copy(night ? cloudNight : twilight ? cloudTwilight : cloudDay);
        c.mesh.material.emissive.set(night ? '#1b2548' : twilight ? '#ff9a6b' : '#cfeafa');
        c.mesh.material.emissiveIntensity = night ? 0.25 : twilight ? 0.3 : 0.15;
      });
      particles.points.material.color.set(night ? '#fde047' : '#fef9c3');
      particles.points.material.size = night ? 0.2 : 0.13;
      particles.points.material.opacity = night ? 0.95 : 0.72;
    },
    animate(elapsed, dt = 0.016) {
      clouds.forEach((c) => {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 23) c.mesh.position.x = -23;
        c.mesh.position.y = c.base[1] + Math.cos(elapsed * 0.45 + c.phase) * 0.16;
      });

      boats.forEach((b) => {
        b.mesh.position.y = b.base[1] + Math.sin(elapsed * 1.15 + b.phase) * 0.26;
        b.mesh.rotation.z = Math.sin(elapsed * 0.9 + b.phase) * 0.05;
      });

      birds.forEach(({ bird, leftWing, rightWing, flock, lag, yOffset, flapPhase }) => {
        const t = elapsed * flock.speed + flock.offset - lag * Math.sign(flock.speed);
        const x = Math.cos(t) * flock.radiusX;
        const z = Math.sin(t) * flock.radiusZ;
        const y = flock.y + yOffset + Math.sin(elapsed * 1.4 + flapPhase) * 0.2;
        bird.position.set(x, y, z);

        const dx = -Math.sin(t) * flock.radiusX * flock.speed;
        const dz = Math.cos(t) * flock.radiusZ * flock.speed;
        bird.rotation.y = Math.atan2(dx, dz);

        const flap = Math.sin(elapsed * 8.5 + flapPhase) * 0.55;
        leftWing.rotation.z = flap;
        rightWing.rotation.z = -flap;
      });

      const posAttr = particles.points.geometry.attributes.position;
      for (let i = 0; i < particles.count; i++) {
        let y = particles.positions[i * 3 + 1] + particles.speeds[i] * dt;
        if (y > 9.2) y = 1.2;
        particles.positions[i * 3 + 1] = y;
        particles.positions[i * 3] += Math.sin(elapsed * 0.6 + particles.phases[i]) * 0.0025;
      }
      posAttr.needsUpdate = true;
    },
    dispose() {
      clouds.forEach((c) => {
        c.mesh.geometry.dispose();
        c.mesh.material.dispose();
      });
      particles.points.geometry.dispose();
      particles.points.material.dispose();
      starGeo.dispose();
      starMat.dispose();
      moon.geometry.dispose();
      moonMat.dispose();
    },
  };
}
