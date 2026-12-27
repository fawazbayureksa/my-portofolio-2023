import React, { useCallback, useEffect, useState } from 'react';
import 'bootstrap/dist/css/bootstrap.min.css';
import '@fortawesome/fontawesome-free/css/all.min.css';
import './styles/world-ui.css';
import WorldCanvas from './components/WorldCanvas';
import WorldHUD from './components/WorldHUD';
import { WORLD_LOCATIONS } from './data/worldLocations';

function getInitialReducedMotion() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

const PHASE_ORDER = ['sunrise', 'day', 'sunset', 'night'];

// Local time: sunrise 05:00-06:59, day 07:00-16:59, sunset 17:00-18:59, night 19:00-04:59.
function getTimeTheme() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 7) return 'sunrise';
  if (hour >= 7 && hour < 17) return 'day';
  if (hour >= 17 && hour < 19) return 'sunset';
  return 'night';
}

function App() {
  const [autoTheme] = useState(getTimeTheme);
  const [themeOverride, setThemeOverride] = useState(null);
  const theme = themeOverride ?? autoTheme;
  const handleToggleTheme = useCallback(() => {
    setThemeOverride(PHASE_ORDER[(PHASE_ORDER.indexOf(theme) + 1) % PHASE_ORDER.length]);
  }, [theme]);

  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isReady, setIsReady] = useState(false);
  const [motionPaused, setMotionPaused] = useState(getInitialReducedMotion);

  const handleOverview = useCallback(() => {
    setSelectedLocation(null);
  }, []);

  const handlePrev = useCallback(() => {
    setSelectedLocation((curr) => {
      if (!curr) return WORLD_LOCATIONS[WORLD_LOCATIONS.length - 1];
      const idx = WORLD_LOCATIONS.findIndex((l) => l.id === curr.id);
      return WORLD_LOCATIONS[(idx - 1 + WORLD_LOCATIONS.length) % WORLD_LOCATIONS.length];
    });
  }, []);

  const handleNext = useCallback(() => {
    setSelectedLocation((curr) => {
      if (!curr) return WORLD_LOCATIONS[0];
      const idx = WORLD_LOCATIONS.findIndex((l) => l.id === curr.id);
      return WORLD_LOCATIONS[(idx + 1) % WORLD_LOCATIONS.length];
    });
  }, []);

  const handleToggleMotion = useCallback(() => {
    setMotionPaused((prev) => !prev);
  }, []);

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') handleOverview();
      else if (e.key === 'ArrowLeft') handlePrev();
      else if (e.key === 'ArrowRight') handleNext();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleOverview, handlePrev, handleNext]);

  return (
    <div
      className="wui-root position-relative w-100 vh-100 overflow-hidden"
      data-theme={theme === 'night' ? 'night' : 'day'}
    >
      <main className="position-relative w-100 h-100" aria-label="Interactive 3D portfolio world">
        <WorldCanvas
          selectedLocation={selectedLocation}
          onSelectLocation={setSelectedLocation}
          motionPaused={motionPaused}
          theme={theme}
          onReady={() => setIsReady(true)}
        />
      </main>
      <WorldHUD
        selectedLocation={selectedLocation}
        onSelectLocation={setSelectedLocation}
        onOverview={handleOverview}
        onPrev={handlePrev}
        onNext={handleNext}
        motionPaused={motionPaused}
        onToggleMotion={handleToggleMotion}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        isReady={isReady}
      />
    </div>
  );
}

export default App;
