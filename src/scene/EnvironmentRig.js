import * as THREE from 'three';

/**
 * Sets up bright daylight sky backdrop, ACESFilmic tone mapping,
 * hard 55-deg directional sun key light with soft shadows, warm earth hemisphere fill,
 * and a soft sky-bounce light so the floating island's rocky underside resolves cleanly.
 */
export function setupEnvironment(scene, renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Bright sky-blue gradient background via canvas texture
  const canvas = document.createElement('canvas');
  canvas.width = 2;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#369fdb');
  grad.addColorStop(0.52, '#69c8f4');
  grad.addColorStop(1, '#c3ebfc');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 2, 256);

  const skyTex = new THREE.CanvasTexture(canvas);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  scene.fog = new THREE.FogExp2('#9adbf7', 0.0075);

  // Key directional sun light (elevation ~55 deg, warm sunlight with clean low-poly normalBias)
  const sun = new THREE.DirectionalLight('#fff5db', 2.72);
  sun.position.set(16, 25, 14);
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

  // Soft sky/warm-earth hemisphere fill
  const fill = new THREE.HemisphereLight('#c4ebfd', '#b88c6c', 1.38);
  scene.add(fill);

  // Gentle sky-bounce fill from front-below so all underside rock facets read with sculptural colour
  const bounce = new THREE.DirectionalLight('#aedff9', 0.86);
  bounce.position.set(3, -15, 14);
  scene.add(bounce);

  return {
    dispose() {
      skyTex.dispose();
    },
  };
}
