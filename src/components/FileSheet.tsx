import { Check, Crosshair, LoaderCircle, Pencil, Play, Trash2, X } from 'lucide-react';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { formatBytes, formatDate, formatDuration } from '../lib/format';
import { splitName } from '../lib/rename';
import { useLang, useT } from '../i18n';
import { useFileInfo } from './PrintCard';

// three.js solo se descarga cuando se abre una ficha.
const GcodeViewer = lazy(() => import('./GcodeViewer').then((m) => ({ default: m.GcodeViewer })));

export interface FileSheetActions {
  canPrint: boolean;
  isPrinting: boolean;
  onPrint: (calibrate: boolean) => void;
  /** Devuelve un mensaje de error, o null si salió bien. */
  onRename: (name: string) => Promise<string | null>;
  onDelete: () => Promise<boolean>;
}

/**
 * Ficha de un archivo en el móvil: hoja que sube desde abajo con la vista 3D y, si se pasan `actions`,
 * imprimir (con o sin calibrar), renombrar y borrar. Sin `actions` solo enseña el 3D (archivo que se imprime).
 */
export function FileSheet({ path, size, modified, onClose, actions }: { path: string; size?: number; modified?: number; onClose: () => void; actions?: FileSheetActions }) {
  const t = useT();
  const lang = useLang();
  const info = useFileInfo(path, modified ?? 0);
  const [calibrate, setCalibrate] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Al abrir: foco en la hoja, Escape cierra y la página de detrás no se desplaza.
  useEffect(() => {
    sheetRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onCloseRef.current();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, []);

  const { base, ext } = splitName(path);
  const saveName = async () => {
    if (!actions) return;
    setSaving(true);
    const err = await actions.onRename(draft);
    setSaving(false);
    if (err) setError(err);
    else setRenaming(false);
  };

  return (
    <div className="sheet-scrim" onClick={onClose}>
      <section ref={sheetRef} tabIndex={-1} className="sheet" role="dialog" aria-modal="true" aria-labelledby="sheet-title" onClick={(e) => e.stopPropagation()}>
        <div className="sheet-handle" aria-hidden />
        <div className="sheet-head">
          {renaming ? (
            <form
              className="rename"
              onSubmit={(e) => {
                e.preventDefault();
                saveName();
              }}
            >
              <label className="sr-only" htmlFor="sheet-rename">{t('files.newName', { file: path })}</label>
              <input id="sheet-rename" autoFocus value={draft} onChange={(e) => { setDraft(e.target.value); setError(''); }} disabled={saving} aria-invalid={!!error} autoComplete="off" spellCheck={false} />
              <span className="rename-ext">{ext}</span>
              <button type="submit" className="icon-btn" disabled={saving} aria-label={t('files.saveName')} title={t('common.save')}>
                {saving ? <LoaderCircle size={18} className="spin" /> : <Check size={18} />}
              </button>
            </form>
          ) : (
            <h2 id="sheet-title" className="sheet-title">{base}</h2>
          )}
          <button className="icon-btn filled" onClick={renaming ? () => { setRenaming(false); setError(''); } : onClose} aria-label={renaming ? t('common.cancel') : t('common.close')} title={renaming ? t('common.cancel') : t('common.close')}>
            <X size={18} />
          </button>
        </div>
        {error && <div className="field-error" role="alert">{error}</div>}

        <div className="chips">
          {info.estimatedSeconds != null && <span className="chip num">{formatDuration(info.estimatedSeconds)}</span>}
          {info.filamentType && <span className="chip">{info.filamentType}{info.filamentGrams ? ` · ${info.filamentGrams.toFixed(0)} g` : ''}</span>}
          {info.layers ? <span className="chip num">{t('sheet.layers', { n: info.layers })}</span> : null}
          {size ? <span className="chip num">{formatBytes(size)}</span> : null}
          {modified ? <span className="chip">{formatDate(modified, lang)}</span> : null}
        </div>

        <div className="sheet-viewer">
          <Suspense fallback={<div className="viewer-stage" />}>
            <GcodeViewer path={path} />
          </Suspense>
        </div>

        {actions && (
          <>
            <label className="calib-option">
              <input type="checkbox" checked={calibrate} onChange={(e) => setCalibrate(e.target.checked)} />
              <span>
                <span className="calib-title"><Crosshair size={16} aria-hidden />{t('printDialog.calibrate')}</span>
                <span className="field-hint">{t('printDialog.calibrateHint')}</span>
              </span>
            </label>
            <button className="btn go big" disabled={!actions.canPrint} onClick={() => actions.onPrint(calibrate)}>
              <Play size={18} aria-hidden />{calibrate ? t('printDialog.calibrateAndPrint') : t('common.print')}
            </button>
            <div className="sheet-row">
              <button
                className="btn"
                disabled={actions.isPrinting || renaming}
                title={actions.isPrinting ? t('files.noRenamePrinting') : undefined}
                onClick={() => {
                  setDraft(base);
                  setError('');
                  setRenaming(true);
                }}
              >
                <Pencil size={16} aria-hidden />{t('files.rename')}
              </button>
              <button className="btn danger" disabled={actions.isPrinting} onClick={async () => { if (await actions.onDelete()) onClose(); }}>
                <Trash2 size={16} aria-hidden />{t('files.delete')}
              </button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
