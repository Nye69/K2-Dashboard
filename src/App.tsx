import { Settings as SettingsIcon } from 'lucide-react';
import { lazy, Suspense, useEffect, useState } from 'react';
import { AlertBanner } from './components/AlertBanner';
import { ConfirmProvider } from './components/ConfirmDialog';
import { ControlCard } from './components/ControlCard';
import { FilesCard } from './components/FilesCard';
import { HistoryCard } from './components/HistoryCard';
import { SettingsDialog } from './components/SettingsDialog';
import { PrintCard } from './components/PrintCard';
import { TempCard } from './components/TempCard';
import { TopBar } from './components/TopBar';
import { useInView } from './lib/useInView';
import { getSettings } from './settings/api';
import { PrinterContext, usePrinterConnection, type PrinterState } from './moonraker/usePrinter';
import { useT } from './i18n';
import { FileSheet } from './components/FileSheet';
import { MobileNav, TempStrip } from './components/MobileNav';
import { MOBILE_QUERY, useMediaQuery } from './lib/useMediaQuery';
import { hashForTab, tabFromHash, type Tab } from './lib/tabs';

// three.js pesa; se carga aparte para que el panel aparezca antes en el móvil.
const GcodeViewer = lazy(() => import('./components/GcodeViewer').then((m) => ({ default: m.GcodeViewer })));

function ViewerPlaceholder() {
  return (
    <section className="card viewer">
      <div className="viewer-stage" />
    </section>
  );
}

export default function App() {
  return <AppShell printer={usePrinterConnection()} />;
}

/** El panel en sí, con la conexión ya hecha (separado para poder probarlo con datos simulados). */
export function AppShell({ printer }: { printer: PrinterState }) {
  const t = useT();
  const printing: string = printer.status.print_stats?.filename ?? '';
  const [viewerPath, setViewerPath] = useState<string | null>(null);
  // El código del visor 3D (three.js) solo se descarga cuando el visor aparece en pantalla.
  const [viewerSlot, viewerSeen] = useInView<HTMLDivElement>('300px');
  const [settingsOpen, setSettingsOpen] = useState(false);
  // null = aún no se sabe; '' = falta configurar la impresora.
  const [printerHost, setPrinterHost] = useState<string | null>(null);
  const [printerName, setPrinterName] = useState('');
  // Móvil: pestañas abajo. Las que no se ven siguen montadas (no se pierde, p. ej., el progreso de "Meter filamento").
  const mobile = useMediaQuery(MOBILE_QUERY);
  const [tab, setTabState] = useState<Tab>(() => tabFromHash(location.hash));
  const setTab = (next: Tab) => {
    setTabState(next);
    history.replaceState(history.state, '', location.pathname + location.search + hashForTab(next));
    window.scrollTo(0, 0);
  };
  // Ficha con la vista 3D del archivo que se imprime (móvil).
  const [sheetPath, setSheetPath] = useState<string | null>(null);

  useEffect(() => {
    document.title = printerName ? `${printerName} · K2 Dashboard` : 'K2 Dashboard';
  }, [printerName]);

  useEffect(() => {
    getSettings()
      .then((v) => {
        setPrinterHost(v.settings.printerHost);
        setPrinterName(v.settings.printerName);
        if (!v.settings.printerHost) setSettingsOpen(true);
      })
      .catch(() => {});
  }, []);

  // Si empieza una impresión, el visor pasa a mostrar ese archivo.
  useEffect(() => {
    if (printing) setViewerPath(printing);
  }, [printing]);

  return (
    <PrinterContext.Provider value={printer}>
      <ConfirmProvider>
        <div className={`app ${mobile ? 'is-mobile' : ''}`}>
          <TopBar name={printerName} onSettings={() => setSettingsOpen(true)} />
          {printerHost === '' && (
            <div className="alert warn setup-banner" role="status">
              <span>{t('app.missingHost')}</span>
              <button className="btn" onClick={() => setSettingsOpen(true)}>
                <SettingsIcon size={16} aria-hidden />{t('app.openSettings')}
              </button>
            </div>
          )}
          <AlertBanner />
          {mobile ? (
            <main className="tabs">
              <div className="tab-panel" hidden={tab !== 'print'}>
                <PrintCard onView3D={setSheetPath} />
                <TempStrip onOpen={() => setTab('control')} />
              </div>
              <div className="tab-panel" hidden={tab !== 'control'}>
                <ControlCard />
                <TempCard />
              </div>
              <div className="tab-panel" hidden={tab !== 'files'}>
                <FilesCard viewerPath={null} onView={setSheetPath} compact />
              </div>
              <div className="tab-panel" hidden={tab !== 'history'}>
                <HistoryCard />
              </div>
            </main>
          ) : (
            <main className="grid">
              <div className="area-print"><PrintCard /></div>
              <div className="area-temps"><TempCard /></div>
              <div className="area-control"><ControlCard /></div>
              <div className="area-history"><HistoryCard /></div>
              <div className="area-viewer" ref={viewerSlot}>
                {viewerSeen ? (
                  <Suspense fallback={<ViewerPlaceholder />}>
                    <GcodeViewer path={viewerPath} />
                  </Suspense>
                ) : (
                  <ViewerPlaceholder />
                )}
              </div>
              <div className="area-files"><FilesCard viewerPath={viewerPath} onView={setViewerPath} /></div>
            </main>
          )}
        </div>
        {mobile && <MobileNav tab={tab} onTab={setTab} />}
        {mobile && sheetPath && <FileSheet path={sheetPath} onClose={() => setSheetPath(null)} />}
        {settingsOpen && (
          <SettingsDialog
            onClose={() => setSettingsOpen(false)}
            onSaved={(st) => {
              const changed = st.printerHost !== printerHost;
              setPrinterHost(st.printerHost);
              setPrinterName(st.printerName);
              // La conexión con la impresora va por nginx: al cambiar la IP se vuelve a conectar desde cero.
              if (changed && printerHost !== null) setTimeout(() => location.reload(), 600);
            }}
          />
        )}
      </ConfirmProvider>
    </PrinterContext.Provider>
  );
}
