import { FolderOpen, History, Printer, SlidersHorizontal } from 'lucide-react';
import type { ReactNode } from 'react';
import { useT, type Key } from '../i18n';
import type { Tab } from '../lib/tabs';
import { usePrinter } from '../moonraker/usePrinter';

const ITEMS: { id: Tab; label: Key; icon: ReactNode }[] = [
  { id: 'print', label: 'nav.print', icon: <Printer size={20} aria-hidden /> },
  { id: 'control', label: 'nav.control', icon: <SlidersHorizontal size={20} aria-hidden /> },
  { id: 'files', label: 'nav.files', icon: <FolderOpen size={20} aria-hidden /> },
  { id: 'history', label: 'nav.history', icon: <History size={20} aria-hidden /> },
];

/** Barra de pestañas fija abajo (solo en el móvil). */
export function MobileNav({ tab, onTab }: { tab: Tab; onTab: (t: Tab) => void }) {
  const t = useT();
  return (
    <nav className="mobile-nav" aria-label={t('nav.label')}>
      {ITEMS.map((it) => (
        <button key={it.id} className={`mobile-nav-btn ${tab === it.id ? 'on' : ''}`} aria-current={tab === it.id ? 'page' : undefined} onClick={() => onTab(it.id)}>
          <span className="mobile-nav-ico">{it.icon}</span>
          {t(it.label)}
        </button>
      ))}
    </nav>
  );
}

/** Temperaturas en pequeño para la pestaña Impresión; tocarlas lleva a Control. */
export function TempStrip({ onOpen }: { onOpen: () => void }) {
  const t = useT();
  const { status } = usePrinter();
  const ex = status.extruder;
  const bed = status.heater_bed;
  const fan = Math.round((status['output_pin fan0']?.value ?? 0) * 100);
  const chip = (label: string, value: string, target?: number, color?: string) => (
    <button className="temp-chip" onClick={onOpen} aria-label={`${label}: ${value}${target ? ` / ${Math.round(target)}°` : ''}`}>
      <span className="temp-chip-label"><i style={{ background: color }} aria-hidden />{label}</span>
      <span className="temp-chip-value num">
        {value}
        {target ? <small> /{Math.round(target)}</small> : null}
      </span>
    </button>
  );
  return (
    <div className="temp-strip">
      {ex && chip(t('temps.nozzle'), `${Math.round(ex.temperature ?? 0)}°`, ex.target, 'var(--nozzle)')}
      {bed && chip(t('temps.bed'), `${Math.round(bed.temperature ?? 0)}°`, bed.target, 'var(--bed)')}
      {chip(t('control.fanShort'), `${fan}%`, undefined, 'var(--text-3)')}
    </div>
  );
}
