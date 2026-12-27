import * as THREE from 'three';
import gsap from 'gsap';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';

/**
 * Coordinates OrbitControls with smooth GSAP camera + lookAt target transitions.
 */
export function createCameraRig(camera, domElement, overview) {
  const controls = new OrbitControls(camera, domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.minDistance = 4.5;
  controls.maxDistance = 36;
  controls.minPolarAngle = Math.PI * 0.14;
  controls.maxPolarAngle = Math.PI * 0.48;
  controls.enablePan = false;

  camera.position.set(...overview.position);
  controls.target.set(...overview.target);
  controls.update();

  let activeTween = null;

  function animateTo(pos, target, duration = 1.1) {
    if (activeTween) {
      activeTween.kill();
      activeTween = null;
    }

    // Prevent OrbitControls damping from fighting the GSAP transition
    controls.enabled = false;

    const state = {
      px: camera.position.x,
      py: camera.position.y,
      pz: camera.position.z,
      tx: controls.target.x,
      ty: controls.target.y,
      tz: controls.target.z,
    };

    activeTween = gsap.to(state, {
      px: pos[0],
      py: pos[1],
      pz: pos[2],
      tx: target[0],
      ty: target[1],
      tz: target[2],
      duration,
      ease: 'power2.inOut',
      onUpdate: () => {
        camera.position.set(state.px, state.py, state.pz);
        controls.target.set(state.tx, state.ty, state.tz);
        camera.lookAt(state.tx, state.ty, state.tz);
      },
      onComplete: () => {
        activeTween = null;
        controls.target.set(target[0], target[1], target[2]);
        controls.enabled = true;
        controls.update();
      },
    });
  }

  function computeFraming(loc, targetObject) {
    if (!targetObject) {
      return {
        position: loc.cameraPosition || overview.position,
        target: loc.cameraTarget || loc.position || overview.target,
      };
    }

    targetObject.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(targetObject);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);

    const target = loc.cameraTarget ? [...loc.cameraTarget] : [center.x, center.y, center.z];

    if (loc.cameraPosition) {
      return { position: loc.cameraPosition, target };
    }

    // Fallback dynamic framing from bounding sphere radius
    const radius = Math.max(size.length() * 0.5, 1.2);
    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const dist = (radius / Math.sin(fovRad / 2)) * 1.35;
    const dir = new THREE.Vector3(0.55, 0.48, 0.85).normalize();
    return {
      position: [
        target[0] + dir.x * dist,
        target[1] + dir.y * dist,
        target[2] + dir.z * dist,
      ],
      target,
    };
  }

  return {
    controls,
    focusLocation(loc, targetObject = null, reducedMotion = false) {
      const { position, target } = computeFraming(loc, targetObject);
      animateTo(position, target, reducedMotion ? 0.01 : 1.1);
    },
    goToOverview(reducedMotion = false) {
      animateTo(overview.position, overview.target, reducedMotion ? 0.01 : 1.1);
    },
    update() {
      if (controls.enabled) {
        controls.update();
      }
    },
    dispose() {
      if (activeTween) activeTween.kill();
      controls.dispose();
    },
  };
}
