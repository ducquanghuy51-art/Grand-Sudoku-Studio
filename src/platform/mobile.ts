import { useEffect, useState } from 'react';
import { Capacitor } from '@capacitor/core';
const query = '(max-width: 1024px), (pointer: coarse)';
export function useMobileLayout() {
  const native = Capacitor.isNativePlatform();
  const [small, setSmall] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setSmall(media.matches);
    media.addEventListener('change', update); update();
    return () => media.removeEventListener('change', update);
  }, []);
  return native || small;
}
