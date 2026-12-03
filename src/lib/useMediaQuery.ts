import { useSyncExternalStore } from 'react';

/** true mientras se cumpla la media query (se actualiza al girar el móvil o cambiar el tamaño de la ventana). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query);
      m.addEventListener('change', onChange);
      return () => m.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Móvil: por debajo de 768 px de ancho el panel usa pestañas abajo. */
export const MOBILE_QUERY = '(max-width: 767px)';
