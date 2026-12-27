import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { setupEnvironment } from '../scene/EnvironmentRig';
import { createFloatingIsland } from '../scene/islands/FloatingIsland';
import { createSkyElements } from '../scene/islands/SkyElements';
import { createInteractiveBuildings } from '../scene/locations/InteractiveBuildings';
import { createCameraRig } from '../scene/CameraRig';
import { OVERVIEW_CAMERA, WORLD_LOCATIONS } from '../data/worldLocations';

function isWebGLAvailable() {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGLRenderingContext && (canvas.getContext('webgl2') || canvas.getContext('webgl')));
  } catch {
    return false;
  }
}

export default function WorldCanvas({
  selectedLocation,
  onSelectLocation,
  motionPaused = false,
  theme = 'day',
  onReady,
}) {
  const containerRef = useRef(null);
  const rigRef = useRef(null);
  const buildingsRef = useRef(null);
  const motionPausedRef = useRef(motionPaused);
  motionPausedRef.current = motionPaused;
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;
  const themeRef = useRef(theme);
  themeRef.current = theme;
  const applyThemeRef = useRef(null);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const [webglSupported] = useState(() => isWebGLAvailable());
  const [hovered, setHovered] = useState(null);

  // Dismiss the HUD loader immediately when falling back to 2D mode without WebGL.
  useEffect(() => {
    if (!webglSupported) {
      onReadyRef.current?.();
    }
  }, [webglSupported]);

  // Drive camera transitions from shared selection state across HUD buttons, keyboard, and canvas picks.
  useEffect(() => {
    setHovered(null);
    const rig = rigRef.current;
    if (!rig) return;
    const reduced =
      motionPausedRef.current ||
      (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);
    if (selectedLocation) {
      const targetObject = buildingsRef.current?.interactiveGroups.get(selectedLocation.id) ?? null;
      rig.focusLocation(selectedLocation, targetObject, reduced);
    } else {
      rig.goToOverview(reduced);
    }
  }, [selectedLocation]);

  useEffect(() => {
    if (!webglSupported || !containerRef.current) return;
    const container = containerRef.current;

    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / container.clientHeight,
      0.1,
      200
    );

    const env = setupEnvironment(scene, renderer, themeRef.current);
    const island = createFloatingIsland();
    const sky = createSkyElements();
    const buildings = createInteractiveBuildings(WORLD_LOCATIONS);
    buildingsRef.current = buildings;
    const interactiveTargets = Array.from(buildings.interactiveGroups.values());

    scene.add(island.group, sky.group, buildings.group);

    // Swaps lighting, sky, and practical-light glow between day and night.
    applyThemeRef.current = (t) => {
      const night = t === 'night';
      env.setTheme(t);
      sky.setPhase(t);
      const glow = night ? 2.6 : t === 'day' ? 1 : 1.7;
      [buildings.group, island.group].forEach((g) =>
        g.traverse((o) => {
          const m = o.material;
          if (!o.isMesh || !m || !m.emissive || m.transparent) return;
          if (m.emissive.getHex() === 0) return;
          if (o.userData.dayGlow === undefined) {
            o.userData.dayGlow = o.userData.baseEmissiveIntensity ?? m.emissiveIntensity;
          }
          const v = o.userData.dayGlow * glow;
          if (o.userData.baseEmissiveIntensity !== undefined) {
            o.userData.baseEmissiveIntensity = v;
          } else {
            m.emissiveIntensity = v;
          }
        })
      );
    };
    applyThemeRef.current(themeRef.current);

    const cameraRig = createCameraRig(camera, renderer.domElement, OVERVIEW_CAMERA);
    rigRef.current = cameraRig;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let hoveredId = null;
    let pointerDownPos = { x: 0, y: 0 };

    const pickLocation = (clientX, clientY) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveTargets, true);
      for (const hit of hits) {
        if (hit.object.userData?.locationId) {
          return hit.object.userData.locationId;
        }
      }
      return null;
    };

    const handlePointerMove = (e) => {
      const id = pickLocation(e.clientX, e.clientY);
      hoveredId = id;
      renderer.domElement.style.cursor = id ? 'pointer' : 'grab';
      if (id) {
        const loc = WORLD_LOCATIONS.find((l) => l.id === id);
        setHovered(
          loc ? { id, name: loc.name, category: loc.category, x: e.clientX, y: e.clientY } : null
        );
      } else {
        setHovered(null);
      }
    };

    const handlePointerDown = (e) => {
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (!hoveredId) renderer.domElement.style.cursor = 'grabbing';
    };

    // Ignore drags >= 6px so orbiting the island never triggers an accidental building zoom.
    const handlePointerUp = (e) => {
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist < 6) {
        const id = pickLocation(e.clientX, e.clientY);
        if (id) {
          const loc = WORLD_LOCATIONS.find((l) => l.id === id);
          if (loc) onSelectRef.current(loc);
        }
      }
      renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';
    };

    const handleResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    const handlePointerLeave = () => {
      hoveredId = null;
      setHovered(null);
      renderer.domElement.style.cursor = 'grab';
    };

    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);
    renderer.domElement.addEventListener('pointerleave', handlePointerLeave);
    window.addEventListener('resize', handleResize);

    const clock = new THREE.Clock();
    let rafId = 0;
    let firstFrame = true;
    let framesSinceSample = 0;
    let lastSampleTime = performance.now();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const shouldPause =
        motionPausedRef.current ||
        (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false);

      if (!shouldPause) {
        island.animate(elapsed, dt);
        sky.animate(elapsed, dt);
        buildings.animate(dt);
      }

      buildings.setHovered(hoveredId, dt);
      cameraRig.update();
      renderer.render(scene, camera);

      framesSinceSample += 1;
      const now = performance.now();
      if (now - lastSampleTime >= 1000) {
        const span = now - lastSampleTime;
        const stats = {
          fps: Math.round((framesSinceSample * 1000) / span),
          frameTimeMs: Number((span / framesSinceSample).toFixed(2)),
          drawCalls: renderer.info.render.calls,
          triangles: renderer.info.render.triangles,
          geometries: renderer.info.memory.geometries,
          textures: renderer.info.memory.textures,
        };
        window.__WORLD_STATS__ = stats;
        container.dataset.worldStats = JSON.stringify(stats);
        framesSinceSample = 0;
        lastSampleTime = now;
      }

      if (firstFrame) {
        firstFrame = false;
        onReadyRef.current?.();
      }
    };
    animate();

    return () => {
      applyThemeRef.current = null;
      cancelAnimationFrame(rafId);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      renderer.domElement.removeEventListener('pointerleave', handlePointerLeave);
      window.removeEventListener('resize', handleResize);
      cameraRig.dispose();
      island.dispose?.();
      sky.dispose?.();
      env.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [webglSupported]);

  useEffect(() => {
    applyThemeRef.current?.(theme);
  }, [theme]);

  if (!webglSupported) {
    return (
      <div
        className="wui-loader"
        style={{ position: 'relative', minHeight: '100vh', zIndex: 1 }}
      >
        <div className="wui-loader-card" style={{ maxWidth: 440 }}>
          <p className="wui-kicker justify-content-center mb-1" style={{ color: 'var(--wui-sky)' }}>
            2D Fallback Mode
          </p>
          <p className="wui-heading" style={{ fontSize: '1.3rem', fontWeight: 700, marginBottom: 8 }}>
            3D island unavailable in this browser
          </p>
          <p style={{ fontSize: '0.88rem', color: 'var(--wui-ink-muted)', margin: 0 }}>
            WebGL is disabled or unsupported here. Select any stop in the navigation bar below to read all portfolio sections, or open the printable CV from the top card.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="position-relative w-100 vh-100 overflow-hidden"
      style={{ touchAction: 'none' }}
    >
      {hovered && (
        <div
          className="wui-tooltip"
          style={{
            left: hovered.x + 14,
            top: hovered.y - 20,
          }}
        >
          <span className="wui-tooltip-kicker">{hovered.category}</span>
          <span className="wui-tooltip-title">{hovered.name}</span>
        </div>
      )}
    </div>
  );
}
