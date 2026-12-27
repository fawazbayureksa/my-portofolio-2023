import * as THREE from 'three';

const THEMES = {
  day: {
    sky: ['#369fdb', '#69c8f4', '#c3ebfc'],
    fog: '#9adbf7',
    fogDensity: 0.0075,
    exposure: 1.06,
    sun: { color: '#fff5db', intensity: 2.72, position: [16, 25, 14] },
    fill: { sky: '#c4ebfd', ground: '#b88c6c', intensity: 1.38 },
    bounce: { color: '#aedff9', intensity: 0.86 },
  },
  sunrise: {
    sky: ['#3d4f8f', '#f2a07b', '#ffe3b3'],
    fog: '#f5c9a0',
    fogDensity: 0.008,
    exposure: 1.0,
    sun: { color: '#ffb877', intensity: 2.0, position: [-22, 9, 12] },
    fill: { sky: '#ffd9c0', ground: '#9c7a6c', intensity: 1.0 },
    bounce: { color: '#ffc2a0', intensity: 0.6 },
  },
  sunset: {
    sky: ['#2b2d6e', '#e8685a', '#ffb86b'],
    fog: '#e59a7a',
    fogDensity: 0.0085,
    exposure: 1.0,
    sun: { color: '#ff8a4c', intensity: 2.1, position: [22, 8, 10] },
    fill: { sky: '#f5b3a0', ground: '#6b5470', intensity: 0.95 },
    bounce: { color: '#c97a8f', intensity: 0.5 },
  },
  night: {
    sky: ['#050b24', '#16264f', '#3b3f78'],
    fog: '#16214a',
    fogDensity: 0.0085,
    exposure: 0.95,
    sun: { color: '#a9c1ff', intensity: 1.15, position: [-15, 23, 11] },
    fill: { sky: '#5b70b5', ground: '#2c2a4a', intensity: 0.75 },
    bounce: { color: '#4a63a8', intensity: 0.32 },
  },
};

/**
 * Sets up the sky backdrop, ACESFilmic tone mapping, a key light (sun by day, moon by night),
 * a hemisphere fill, and an underside bounce. `setTheme('day' | 'night')` swaps all of them.
 */
export function setupEnvironment(scene, renderer, initialTheme = 'day') {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const skyTex = new THREE.CanvasTexture(canvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  scene.fog = new THREE.FogExp2('#9adbf7', 0.0075);

  const sun = new THREE.DirectionalLight('#fff5db', 2.72);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 70;
  const d = 17.5;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.018;
  sun.shadow.radius = 2;
  scene.add(sun);

  const fill = new THREE.HemisphereLight('#c4ebfd', '#b88c6c', 1.38);
  scene.add(fill);

  const bounce = new THREE.DirectionalLight('#aedff9', 0.86);
  bounce.position.set(3, -15, 14);
  scene.add(bounce);

  function setTheme(name) {
    const t = THEMES[name] || THEMES.day;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, t.sky[0]);
    grad.addColorStop(0.52, t.sky[1]);
    grad.addColorStop(1, t.sky[2]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2, 256);
    skyTex.needsUpdate = true;

    scene.fog.color.set(t.fog);
    scene.fog.density = t.fogDensity;
    renderer.toneMappingExposure = t.exposure;
    sun.color.set(t.sun.color);
    sun.intensity = t.sun.intensity;
    sun.position.set(...t.sun.position);
    fill.color.set(t.fill.sky);
    fill.groundColor.set(t.fill.ground);
    fill.intensity = t.fill.intensity;
    bounce.color.set(t.bounce.color);
    bounce.intensity = t.bounce.intensity;
  }
  setTheme(initialTheme);

  return {
    setTheme,
    dispose() {
      skyTex.dispose();
    },
  };
}
