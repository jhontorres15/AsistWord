import React, {useEffect, useRef} from 'react';
import {TapProject} from '../types/tap';
import {formatReferenceRuns} from '../utils/apaFormatter';
import {parseInlineStyleRuns} from '../utils/richTextParser';
import {PaginatedBlock, PaginatedDocumentResult, wrapTocEntryLines} from '../utils/tapPaginator';
import {IestpffaaEmblem} from './IestpffaaEmblem';

export const TocEntryRow: React.FC<{
  label: string;
  page: string;
  level?: 1 | 2 | 3 | 4;
}> = ({label, page, level = 1}) => {
  const lines = wrapTocEntryLines(label, page, level);
  const padLeft = level === 1 ? '0cm' : level === 2 ? '0.5cm' : level === 3 ? '1.0cm' : '1.5cm';

  if (lines.length <= 1) {
    return (
      <div
        className="flex items-baseline gap-2"
        style={{paddingLeft: padLeft, fontSize: '12pt', lineHeight: 1.5}}
      >
        <span className="min-w-0 break-words">{lines[0]}</span>
        <span className="flex-1 min-w-[12px] border-b border-dotted border-black/50" />
        <span className="shrink-0 tabular-nums">{page}</span>
      </div>
    );
  }

  return (
    <div style={{paddingLeft: padLeft, fontSize: '12pt', lineHeight: 1.5}}>
      {lines.slice(0, -1).map((lineTxt, lIdx) => (
        <div key={lIdx} className="pr-[1.4cm] text-left break-words">
          {lineTxt}
        </div>
      ))}
      <div className="flex items-baseline gap-2">
        <span className="min-w-0 break-words">{lines[lines.length - 1]}</span>
        <span className="flex-1 min-w-[12px] border-b border-dotted border-black/50" />
        <span className="shrink-0 tabular-nums">{page}</span>
      </div>
    </div>
  );
};

interface A4PreviewProps {
  project: TapProject;
  paginated: PaginatedDocumentResult;
  zoom?: number;
  highlightTag?: string;
  autoScrollToHighlight?: boolean;
  scrollTrigger?: number;
  scrollContainerRef?: React.RefObject<HTMLDivElement | null>;
}

function renderInlineStyled(text: string): React.ReactNode {
  const runs = parseInlineStyleRuns(text);
  return runs.map((r, i) => {
    if (r.bold && r.italic) {
      return (
        <strong key={i} className="font-bold italic">
          {r.text}
        </strong>
      );
    }
    if (r.bold) {
      return (
        <strong key={i} className="font-bold">
          {r.text}
        </strong>
      );
    }
    if (r.italic) {
      return (
        <em key={i} className="italic">
          {r.text}
        </em>
      );
    }
    return <React.Fragment key={i}>{r.text}</React.Fragment>;
  });
}

export const A4Preview: React.FC<A4PreviewProps> = ({
  project,
  paginated,
  zoom = 0.78,
  highlightTag,
  autoScrollToHighlight = false,
  scrollTrigger = 0,
  scrollContainerRef,
}) => {
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!autoScrollToHighlight || !highlightTag || !rootRef.current) return;
    const raf = window.requestAnimationFrame(() => {
      const container = rootRef.current;
      if (!container) return;
      const byBlock =
        container.querySelector<HTMLElement>(`[data-a4-section="${highlightTag}"]`) ||
        (highlightTag === 'apendices'
          ? container.querySelector<HTMLElement>('[data-a4-section^="apendice_"]')
          : null);
      const bySheet = Array.from(container.querySelectorAll<HTMLElement>('[data-a4-sheet-tags]')).find((el) =>
        (el.getAttribute('data-a4-sheet-tags') || '').split(',').includes(highlightTag)
      );
      const target = byBlock || bySheet;
      if (!target) return;

      const scroller = scrollContainerRef?.current;
      if (scroller) {
        const scrollerRect = scroller.getBoundingClientRect();
        const targetRect = target.getBoundingClientRect();
        const nextTop = scroller.scrollTop + (targetRect.top - scrollerRect.top) - 16;
        scroller.scrollTo({top: Math.max(0, nextTop), behavior: 'smooth'});
      } else {
        target.scrollIntoView({behavior: 'smooth', block: 'start'});
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [autoScrollToHighlight, highlightTag, scrollTrigger, scrollContainerRef]);

  const renderBlock = (block: PaginatedBlock, idx: number) => {
    switch (block.type) {
      case 'cover':
        return (
          <div key={idx} className="flex h-[246mm] flex-col items-center text-center text-black">
            <div>
              <p style={{fontSize: '14pt', fontWeight: 700, lineHeight: 1.5}}>{project.cover.institutionLine1}</p>
              <p style={{fontSize: '14pt', fontWeight: 700, lineHeight: 1.5}}>{project.cover.institutionLine2}</p>
              <div className="mt-[14mm] mb-2">
                <IestpffaaEmblem customDataUrl={project.cover.customLogoDataUrl} sizePx={304} />
              </div>
            </div>

            <div className="w-full mt-[8mm]">
              <p style={{fontSize: '14pt', fontWeight: 700, lineHeight: 1.5}}>TRABAJO DE APLICACIÓN PROFESIONAL</p>
              <p
                style={{fontSize: '14pt', fontWeight: 700, lineHeight: 1.5, marginTop: '20pt', marginBottom: '20pt'}}
                className="uppercase"
              >
                {project.cover.title || 'TÍTULO DEL TRABAJO DE APLICACIÓN PROFESIONAL'}
              </p>
              <p style={{fontSize: '14pt', fontWeight: 700, lineHeight: 1.5}} className="uppercase">
                PARA OBTENER EL TÍTULO PROFESIONAL TÉCNICO EN {project.cover.program || 'PROGRAMA DE ESTUDIOS'}
              </p>
            </div>

            <div className="w-full" style={{marginTop: '18pt'}}>
              <div>
                <p style={{fontSize: '12pt', fontWeight: 700, lineHeight: 1.5}}>PRESENTADO POR:</p>
                {project.cover.authors.map((auth) => (
                  <p key={auth.id} style={{fontSize: '12pt', fontWeight: 700, lineHeight: 1.5}}>
                    <span className="uppercase">{auth.apellidos},</span> {auth.nombres}
                  </p>
                ))}
              </div>

              <div style={{marginTop: '18pt'}}>
                <p style={{fontSize: '12pt', fontWeight: 700, lineHeight: 1.5}}>Asesor:</p>
                <p style={{fontSize: '12pt', fontWeight: 700, lineHeight: 1.5}}>
                  {project.cover.advisor.grado ? `${project.cover.advisor.grado} ` : ''}
                  <span className="uppercase">{project.cover.advisor.apellidos}</span>{' '}
                  {project.cover.advisor.nombres}
                </p>
              </div>
            </div>

            <div className="mt-auto pt-4">
              <p style={{fontSize: '14pt', fontWeight: 700, lineHeight: 1.5}} className="uppercase">
                {project.cover.year || '2026'}
              </p>
            </div>
          </div>
        );

      case 'blank':
        return (
          <div key={idx} className="flex h-[246mm] items-center justify-center">
            <span className="no-print border border-dashed border-slate-300 px-4 py-2 text-xs text-slate-400">
              Página en blanco (hoja falsa — contabilizada sin numeración visible)
            </span>
          </div>
        );

      case 'spacer':
        return <div key={idx} style={{height: '18pt'}} aria-hidden="true" />;

      case 'title_centered':
        return (
          <p
            key={idx}
            className="text-center font-bold"
            style={{fontSize: `${block.sizePt ?? 12}pt`, marginBottom: '12pt', lineHeight: 1.5}}
          >
            {block.text}
          </p>
        );

      case 'chapter_title':
        return (
          <div key={idx} className="flex h-[246mm] flex-col items-center justify-center pb-[18mm] text-center text-black">
            <p className="font-bold" style={{fontSize: '14pt', lineHeight: 1.5}}>
              {block.chapterHeading}
            </p>
            <p className="mt-7 font-bold" style={{fontSize: '14pt', lineHeight: 1.5}}>
              {block.chapterSubtitle}
            </p>
          </div>
        );

      case 'heading_level_2':
        return (
          <p
            key={idx}
            className="text-left font-bold"
            style={{
              fontSize: '12pt',
              marginTop: block.spaceBefore ? '18pt' : '4pt',
              marginBottom: '4pt',
              lineHeight: 1.5,
            }}
          >
            {block.text}
          </p>
        );

      case 'heading_level_3':
        return (
          <p
            key={idx}
            className="text-left font-bold italic"
            style={{
              fontSize: '12pt',
              marginTop: block.spaceBefore ? '18pt' : '4pt',
              marginBottom: '4pt',
              lineHeight: 1.5,
            }}
          >
            {block.text}
          </p>
        );

      case 'heading_inline_p':
        return (
          <p key={idx} className="tap-body-paragraph">
            <span className="font-bold">{block.heading} </span>
            {renderInlineStyled(block.text)}
          </p>
        );

      case 'paragraph':
        return (
          <p
            key={idx}
            className={
              block.indent
                ? 'tap-body-paragraph'
                : block.align === 'left'
                  ? 'tap-left-noindent'
                  : 'tap-noindent-paragraph'
            }
            style={{
              ...(block.spaceAfter ? {marginBottom: '12pt'} : {}),
              ...(block.continuedToNextPage && block.align === 'justify' ? {textAlignLast: 'justify'} : {}),
            }}
          >
            {renderInlineStyled(block.text)}
          </p>
        );

      case 'list_item':
        return (
          <p
            key={idx}
            className="text-justify"
            style={{
              paddingLeft: '1.9cm',
              textIndent: '-0.63cm',
              margin: 0,
              marginBottom: block.spaceAfter ? '12pt' : 0,
              lineHeight: 1.5,
            }}
          >
            <span className="inline-block w-[0.63cm]">{block.marker}</span>
            {renderInlineStyled(block.text)}
          </p>
        );

      case 'long_quote':
        return (
          <p
            key={idx}
            className="tap-long-quote"
            style={block.continuedToNextPage ? {textAlignLast: 'justify'} : undefined}
          >
            {renderInlineStyled(block.text)}
          </p>
        );

      case 'keywords':
        return (
          <p key={idx} className="tap-left-noindent" style={{marginTop: '12pt'}}>
            <span className="italic">{block.label} </span>
            {block.value}
          </p>
        );

      case 'index_toc':
        return (
          <div key={idx} className="space-y-0.5">
            {block.entries.map((e, i) => (
              <TocEntryRow key={i} label={e.label} page={e.page} level={e.level} />
            ))}
          </div>
        );

      case 'index_figures':
      case 'index_tables':
        return (
          <div key={idx} className="space-y-0.5">
            {block.entries.map((e, i) => (
              <TocEntryRow key={i} label={e.label} page={e.page} level={1} />
            ))}
          </div>
        );

      case 'figure':
        return (
          <div key={idx} style={{marginTop: '10pt', marginBottom: '10pt'}}>
            <p className="font-bold text-left" style={{fontSize: '12pt', lineHeight: 1.5}}>
              Figura {block.indexNumber}
            </p>
            <p className="italic text-left" style={{fontSize: '11pt', lineHeight: 1.35, marginBottom: '6pt'}}>
              {block.figure.title}
            </p>
            {block.figure.imageDataUrl && (
              <div className="my-2 flex justify-center">
                <img
                  src={block.figure.imageDataUrl}
                  alt={block.figure.title}
                  className="max-h-[72mm] max-w-full object-contain border border-slate-200"
                />
              </div>
            )}
            <p className="text-justify" style={{fontSize: '10pt', lineHeight: 1.3}}>
              <span className="italic">Nota. </span>
              {block.figure.note} Fuente: {block.figure.sourceUrl}
            </p>
          </div>
        );

      case 'table':
        return (
          <div key={idx} style={{marginTop: '10pt', marginBottom: '10pt'}}>
            <p className="font-bold text-left" style={{fontSize: '12pt', lineHeight: 1.5}}>
              Tabla {block.indexNumber}
              {block.isContinuation ? ' (continuación)' : ''}
            </p>
            {!block.isContinuation && (
              <p className="italic text-left" style={{fontSize: '11pt', lineHeight: 1.35, marginBottom: '6pt'}}>
                {block.table.title}
              </p>
            )}
            <table className="tap-apa-table">
              <thead>
                <tr>
                  {block.table.headers.map((h, hi) => (
                    <th key={hi}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {block.table.rows.map((row, ri) => {
                  const isBoldRow = Boolean(block.table.boldRows?.includes(ri));
                  return (
                    <tr key={ri}>
                      {row.map((cell, ci) => (
                        <td key={ci} className={isBoldRow ? 'font-bold' : undefined}>
                          {cell}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!block.hasMoreRows && block.table.note.trim() && (
              <p className="text-justify" style={{fontSize: '10pt', lineHeight: 1.3, marginTop: '4pt'}}>
                <span className="italic">Nota. </span>
                {block.table.note}
              </p>
            )}
          </div>
        );

      case 'reference_item': {
        const runs = formatReferenceRuns(block.ref);
        return (
          <p key={idx} className="tap-reference-item">
            {runs.map((r, ri) => (
              <span key={ri} className={r.italic ? 'italic' : ''}>
                {r.text}
              </span>
            ))}
          </p>
        );
      }

      case 'appendix_header':
        return (
          <div key={idx} className="text-center" style={{marginBottom: '12pt'}}>
            <p className="font-bold" style={{fontSize: '12pt', lineHeight: 1.5}}>
              Apéndice {block.appendix.letter}
            </p>
            <p className="font-bold" style={{fontSize: '12pt', lineHeight: 1.5}}>
              {block.appendix.title}
            </p>
          </div>
        );

      case 'appendix_image':
        return (
          <div key={idx} className="my-4 flex flex-col items-center">
            <img
              src={block.imageDataUrl}
              alt={block.title}
              className="max-h-[115mm] max-w-full object-contain border border-slate-200"
            />
            {block.caption && (
              <p className="mt-1.5 text-center italic" style={{fontSize: '10pt', lineHeight: 1.3}}>
                {block.caption}
              </p>
            )}
          </div>
        );
    }
  };

  return (
    <div ref={rootRef} className="print-only-container flex w-max min-w-full flex-col items-center gap-6 pb-12">
      {paginated.sheets.map((sheet) => {
        const isHighlighted = highlightTag && sheet.sectionTags.includes(highlightTag);
        return (
          <div
            key={sheet.sheetIndex}
            data-a4-sheet-tags={sheet.sectionTags.join(',')}
            style={{
              width: `calc(210mm * ${zoom})`,
              marginBottom: `calc((${zoom} - 1) * 297mm)`,
            }}
            className="mx-auto print:w-auto! print:m-0!"
          >
            <div
              style={{
                transform: `scale(${zoom})`,
                transformOrigin: 'top left',
                width: '210mm',
              }}
              className="print:transform-none!"
            >
              <div
                className={`tap-a4-sheet shadow-md border ${
                  isHighlighted ? 'border-[#527DA3] ring-2 ring-[#527DA3]/20' : 'border-slate-200'
                }`}
              >
                {/* Page number top-right inside 2.54cm top margin */}
                {sheet.pageLabel && (
                  <div
                    className="select-none absolute right-[25.4mm] top-[12.5mm] text-black"
                    style={{fontFamily: 'Arial, Helvetica, sans-serif', fontSize: '12pt'}}
                  >
                    {sheet.pageLabel}
                  </div>
                )}

                <div>
                  {sheet.blocks.map((block, bIdx) => {
                    const secId = sheet.blockSectionIds?.[bIdx] || '';
                    return (
                      <div key={bIdx} data-a4-section={secId || undefined}>
                        {renderBlock(block, bIdx)}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
