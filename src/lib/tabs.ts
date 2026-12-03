// Pestañas del panel en el móvil. La elegida se guarda en la dirección (#control) con replaceState:
// así sobrevive a recargar, sin añadir pasos al historial (el gesto "atrás" del iPhone sigue igual).

export const TABS = ['print', 'control', 'files', 'history'] as const;
export type Tab = (typeof TABS)[number];

const HASH: Record<Tab, string> = { print: '', control: 'control', files: 'archivos', history: 'historial' };

export function tabFromHash(hash: string): Tab {
  const h = hash.replace(/^#/, '');
  return (TABS.find((t) => HASH[t] && HASH[t] === h) ?? 'print') as Tab;
}

export function hashForTab(tab: Tab): string {
  return HASH[tab] ? `#${HASH[tab]}` : '';
}
