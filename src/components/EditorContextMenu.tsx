import React, {useEffect, useRef} from 'react';
import {
  BarChart3,
  Bold,
  ClipboardPaste,
  Copy,
  FolderPlus,
  Image as ImageIcon,
  Italic,
  List,
  ListOrdered,
  Quote,
  Table as TableIcon,
  Type,
} from 'lucide-react';

export interface ContextMenuState {
  x: number;
  y: number;
  hasSelection: boolean;
}

interface EditorContextMenuProps {
  position: ContextMenuState | null;
  isChapterBody: boolean;
  allowFiguresAndTables: boolean;
  onClose: () => void;
  onOpenCitation: () => void;
  onBold: () => void;
  onItalic: () => void;
  onBulletList: () => void;
  onNumberedList: () => void;
  onLongQuote: () => void;
  onHeadingLevel3: () => void;
  onHeadingLevel4: () => void;
  onOpenChart: () => void;
  onOpenFigure: () => void;
  onOpenTable: () => void;
  onAddSection?: () => void;
  onCopy: () => void;
  onPasteText: () => void;
}

export const EditorContextMenu: React.FC<EditorContextMenuProps> = ({
  position,
  isChapterBody,
  allowFiguresAndTables,
  onClose,
  onOpenCitation,
  onBold,
  onItalic,
  onBulletList,
  onNumberedList,
  onLongQuote,
  onHeadingLevel3,
  onHeadingLevel4,
  onOpenChart,
  onOpenFigure,
  onOpenTable,
  onAddSection,
  onCopy,
  onPasteText,
}) => {
  const menuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!position) return;
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleScroll = () => onClose();

    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [position, onClose]);

  if (!position) return null;

  const menuWidth = 264;
  const menuHeight = allowFiguresAndTables ? 420 : 310;
  const clampedX = Math.min(position.x, Math.max(8, window.innerWidth - menuWidth - 12));
  const clampedY = Math.min(position.y, Math.max(8, window.innerHeight - menuHeight - 12));

  const runAction = (fn: () => void) => {
    onClose();
    fn();
  };

  return (
    <div
      ref={menuRef}
      style={{left: `${clampedX}px`, top: `${clampedY}px`, width: `${menuWidth}px`}}
      className="fixed z-50 overflow-hidden rounded-lg border border-slate-200 bg-white py-1.5 shadow-xl"
    >
      <button
        type="button"
        onClick={() => runAction(onOpenCitation)}
        className="flex w-full items-center gap-2.5 px-3 py-2 text-left text-xs font-semibold text-[#527DA3] hover:bg-[#527DA3]/5"
      >
        <Quote className="h-3.5 w-3.5 shrink-0" />
        <span>Agregar cita APA aquí...</span>
      </button>

      <div className="my-1 border-t border-slate-100" />

      <div className="grid grid-cols-2 gap-0.5 px-1.5 py-0.5">
        <button
          type="button"
          onClick={() => runAction(onBold)}
          className="flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
        >
          <Bold className="h-3.5 w-3.5 text-slate-500" />
          Negrita
        </button>
        <button
          type="button"
          onClick={() => runAction(onItalic)}
          className="flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
        >
          <Italic className="h-3.5 w-3.5 text-slate-500" />
          Cursiva
        </button>
        <button
          type="button"
          onClick={() => runAction(onBulletList)}
          className="flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
        >
          <List className="h-3.5 w-3.5 text-slate-500" />
          Viñetas
        </button>
        <button
          type="button"
          onClick={() => runAction(onNumberedList)}
          className="flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
        >
          <ListOrdered className="h-3.5 w-3.5 text-slate-500" />
          Numeración
        </button>
      </div>

      <button
        type="button"
        onClick={() => runAction(onLongQuote)}
        className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
      >
        <Quote className="h-3.5 w-3.5 shrink-0 text-slate-500" />
        <span>Cita larga en bloque (≥40 pal.)</span>
      </button>

      {isChapterBody && (
        <>
          <div className="my-1 border-t border-slate-100" />
          <button
            type="button"
            onClick={() => runAction(onHeadingLevel3)}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
          >
            <Type className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>Subtítulo Nivel 3 (negrita cursiva)</span>
          </button>
          <button
            type="button"
            onClick={() => runAction(onHeadingLevel4)}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
          >
            <Type className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>Subtítulo Nivel 4 inline</span>
          </button>
        </>
      )}

      {allowFiguresAndTables && (
        <>
          <div className="my-1 border-t border-slate-100" />
          <button
            type="button"
            onClick={() => runAction(onOpenChart)}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
          >
            <BarChart3 className="h-3.5 w-3.5 shrink-0 text-[#527DA3]" />
            <span>Crear gráfico estadístico APA...</span>
          </button>
          <button
            type="button"
            onClick={() => runAction(onOpenFigure)}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
          >
            <ImageIcon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>Insertar imagen / Figura APA...</span>
          </button>
          <button
            type="button"
            onClick={() => runAction(onOpenTable)}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
          >
            <TableIcon className="h-3.5 w-3.5 shrink-0 text-slate-500" />
            <span>Insertar Tabla APA...</span>
          </button>
        </>
      )}

      {onAddSection && (
        <>
          <div className="my-1 border-t border-slate-100" />
          <button
            type="button"
            onClick={() => runAction(onAddSection)}
            className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
          >
            <FolderPlus className="h-3.5 w-3.5 shrink-0 text-[#527DA3]" />
            <span>Nueva sección en el índice...</span>
          </button>
        </>
      )}

      <div className="my-1 border-t border-slate-100" />
      <div className="grid grid-cols-2 gap-0.5 px-1.5 py-0.5">
        <button
          type="button"
          disabled={!position.hasSelection}
          onClick={() => runAction(onCopy)}
          className="flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100 disabled:opacity-40"
        >
          <Copy className="h-3.5 w-3.5 text-slate-500" />
          Copiar
        </button>
        <button
          type="button"
          onClick={() => runAction(onPasteText)}
          className="flex items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
        >
          <ClipboardPaste className="h-3.5 w-3.5 text-slate-500" />
          Pegar
        </button>
      </div>
    </div>
  );
};
