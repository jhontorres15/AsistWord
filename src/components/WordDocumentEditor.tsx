import React, {forwardRef, useEffect, useImperativeHandle, useMemo, useRef} from 'react';
import {
  BarChart3,
  Bold,
  Edit3,
  FolderPlus,
  Image as ImageIcon,
  Plus,
  Settings2,
  Table as TableIcon,
  Trash2,
  Upload,
} from 'lucide-react';
import {CHAPTER_METADATA, TAP_SECTIONS} from '../data/tapTemplate';
import {
  ChapterBodyKey,
  SectionNodeId,
  TapAppendix,
  TapAppendixImage,
  TapCustomSection,
  TapFigure,
  TapProject,
  TapTable,
} from '../types/tap';
import {formatReferenceRuns, sortReferencesAlphabetically} from '../utils/apaFormatter';
import {parseInlineStyleRuns} from '../utils/richTextParser';
import {
  extractLeadingSectionCode,
  getAppendixImages,
  getUnifiedChapterItems,
  PaginatedDocumentResult,
  parseSectionParagraphBlocks,
  shouldAddSectionGap,
} from '../utils/tapPaginator';
import {TocEntryRow} from './A4Preview';
import {IestpffaaEmblem} from './IestpffaaEmblem';

export interface WordEditorHandle {
  insertTextAtCursor: (text: string, targetSectionId?: string) => void;
  toggleBold: () => void;
  toggleItalic: () => void;
  toggleList: (ordered: boolean) => void;
  insertLongQuote: () => void;
  insertSpacer: () => void;
  insertHeading3: () => void;
  insertHeading4: () => void;
  copySelection: () => Promise<boolean>;
  pasteText: (text: string) => void;
  scrollToSection: (sectionId: string, highlightSnippet?: string, elementSelector?: string) => void;
}

interface WordDocumentEditorProps {
  project: TapProject;
  paginated: PaginatedDocumentResult;
  activeNode: SectionNodeId;
  zoom?: number;
  onSelectNode: (nodeId: SectionNodeId) => void;
  onUpdateSectionText: (sectionId: string, nextValue: string) => void;
  onUpdateCoverTitle: (nextTitle: string) => void;
  onOpenCoverDrawer: () => void;
  onFormatStateChange?: (state: {bold: boolean; italic: boolean}) => void;
  onContextMenuRequest: (e: React.MouseEvent, sectionId: string, hasSelection: boolean) => void;
  onClipboardImagePaste: (dataUrl: string, sectionId: string) => void;
  onOpenFigureModal: (sectionId: string, editing?: TapFigure | null) => void;
  onDeleteFigure: (figureId: string) => void;
  onOpenChartModal: (sectionId: string) => void;
  onOpenTableModal: (sectionId: string, editing?: TapTable | null) => void;
  onUpdateTable?: (tab: TapTable) => void;
  onDeleteTable: (tableId: string) => void;
  onOpenAddSection: (chapterNum: 1 | 2 | 3 | 4 | 5, parentCode?: string) => void;
  onEditCustomSection: (cs: TapCustomSection) => void;
  onDeleteCustomSection: (id: string) => void;
  onOpenAddReference: () => void;
  onAddAppendix: () => void;
  onUpdateAppendix: (app: TapAppendix) => void;
  onDeleteAppendix: (id: string) => void;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function inlineCanonicalToHtml(text: string): string {
  const runs = parseInlineStyleRuns(text);
  return runs
    .map((r) => {
      const safe = escapeHtml(r.text);
      if (r.bold && r.italic) return `<strong><em>${safe}</em></strong>`;
      if (r.bold) return `<strong>${safe}</strong>`;
      if (r.italic) return `<em>${safe}</em>`;
      return safe;
    })
    .join('');
}

function canonicalToHtml(raw: string, firstLineNoIndent = false, parentSectionCode = ''): string {
  const blocks = parseSectionParagraphBlocks(raw || '', {
    firstLineNoIndent,
    defaultAlign: firstLineNoIndent ? 'left' : 'justify',
    parentSectionCode,
  });
  if (blocks.length === 0) {
    return '<p><br></p>';
  }

  const parts: string[] = [];
  let i = 0;
  while (i < blocks.length) {
    const b = blocks[i];
    if (b.type === 'list_item') {
      const tag = b.ordered ? 'ol' : 'ul';
      const items: string[] = [];
      while (i < blocks.length && blocks[i].type === 'list_item' && (blocks[i] as {ordered: boolean}).ordered === b.ordered) {
        const liBlock = blocks[i] as {text: string};
        items.push(`<li>${inlineCanonicalToHtml(liBlock.text)}</li>`);
        i++;
      }
      parts.push(`<${tag}>${items.join('')}</${tag}>`);
      continue;
    }
    if (b.type === 'spacer') {
      parts.push('<p data-block="spacer"><br></p>');
    } else if (b.type === 'heading_level_3') {
      parts.push(`<p data-block="h3"><strong><em>${escapeHtml(b.text)}</em></strong></p>`);
    } else if (b.type === 'heading_inline_p') {
      parts.push(
        `<p data-block="h4"><strong>${escapeHtml(b.heading)}</strong>${b.text ? ` ${inlineCanonicalToHtml(b.text)}` : ' '}</p>`
      );
    } else if (b.type === 'long_quote') {
      parts.push(`<p data-block="long_quote">${inlineCanonicalToHtml(b.text)}</p>`);
    } else if (b.type === 'paragraph') {
      parts.push(`<p>${inlineCanonicalToHtml(b.text) || '<br>'}</p>`);
    }
    i++;
  }

  return parts.length > 0 ? parts.join('') : '<p><br></p>';
}

interface FlatRun {
  text: string;
  bold: boolean;
  italic: boolean;
}

function collectStyledRuns(node: Node, inheritBold: boolean, inheritItalic: boolean, out: FlatRun[]) {
  if (node.nodeType === Node.TEXT_NODE) {
    const txt = (node.textContent || '').replace(/\u00a0/g, ' ');
    if (!txt) return;
    const prev = out[out.length - 1];
    if (prev && prev.bold === inheritBold && prev.italic === inheritItalic) {
      prev.text += txt;
    } else {
      out.push({text: txt, bold: inheritBold, italic: inheritItalic});
    }
    return;
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return;
  const el = node as HTMLElement;
  const tag = el.tagName.toUpperCase();
  if (tag === 'BR') return;

  let nextBold = inheritBold;
  if (tag === 'B' || tag === 'STRONG') {
    nextBold = true;
  } else if (el.style.fontWeight === 'bold' || parseInt(el.style.fontWeight || '0', 10) >= 600) {
    nextBold = true;
  } else if (el.style.fontWeight === 'normal' || el.style.fontWeight === '400') {
    nextBold = false;
  }

  let nextItalic = inheritItalic;
  if (tag === 'I' || tag === 'EM') {
    nextItalic = true;
  } else if (el.style.fontStyle === 'italic' || el.style.fontStyle === 'oblique') {
    nextItalic = true;
  } else if (el.style.fontStyle === 'normal') {
    nextItalic = false;
  }

  Array.from(el.childNodes).forEach((child) => collectStyledRuns(child, nextBold, nextItalic, out));
}

function serializeInline(node: Node): string {
  const runs: FlatRun[] = [];
  collectStyledRuns(node, false, false, runs);
  return runs
    .map((r) => {
      if (!r.bold && !r.italic) return r.text;
      const lead = r.text.match(/^\s*/)?.[0] || '';
      const trail = r.text.match(/\s*$/)?.[0] || '';
      const core = r.text.trim();
      if (!core) return r.text;
      if (r.bold && r.italic) return `${lead}***${core}***${trail}`;
      if (r.bold) return `${lead}**${core}**${trail}`;
      return `${lead}*${core}*${trail}`;
    })
    .join('');
}

function domToCanonical(root: HTMLElement): string {
  const lines: string[] = [];

  const processChild = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent || '').replace(/\u00a0/g, ' ').trim();
      if (txt) lines.push(txt);
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const el = node as HTMLElement;
    const tag = el.tagName.toUpperCase();

    if (tag === 'UL') {
      const listItems: string[] = [];
      el.querySelectorAll(':scope > li').forEach((li) => {
        const txt = serializeInline(li).trim();
        if (txt) listItems.push(`- ${txt}`);
      });
      if (listItems.length > 0) lines.push(listItems.join('\n'));
      return;
    }

    if (tag === 'OL') {
      const listItems: string[] = [];
      el.querySelectorAll(':scope > li').forEach((li, idx) => {
        const txt = serializeInline(li).trim();
        if (txt) listItems.push(`${idx + 1}. ${txt}`);
      });
      if (listItems.length > 0) lines.push(listItems.join('\n'));
      return;
    }

    if (tag === 'P' || tag === 'DIV' || tag === 'BLOCKQUOTE' || tag === 'H3' || tag === 'H4') {
      const blockType = el.dataset.block;
      const plain = (el.textContent || '').replace(/\u00a0/g, ' ').trim();
      if (blockType === 'spacer') {
        lines.push('[[espacio]]');
        return;
      }
      if (!plain) {
        if (lines.length > 0 && lines[lines.length - 1] !== '[[espacio]]') {
          lines.push('[[espacio]]');
        }
        return;
      }

      if (blockType === 'h3' || tag === 'H3') {
        lines.push(`### ${plain}`);
      } else if (blockType === 'long_quote' || tag === 'BLOCKQUOTE') {
        lines.push(`[[cita_larga]]${serializeInline(el).trim()}[[/cita_larga]]`);
      } else if (blockType === 'h4' || tag === 'H4') {
        // Strip leading ** around heading if generated by canonicalToHtml
        const cleaned = serializeInline(el)
          .trim()
          .replace(/^\*\*([^*]+)\*\*/, '$1');
        lines.push(`#### ${cleaned}`);
      } else {
        const serialized = serializeInline(el).trim();
        if (serialized) lines.push(serialized);
      }
      return;
    }

    const fallback = serializeInline(el).trim();
    if (fallback) lines.push(fallback);
  };

  Array.from(root.childNodes).forEach(processChild);
  while (lines.length > 0 && lines[lines.length - 1] === '[[espacio]]') {
    lines.pop();
  }
  return lines.join('\n\n');
}

interface EditableProseProps {
  sectionId: string;
  value: string;
  isActive?: boolean;
  firstLineNoIndent?: boolean;
  itemGap?: boolean;
  parentSectionCode?: string;
  placeholder?: string;
  registerNode: (sectionId: string, el: HTMLDivElement | null, syncFn: () => void) => void;
  onFocusSection: (sectionId: string) => void;
  onSaveCursorRange: (sectionId: string) => void;
  onChange: (nextVal: string) => void;
  onContextMenu: (e: React.MouseEvent<HTMLDivElement>) => void;
  onImagePaste: (dataUrl: string) => void;
}

const EditableProseSection: React.FC<EditableProseProps> = ({
  sectionId,
  value,
  isActive = false,
  firstLineNoIndent = false,
  itemGap = false,
  parentSectionCode = '',
  placeholder,
  registerNode,
  onFocusSection,
  onSaveCursorRange,
  onChange,
  onContextMenu,
  onImagePaste,
}) => {
  const divRef = useRef<HTMLDivElement | null>(null);
  const lastCanonicalRef = useRef<string>('__INIT__');

  const syncDomToState = () => {
    const el = divRef.current;
    if (!el) return;
    const next = domToCanonical(el);
    el.dataset.empty = next.trim() ? 'false' : 'true';
    lastCanonicalRef.current = next;
    onChange(next);
  };

  useEffect(() => {
    registerNode(sectionId, divRef.current, syncDomToState);
    return () => registerNode(sectionId, null, syncDomToState);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sectionId]);

  useEffect(() => {
    const el = divRef.current;
    if (!el) return;
    if (value !== lastCanonicalRef.current) {
      el.innerHTML = canonicalToHtml(value, firstLineNoIndent, parentSectionCode);
      lastCanonicalRef.current = value;
    }
  }, [value, firstLineNoIndent, parentSectionCode]);

  const handlePaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const items = e.clipboardData?.items;
    if (items) {
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.startsWith('image/')) {
          const file = items[i].getAsFile();
          if (file) {
            e.preventDefault();
            const reader = new FileReader();
            reader.onload = () => {
              if (typeof reader.result === 'string') {
                onImagePaste(reader.result);
              }
            };
            reader.readAsDataURL(file);
            return;
          }
        }
      }
    }

    // Paste plain text cleanly in Arial 12 without external Word/web HTML styles
    const plain = e.clipboardData?.getData('text/plain');
    if (plain !== undefined && plain !== null) {
      e.preventDefault();
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const range = sel.getRangeAt(0);
        range.deleteContents();
        const lines = plain.split(/\r?\n/);
        if (lines.length === 1) {
          const tn = document.createTextNode(lines[0]);
          range.insertNode(tn);
          range.setStartAfter(tn);
          range.collapse(true);
        } else {
          const frag = document.createDocumentFragment();
          let lastNode: Node | null = null;
          lines.forEach((line, idx) => {
            if (!line.trim() && idx > 0) return;
            const p = document.createElement('p');
            p.textContent = line;
            frag.appendChild(p);
            lastNode = p;
          });
          range.insertNode(frag);
          if (lastNode) {
            range.selectNodeContents(lastNode);
            range.collapse(false);
          }
        }
        sel.removeAllRanges();
        sel.addRange(range);
        syncDomToState();
      }
    }
  };

  return (
    <div
      ref={divRef}
      contentEditable
      suppressContentEditableWarning
      data-placeholder={placeholder}
      data-empty={value.trim() ? 'false' : 'true'}
      data-active={isActive ? 'true' : 'false'}
      onFocus={() => {
        onFocusSection(sectionId);
        onSaveCursorRange(sectionId);
      }}
      onKeyUp={() => onSaveCursorRange(sectionId)}
      onMouseUp={() => onSaveCursorRange(sectionId)}
      onInput={syncDomToState}
      onBlur={syncDomToState}
      onPaste={handlePaste}
      onContextMenu={(e) => {
        onFocusSection(sectionId);
        onSaveCursorRange(sectionId);
        onContextMenu(e);
      }}
      className={`tap-editable-prose ${firstLineNoIndent ? 'tap-first-noindent' : ''} ${itemGap ? 'tap-item-gap' : ''}`}
    />
  );
};

export const WordDocumentEditor = forwardRef<WordEditorHandle, WordDocumentEditorProps>(
  (
    {
      project,
      paginated,
      activeNode,
      zoom = 0.92,
      onSelectNode,
      onUpdateSectionText,
      onUpdateCoverTitle,
      onOpenCoverDrawer,
      onFormatStateChange,
      onContextMenuRequest,
      onClipboardImagePaste,
      onOpenFigureModal,
      onDeleteFigure,
      onOpenChartModal,
      onOpenTableModal,
      onUpdateTable,
      onDeleteTable,
      onOpenAddSection,
      onEditCustomSection,
      onDeleteCustomSection,
      onOpenAddReference,
      onAddAppendix,
      onUpdateAppendix,
      onDeleteAppendix,
    },
    ref
  ) => {
    const editableNodesRef = useRef<Map<string, {el: HTMLDivElement; sync: () => void}>>(new Map());
    const sectionContainerRef = useRef<Map<string, HTMLElement>>(new Map());
    const savedCursorRef = useRef<{sectionId: string; range: Range} | null>(null);
    const activeFocusedSectionRef = useRef<string>('cap1_1_1');

    const measureRangeFormat = (root: HTMLElement, range: Range): {bold: boolean; italic: boolean} => {
      if (range.collapsed) {
        let bold = false;
        let italic = false;
        try {
          if (document.activeElement === root || root.contains(document.activeElement)) {
            bold = document.queryCommandState('bold');
            italic = document.queryCommandState('italic');
            return {bold, italic};
          }
        } catch {
          // Ignore queryCommandState errors
        }
        const nodeEl =
          range.startContainer.nodeType === Node.ELEMENT_NODE
            ? (range.startContainer as HTMLElement)
            : range.startContainer.parentElement;
        if (nodeEl) {
          const cs = window.getComputedStyle(nodeEl);
          bold = cs.fontWeight === 'bold' || parseInt(cs.fontWeight || '400', 10) >= 600;
          italic = cs.fontStyle === 'italic' || cs.fontStyle === 'oblique';
        }
        return {bold, italic};
      }

      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let checkedAny = false;
      let allBold = true;
      let allItalic = true;

      let cur: Node | null = walker.nextNode();
      while (cur) {
        const textNode = cur as Text;
        if (range.intersectsNode(textNode)) {
          const startOff = textNode === range.startContainer ? range.startOffset : 0;
          const endOff = textNode === range.endContainer ? range.endOffset : textNode.data.length;
          const slice = textNode.data.slice(startOff, endOff);
          if (slice.replace(/\u200b/g, '').trim().length > 0 && textNode.parentElement) {
            checkedAny = true;
            const cs = window.getComputedStyle(textNode.parentElement);
            const nodeBold = cs.fontWeight === 'bold' || parseInt(cs.fontWeight || '400', 10) >= 600;
            const nodeItalic = cs.fontStyle === 'italic' || cs.fontStyle === 'oblique';
            if (!nodeBold) allBold = false;
            if (!nodeItalic) allItalic = false;
          }
        }
        cur = walker.nextNode();
      }

      if (!checkedAny) return {bold: false, italic: false};
      return {bold: allBold, italic: allItalic};
    };

    const reportCurrentFormatState = () => {
      if (!onFormatStateChange) return;
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) {
        onFormatStateChange({bold: false, italic: false});
        return;
      }
      const range = sel.getRangeAt(0);
      for (const [, entry] of editableNodesRef.current.entries()) {
        if (entry.el.contains(range.commonAncestorContainer)) {
          onFormatStateChange(measureRangeFormat(entry.el, range));
          return;
        }
      }
      onFormatStateChange({bold: false, italic: false});
    };

    useEffect(() => {
      const handleSelectionChange = () => {
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0) {
          const range = sel.getRangeAt(0);
          for (const [secId, entry] of editableNodesRef.current.entries()) {
            if (entry.el.contains(range.commonAncestorContainer)) {
              savedCursorRef.current = {sectionId: secId, range: range.cloneRange()};
              activeFocusedSectionRef.current = secId;
              break;
            }
          }
        }
        reportCurrentFormatState();
      };
      document.addEventListener('selectionchange', handleSelectionChange);
      return () => document.removeEventListener('selectionchange', handleSelectionChange);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [onFormatStateChange]);

    const registerNode = (sectionId: string, el: HTMLDivElement | null, syncFn: () => void) => {
      if (el) {
        editableNodesRef.current.set(sectionId, {el, sync: syncFn});
      } else {
        editableNodesRef.current.delete(sectionId);
      }
    };

    const registerSectionContainer = (sectionId: string, el: HTMLElement | null) => {
      if (el) sectionContainerRef.current.set(sectionId, el);
      else sectionContainerRef.current.delete(sectionId);
    };

    const saveCursorRange = (sectionId: string) => {
      const entry = editableNodesRef.current.get(sectionId);
      const sel = window.getSelection();
      if (!entry || !sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      if (entry.el.contains(range.commonAncestorContainer)) {
        savedCursorRef.current = {sectionId, range: range.cloneRange()};
        activeFocusedSectionRef.current = sectionId;
      }
    };

    const focusWithSavedRange = (preferredSectionId?: string): {el: HTMLDivElement; sync: () => void; range: Range; sectionId: string} | null => {
      const sel = window.getSelection();
      if (sel && sel.rangeCount > 0) {
        const liveRange = sel.getRangeAt(0);
        for (const [secId, liveEntry] of editableNodesRef.current.entries()) {
          if (liveEntry.el.contains(liveRange.commonAncestorContainer)) {
            if (!preferredSectionId || preferredSectionId === secId) {
              if (document.activeElement !== liveEntry.el) liveEntry.el.focus();
              return {...liveEntry, range: liveRange, sectionId: secId};
            }
          }
        }
      }

      const targetId =
        preferredSectionId ||
        savedCursorRef.current?.sectionId ||
        (editableNodesRef.current.has(activeNode) ? activeNode : activeFocusedSectionRef.current);
      const entry = editableNodesRef.current.get(targetId);
      if (!entry || !sel) return null;

      entry.el.focus();

      let range: Range;
      if (
        savedCursorRef.current &&
        savedCursorRef.current.sectionId === targetId &&
        entry.el.contains(savedCursorRef.current.range.commonAncestorContainer)
      ) {
        range = savedCursorRef.current.range.cloneRange();
      } else {
        range = document.createRange();
        range.selectNodeContents(entry.el);
        range.collapse(false);
      }
      sel.removeAllRanges();
      sel.addRange(range);
      return {...entry, range, sectionId: targetId};
    };

    useImperativeHandle(ref, () => ({
      insertTextAtCursor: (text: string, targetSectionId?: string) => {
        const ctx = focusWithSavedRange(targetSectionId);
        if (!ctx) return;
        const {range, sync, el} = ctx;

        // Check if inserting [[cita_larga]]...[[/cita_larga]]
        const lqMatch = text.trim().match(/^\[\[cita_larga\]\]([\s\S]*?)\[\[\/cita_larga\]\]$/);
        if (lqMatch) {
          const p = document.createElement('p');
          p.dataset.block = 'long_quote';
          p.textContent = lqMatch[1].trim();
          range.deleteContents();
          range.insertNode(p);
          const nextRange = document.createRange();
          nextRange.selectNodeContents(p);
          nextRange.collapse(false);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(nextRange);
          savedCursorRef.current = {sectionId: activeFocusedSectionRef.current, range: nextRange.cloneRange()};
          sync();
          return;
        }

        range.deleteContents();
        const tn = document.createTextNode(text);
        range.insertNode(tn);
        const nextRange = document.createRange();
        nextRange.setStartAfter(tn);
        nextRange.collapse(true);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(nextRange);
        if (el.contains(nextRange.commonAncestorContainer)) {
          savedCursorRef.current = {sectionId: activeFocusedSectionRef.current, range: nextRange.cloneRange()};
        }
        sync();
      },
      toggleBold: () => {
        const ctx = focusWithSavedRange();
        if (!ctx) return;
        try {
          document.execCommand('styleWithCSS', false, 'false');
        } catch {
          // Ignore unsupported command
        }
        const before = measureRangeFormat(ctx.el, ctx.range);
        const targetBold = !before.bold;
        document.execCommand('bold');
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && !ctx.range.collapsed) {
          const post = measureRangeFormat(ctx.el, sel.getRangeAt(0));
          if (post.bold !== targetBold) {
            document.execCommand('bold');
          }
        }
        if (sel && sel.rangeCount > 0 && ctx.el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
          savedCursorRef.current = {sectionId: ctx.sectionId, range: sel.getRangeAt(0).cloneRange()};
        }
        reportCurrentFormatState();
        ctx.sync();
      },
      toggleItalic: () => {
        const ctx = focusWithSavedRange();
        if (!ctx) return;
        try {
          document.execCommand('styleWithCSS', false, 'false');
        } catch {
          // Ignore unsupported command
        }
        const before = measureRangeFormat(ctx.el, ctx.range);
        const targetItalic = !before.italic;
        document.execCommand('italic');
        const sel = window.getSelection();
        if (sel && sel.rangeCount > 0 && !ctx.range.collapsed) {
          const post = measureRangeFormat(ctx.el, sel.getRangeAt(0));
          if (post.italic !== targetItalic) {
            document.execCommand('italic');
          }
        }
        if (sel && sel.rangeCount > 0 && ctx.el.contains(sel.getRangeAt(0).commonAncestorContainer)) {
          savedCursorRef.current = {sectionId: ctx.sectionId, range: sel.getRangeAt(0).cloneRange()};
        }
        reportCurrentFormatState();
        ctx.sync();
      },
      toggleList: (ordered: boolean) => {
        const ctx = focusWithSavedRange();
        if (!ctx) return;
        document.execCommand(ordered ? 'insertOrderedList' : 'insertUnorderedList');
        ctx.sync();
      },
      insertLongQuote: () => {
        const ctx = focusWithSavedRange();
        if (!ctx) return;
        const selText = ctx.range.toString().trim();
        const p = document.createElement('p');
        p.dataset.block = 'long_quote';
        p.textContent =
          selText ||
          'Cita textual de 40 o más palabras sin comillas y con sangría de 1,27 cm, punto antes de la referencia (Autor, año, p. X).';
        ctx.range.deleteContents();
        ctx.range.insertNode(p);
        const nextR = document.createRange();
        nextR.selectNodeContents(p);
        nextR.collapse(false);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(nextR);
        ctx.sync();
      },
      insertSpacer: () => {
        const ctx = focusWithSavedRange();
        if (!ctx) return;
        const p = document.createElement('p');
        p.dataset.block = 'spacer';
        p.innerHTML = '<br>';
        ctx.range.deleteContents();
        ctx.range.insertNode(p);
        const nextP = document.createElement('p');
        nextP.innerHTML = '<br>';
        p.after(nextP);
        const nextR = document.createRange();
        nextR.selectNodeContents(nextP);
        nextR.collapse(true);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(nextR);
        ctx.sync();
      },
      insertHeading3: () => {
        const ctx = focusWithSavedRange();
        if (!ctx) return;
        const targetId = savedCursorRef.current?.sectionId || activeFocusedSectionRef.current;
        const builtInCode = TAP_SECTIONS.find((s) => s.id === targetId)?.code;
        const customCode = (project.customSections || []).find((cs) => cs.id === targetId)?.code;
        const baseCode = builtInCode || customCode || '';
        let nextHeadingLabel = 'Subtítulo nivel 3';
        if (baseCode) {
          const existingH3Count = ctx.el.querySelectorAll('p[data-block="h3"], h3').length;
          const prefix = `${baseCode}.`;
          const childCustomCount = (project.customSections || []).filter((cs) =>
            cs.code.trim().startsWith(prefix)
          ).length;
          nextHeadingLabel = `${baseCode}.${existingH3Count + childCustomCount + 1}. Subtítulo`;
        }
        const p = document.createElement('p');
        p.dataset.block = 'h3';
        p.innerHTML = `<strong><em>${nextHeadingLabel}</em></strong>`;
        ctx.range.deleteContents();
        ctx.range.insertNode(p);
        const nextR = document.createRange();
        nextR.selectNodeContents(p);
        nextR.collapse(false);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(nextR);
        ctx.sync();
      },
      insertHeading4: () => {
        const ctx = focusWithSavedRange();
        if (!ctx) return;
        const p = document.createElement('p');
        p.dataset.block = 'h4';
        p.innerHTML = '<strong>Subtítulo nivel 4.</strong> Redacta el párrafo a continuación.';
        ctx.range.deleteContents();
        ctx.range.insertNode(p);
        const nextR = document.createRange();
        nextR.selectNodeContents(p);
        nextR.collapse(false);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(nextR);
        ctx.sync();
      },
      copySelection: async () => {
        const sel = window.getSelection();
        const txt = sel?.toString() || '';
        if (!txt) return false;
        await navigator.clipboard?.writeText(txt);
        return true;
      },
      pasteText: (text: string) => {
        const ctx = focusWithSavedRange();
        if (!ctx) return;
        ctx.range.deleteContents();
        const tn = document.createTextNode(text);
        ctx.range.insertNode(tn);
        const nextR = document.createRange();
        nextR.setStartAfter(tn);
        nextR.collapse(true);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(nextR);
        ctx.sync();
      },
      scrollToSection: (sectionId: string, highlightSnippet?: string, elementSelector?: string) => {
        const container = sectionContainerRef.current.get(sectionId);
        const entry = editableNodesRef.current.get(sectionId);
        if (elementSelector) {
          const targetEl =
            container?.querySelector<HTMLElement>(elementSelector) ||
            document.querySelector<HTMLElement>(elementSelector);
          if (targetEl) {
            targetEl.scrollIntoView({behavior: 'smooth', block: 'center'});
            targetEl.classList.add('ring-2', 'ring-[#527DA3]/50', 'bg-[#527DA3]/5');
            window.setTimeout(() => {
              targetEl.classList.remove('ring-2', 'ring-[#527DA3]/50', 'bg-[#527DA3]/5');
            }, 1800);
            return;
          }
        }
        if (highlightSnippet && entry) {
          const needle = highlightSnippet.trim().toLowerCase();
          const paragraphs = Array.from(entry.el.querySelectorAll('p, li'));
          const matchedEl = paragraphs.find((p) => (p.textContent || '').toLowerCase().includes(needle));
          if (matchedEl) {
            matchedEl.scrollIntoView({behavior: 'smooth', block: 'center'});
            window.setTimeout(() => entry.el.focus(), 220);
            return;
          }
        }
        if (container) {
          container.scrollIntoView({behavior: 'smooth', block: 'start'});
        }
        if (entry) {
          window.setTimeout(() => {
            entry.el.focus();
          }, 220);
        }
      },
    }));

    // Precompute global correlative numbering for Figura 1, Figura 2... and Tabla 1, Tabla 2...
    const {figureNumbers, tableNumbers, chapterItemsByNum} = useMemo(() => {
      const figMap = new Map<string, number>();
      const tabMap = new Map<string, number>();
      const byChap: Record<1 | 2 | 3 | 4 | 5, ReturnType<typeof getUnifiedChapterItems>> = {
        1: [],
        2: [],
        3: [],
        4: [],
        5: [],
      };
      let fIdx = 1;
      let tIdx = 1;
      for (const ch of [1, 2, 3, 4, 5] as const) {
        const items = getUnifiedChapterItems(project, ch);
        byChap[ch] = items;
        for (const item of items) {
          for (const fig of project.figures.filter((f) => f.sectionId === item.id)) {
            figMap.set(fig.id, fIdx++);
          }
          for (const tab of project.tables.filter((t) => t.sectionId === item.id)) {
            tabMap.set(tab.id, tIdx++);
          }
        }
      }
      return {figureNumbers: figMap, tableNumbers: tabMap, chapterItemsByNum: byChap};
    }, [project]);

    const sortedRefs = useMemo(() => sortReferencesAlphabetically(project.references), [project.references]);

    const tocPageLookup = useMemo(() => {
      const map = new Map<string, string>();
      for (const e of paginated.tocEntries) {
        map.set(e.label, e.page);
      }
      return map;
    }, [paginated.tocEntries]);

    return (
      <div className="w-max min-w-full pb-16">
        <div
          style={{
            width: `calc(210mm * ${zoom})`,
          }}
          className="mx-auto"
        >
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'top left',
              width: '210mm',
            }}
            className="space-y-6"
          >
          {/* 1. CARÁTULA A4 */}
          <section
            ref={(el) => registerSectionContainer('caratula', el)}
            onClick={() => onSelectNode('caratula')}
            className={`tap-word-sheet shadow-md border ${
              activeNode === 'caratula' ? 'border-[#527DA3] ring-2 ring-[#527DA3]/15' : 'border-slate-300'
            }`}
            style={{minHeight: '297mm'}}
          >
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenCoverDrawer();
              }}
              className="no-print absolute right-5 top-5 inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#527DA3] shadow-xs hover:bg-slate-50"
            >
              <Settings2 className="h-3.5 w-3.5" />
              Editar portada e insignia
            </button>

            <div className="flex h-[246mm] flex-col items-center text-center text-black">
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
                  contentEditable
                  suppressContentEditableWarning
                  onBlur={(e) => onUpdateCoverTitle((e.currentTarget.textContent || '').trim().toUpperCase())}
                  style={{fontSize: '14pt', fontWeight: 700, lineHeight: 1.5, marginTop: '20pt', marginBottom: '20pt'}}
                  className="uppercase outline-none rounded px-2 hover:bg-slate-50 focus:bg-slate-50"
                  title="Haz clic para editar el título directamente"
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
          </section>

          {/* 2. PÁGINA EN BLANCO (HOJA FALSA) */}
          <div className="flex items-center justify-center rounded border border-dashed border-slate-300 bg-white/70 py-6 text-xs text-slate-500">
            Página en blanco (hoja falsa — contabilizada sin numeración visible)
          </div>

          {/* 3. PRELIMINARES (Numeración romana minúscula) */}
          <section className="tap-word-sheet shadow-md border border-slate-300 space-y-8">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-[11px] font-medium text-slate-500">
              <span>Preliminares — Numeración romana desde Carátula (iii, iv, v...) en extremo superior derecho</span>
              <span>Márgenes A4: 2,54 cm · Arial 12 · 1.5</span>
            </div>

            {/* Agradecimientos */}
            <div
              ref={(el) => registerSectionContainer('agradecimientos', el)}
              onClick={() => onSelectNode('agradecimientos')}
              className={`rounded p-1 transition ${activeNode === 'agradecimientos' ? 'ring-1 ring-[#527DA3]/20' : ''}`}
            >
              <div className="relative flex items-center justify-center" style={{marginBottom: '12pt'}}>
                <p className="text-center font-bold" style={{fontSize: '12pt', lineHeight: 1.5}}>
                  Agradecimientos
                </p>
                {paginated.sectionPageMap.agradecimientos && (
                  <span className="no-print absolute right-0 font-mono-num text-[11px] font-semibold text-slate-500">
                    Pág. {paginated.sectionPageMap.agradecimientos}
                  </span>
                )}
              </div>
              <EditableProseSection
                sectionId="agradecimientos"
                value={project.preliminaries.agradecimientos}
                placeholder="Haz clic aquí y redacta tus agradecimientos (máx. 1 hoja)..."
                registerNode={registerNode}
                onFocusSection={onSelectNode}
                onSaveCursorRange={saveCursorRange}
                onChange={(val) => onUpdateSectionText('agradecimientos', val)}
                onContextMenu={(e) => {
                  const hasSel = Boolean(window.getSelection()?.toString());
                  onContextMenuRequest(e, 'agradecimientos', hasSel);
                }}
                onImagePaste={(url) => onClipboardImagePaste(url, 'agradecimientos')}
              />
            </div>

            <div className="border-t border-dashed border-slate-300 pt-4" />

            {/* Índices automáticos */}
            <div
              ref={(el) => registerSectionContainer('indices', el)}
              onClick={() => onSelectNode('indices')}
              className="space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                {paginated.sectionPageMap.indices && (
                  <span className="no-print font-mono-num text-[11px] font-semibold text-slate-500">
                    Pág. {paginated.sectionPageMap.indices}
                  </span>
                )}
                <p className="text-center font-bold flex-1" style={{fontSize: '12pt', lineHeight: 1.5}}>
                  Índice
                </p>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenAddSection(2);
                  }}
                  className="no-print inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#527DA3] hover:bg-slate-50"
                >
                  <FolderPlus className="h-3 w-3" />
                  Nueva sección
                </button>
              </div>
              <div className="space-y-0.5">
                {paginated.tocEntries.map((entry, idx) => (
                  <TocEntryRow key={idx} label={entry.label} page={entry.page} level={entry.level} />
                ))}
              </div>

              {paginated.tableIndexEntries.length > 0 && (
                <div className="pt-4">
                  <p className="text-center font-bold" style={{fontSize: '12pt', marginBottom: '8pt', lineHeight: 1.5}}>
                    Índice de tablas
                  </p>
                  <div className="space-y-0.5">
                    {paginated.tableIndexEntries.map((t, i) => (
                      <div
                        key={t.id || i}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectNode(t.sectionId);
                          const targetEl = document.querySelector<HTMLElement>(`[data-table-id="${t.id}"]`);
                          if (targetEl) {
                            targetEl.scrollIntoView({behavior: 'smooth', block: 'center'});
                            targetEl.classList.add('ring-2', 'ring-[#527DA3]/50', 'bg-[#527DA3]/5');
                            window.setTimeout(() => {
                              targetEl.classList.remove('ring-2', 'ring-[#527DA3]/50', 'bg-[#527DA3]/5');
                            }, 1800);
                          }
                        }}
                        title={`Ir a Pág. ${t.page}`}
                        className="cursor-pointer rounded transition-colors hover:bg-slate-50"
                      >
                        <TocEntryRow label={t.label} page={t.page} level={1} />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {paginated.figureIndexEntries.length > 0 && (
                <div className="pt-4">
                  <p className="text-center font-bold" style={{fontSize: '12pt', marginBottom: '8pt', lineHeight: 1.5}}>
                    Índice de figuras
                  </p>
                  <div className="space-y-0.5">
                    {paginated.figureIndexEntries.map((f, i) => (
                      <div
                        key={f.id || i}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectNode(f.sectionId);
                          const targetEl = document.querySelector<HTMLElement>(`[data-figure-id="${f.id}"]`);
                          if (targetEl) {
                            targetEl.scrollIntoView({behavior: 'smooth', block: 'center'});
                            targetEl.classList.add('ring-2', 'ring-[#527DA3]/50', 'bg-[#527DA3]/5');
                            window.setTimeout(() => {
                              targetEl.classList.remove('ring-2', 'ring-[#527DA3]/50', 'bg-[#527DA3]/5');
                            }, 1800);
                          }
                        }}
                        title={`Ir a Pág. ${f.page}`}
                        className="cursor-pointer rounded transition-colors hover:bg-slate-50"
                      >
                        <TocEntryRow label={f.label} page={f.page} level={1} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="border-t border-dashed border-slate-300 pt-4" />

            {/* Resumen */}
            <div
              ref={(el) => registerSectionContainer('resumen', el)}
              onClick={() => onSelectNode('resumen')}
            >
              <div className="relative flex items-center justify-center" style={{marginBottom: '12pt'}}>
                <p className="text-center font-bold" style={{fontSize: '12pt', lineHeight: 1.5}}>
                  Resumen
                </p>
                {paginated.sectionPageMap.resumen && (
                  <span className="no-print absolute right-0 font-mono-num text-[11px] font-semibold text-slate-500">
                    Pág. {paginated.sectionPageMap.resumen}
                  </span>
                )}
              </div>
              <EditableProseSection
                sectionId="resumen"
                value={project.preliminaries.resumen}
                placeholder="Redacta el Resumen en pasado (con sangría de 1,27 cm desde el primer párrafo)..."
                registerNode={registerNode}
                onFocusSection={onSelectNode}
                onSaveCursorRange={saveCursorRange}
                onChange={(val) => onUpdateSectionText('resumen', val)}
                onContextMenu={(e) => {
                  const hasSel = Boolean(window.getSelection()?.toString());
                  onContextMenuRequest(e, 'resumen', hasSel);
                }}
                onImagePaste={(url) => onClipboardImagePaste(url, 'resumen')}
              />
              {project.preliminaries.palabrasClave.length > 0 && (
                <p className="tap-left-noindent" style={{marginTop: '12pt'}}>
                  <span className="italic">Palabras clave: </span>
                  {project.preliminaries.palabrasClave.join(', ')}
                </p>
              )}
            </div>

            <div className="border-t border-dashed border-slate-300 pt-4" />

            {/* Abstract */}
            <div
              ref={(el) => registerSectionContainer('abstract', el)}
              onClick={() => onSelectNode('abstract')}
            >
              <div className="relative flex items-center justify-center" style={{marginBottom: '12pt'}}>
                <p className="text-center font-bold" style={{fontSize: '12pt', lineHeight: 1.5}}>
                  Abstract
                </p>
                {paginated.sectionPageMap.abstract && (
                  <span className="no-print absolute right-0 font-mono-num text-[11px] font-semibold text-slate-500">
                    Pág. {paginated.sectionPageMap.abstract}
                  </span>
                )}
              </div>
              <EditableProseSection
                sectionId="abstract"
                value={project.preliminaries.abstract}
                placeholder="Traducción fiel al inglés del Resumen..."
                registerNode={registerNode}
                onFocusSection={onSelectNode}
                onSaveCursorRange={saveCursorRange}
                onChange={(val) => onUpdateSectionText('abstract', val)}
                onContextMenu={(e) => {
                  const hasSel = Boolean(window.getSelection()?.toString());
                  onContextMenuRequest(e, 'abstract', hasSel);
                }}
                onImagePaste={(url) => onClipboardImagePaste(url, 'abstract')}
              />
              {project.preliminaries.palabrasClave.length > 0 && (
                <p className="tap-left-noindent" style={{marginTop: '12pt'}}>
                  <span className="italic">Keywords: </span>
                  {project.preliminaries.palabrasClave.map((k) => k.toLowerCase()).join(', ')}
                </p>
              )}
            </div>

            <div className="border-t border-dashed border-slate-300 pt-4" />

            {/* Introducción */}
            <div
              ref={(el) => registerSectionContainer('introduccion', el)}
              onClick={() => onSelectNode('introduccion')}
            >
              <div className="relative flex items-center justify-center" style={{marginBottom: '12pt'}}>
                <p className="text-center font-bold" style={{fontSize: '12pt', lineHeight: 1.5}}>
                  Introducción
                </p>
                {paginated.sectionPageMap.introduccion && (
                  <span className="no-print absolute right-0 font-mono-num text-[11px] font-semibold text-slate-500">
                    Pág. {paginated.sectionPageMap.introduccion}
                  </span>
                )}
              </div>
              <EditableProseSection
                sectionId="introduccion"
                value={project.preliminaries.introduccion}
                placeholder="Presenta la línea de investigación del programa de estudios..."
                registerNode={registerNode}
                onFocusSection={onSelectNode}
                onSaveCursorRange={saveCursorRange}
                onChange={(val) => onUpdateSectionText('introduccion', val)}
                onContextMenu={(e) => {
                  const hasSel = Boolean(window.getSelection()?.toString());
                  onContextMenuRequest(e, 'introduccion', hasSel);
                }}
                onImagePaste={(url) => onClipboardImagePaste(url, 'introduccion')}
              />
            </div>
          </section>

          {/* 4. CAPÍTULOS I - V (Portada de capítulo en hoja propia; luego flujo continuo sin saltos dentro del capítulo; numeración arábiga) */}
          {([1, 2, 3, 4, 5] as const).map((chapterNum) => {
            const meta = CHAPTER_METADATA[chapterNum];
            const chTitle = meta.chapterTitle;
            const items = chapterItemsByNum[chapterNum];
            const startPageLabel = tocPageLookup.get(chTitle) || '';
            const firstItemPage = items[0] ? paginated.sectionPageMap[items[0].id] || '' : '';
            let lastParent = '';

            return (
              <React.Fragment key={chapterNum}>
                <section
                  className="tap-word-sheet shadow-md border border-slate-300"
                  style={{minHeight: '297mm'}}
                >
                  <div className="no-print mb-2 flex items-center justify-between border-b border-slate-200 pb-2 text-[11px] font-medium text-slate-500">
                    <span>Portada de capítulo — {chTitle}</span>
                    {startPageLabel && (
                      <span className="font-mono-num text-xs font-bold text-slate-800">Pág. {startPageLabel}</span>
                    )}
                  </div>
                  <div className="flex h-[240mm] flex-col items-center justify-center pb-[18mm] text-center text-black">
                    <p className="font-bold" style={{fontSize: '14pt', lineHeight: 1.5}}>
                      {meta.chapterHeading}
                    </p>
                    <p className="mt-7 font-bold" style={{fontSize: '14pt', lineHeight: 1.5}}>
                      {meta.chapterSubtitle}
                    </p>
                  </div>
                </section>

                <section className="tap-word-sheet shadow-md border border-slate-300">
                  <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-2 text-[11px] font-medium text-slate-500">
                    <span>
                      {chTitle} · Flujo continuo sin saltos entre secciones
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => onOpenAddSection(chapterNum)}
                        className="no-print inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#527DA3] hover:bg-slate-50"
                      >
                        <Plus className="h-3 w-3" />
                        Subsección
                      </button>
                      {firstItemPage && (
                        <span className="font-mono-num text-xs font-bold text-slate-800">Pág. {firstItemPage}</span>
                      )}
                    </div>
                  </div>

                  <div>
                  {(() => {
                    let prevSecCode: string | null = null;
                    return items.map((item) => {
                    const showParent = item.parentHeading && item.parentHeading !== lastParent;
                    if (item.parentHeading) lastParent = item.parentHeading;
                    const parentCode = showParent ? extractLeadingSectionCode(item.parentHeading!) : '';
                    const parentGap = showParent ? shouldAddSectionGap(prevSecCode, parentCode) : false;
                    if (showParent && parentCode) prevSecCode = parentCode;
                    const itemGapBefore = shouldAddSectionGap(prevSecCode, item.code);
                    if (item.code) prevSecCode = item.code;

                    const fullLabel = `${item.code ? `${item.code} ` : ''}${item.label}`;
                    const secFigs = project.figures.filter((f) => f.sectionId === item.id);
                    const secTabs = project.tables.filter((t) => t.sectionId === item.id);
                    const customObj = item.isCustom
                      ? (project.customSections || []).find((cs) => cs.id === item.id) || null
                      : null;

                    return (
                      <div
                        key={item.id}
                        ref={(el) => registerSectionContainer(item.id, el)}
                        onClick={() => onSelectNode(item.id)}
                        className={`group/sec rounded-sm px-1 py-0.5 transition ${
                          activeNode === item.id ? 'bg-[#527DA3]/[0.015] ring-1 ring-[#527DA3]/15' : ''
                        }`}
                      >
                        {showParent && (
                          <p
                            className="text-left font-bold"
                            style={{
                              fontSize: '12pt',
                              marginTop: parentGap ? '18pt' : '4pt',
                              marginBottom: '4pt',
                              lineHeight: 1.5,
                            }}
                          >
                            {item.parentHeading}
                          </p>
                        )}

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-baseline gap-2">
                            <p
                              className={`text-left font-bold ${item.level === 3 ? 'italic' : ''}`}
                              style={{
                                fontSize: '12pt',
                                marginTop: itemGapBefore ? '18pt' : '4pt',
                                marginBottom: '4pt',
                                lineHeight: 1.5,
                              }}
                            >
                              {fullLabel}
                            </p>
                            {paginated.sectionPageMap[item.id] && (
                              <span className="no-print font-mono-num text-[10px] font-semibold text-slate-400">
                                Pág. {paginated.sectionPageMap[item.id]}
                              </span>
                            )}
                          </div>
                          <div className="no-print flex shrink-0 items-center gap-1 opacity-0 transition group-hover/sec:opacity-100 focus-within:opacity-100">
                            {item.code && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onOpenAddSection(chapterNum, item.code);
                                }}
                                title={`Crear subsección dentro de ${item.code} (ej. ${item.code}.1)`}
                                className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#527DA3] hover:bg-slate-100"
                              >
                                <Plus className="inline h-3 w-3 mr-0.5" />
                                Sub
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenFigureModal(item.id, null);
                              }}
                              title="Insertar imagen / Figura APA aquí"
                              className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <ImageIcon className="inline h-3 w-3 mr-0.5" />
                              Figura
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenChartModal(item.id);
                              }}
                              title="Crear gráfico estadístico APA aquí"
                              className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-[#527DA3] hover:bg-slate-100"
                            >
                              <BarChart3 className="inline h-3 w-3 mr-0.5" />
                              Gráfico
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onOpenTableModal(item.id, null);
                              }}
                              title="Insertar Tabla APA aquí"
                              className="rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-semibold text-slate-700 hover:bg-slate-100"
                            >
                              <TableIcon className="inline h-3 w-3 mr-0.5" />
                              Tabla
                            </button>
                            {customObj && (
                              <>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEditCustomSection(customObj);
                                  }}
                                  title="Editar título de sección"
                                  className="rounded border border-slate-200 bg-white p-0.5 text-slate-600 hover:bg-slate-100"
                                >
                                  <Edit3 className="h-3 w-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteCustomSection(customObj.id);
                                  }}
                                  title="Eliminar sección"
                                  className="rounded border border-slate-200 bg-white p-0.5 text-red-600 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <EditableProseSection
                          sectionId={item.id}
                          value={item.text}
                          isActive={activeNode === item.id}
                          itemGap={item.id === 'cap1_1_2_2' || item.id === 'cap1_1_3_2'}
                          parentSectionCode={item.code}
                          placeholder={`Haz clic aquí para redactar "${fullLabel}"...`}
                          registerNode={registerNode}
                          onFocusSection={onSelectNode}
                          onSaveCursorRange={saveCursorRange}
                          onChange={(val) => onUpdateSectionText(item.id, val)}
                          onContextMenu={(e) => {
                            const hasSel = Boolean(window.getSelection()?.toString());
                            onContextMenuRequest(e, item.id, hasSel);
                          }}
                          onImagePaste={(url) => onClipboardImagePaste(url, item.id)}
                        />

                        {/* Figures attached to this section (APA 7: Figura N + título arriba, Nota. + Fuente abajo) */}
                        {secFigs.map((fig) => {
                          const fNum = figureNumbers.get(fig.id) || 1;
                          const fPage = paginated.figurePageMap[fig.id];
                          return (
                            <div
                              key={fig.id}
                              data-figure-id={fig.id}
                              style={{marginTop: '10pt', marginBottom: '10pt'}}
                              className="group/item relative rounded border border-transparent p-1 transition-all hover:border-slate-200"
                            >
                              <div className="no-print absolute right-2 top-2 hidden gap-1 group-hover/item:flex">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenFigureModal(item.id, fig);
                                  }}
                                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteFigure(fig.id);
                                  }}
                                  className="rounded border border-red-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-red-600 shadow-xs hover:bg-red-50"
                                >
                                  Eliminar
                                </button>
                              </div>
                              <div className="flex items-baseline gap-2">
                                <p className="font-bold text-left" style={{fontSize: '12pt', lineHeight: 1.5}}>
                                  Figura {fNum}
                                </p>
                                {fPage && (
                                  <span className="no-print font-mono-num text-[10px] font-semibold text-slate-400">
                                    Pág. {fPage}
                                  </span>
                                )}
                              </div>
                              <p className="italic text-left" style={{fontSize: '11pt', lineHeight: 1.35, marginBottom: '6pt'}}>
                                {fig.title}
                              </p>
                              {fig.imageDataUrl && (
                                <div className="my-2 flex justify-center">
                                  <img
                                    src={fig.imageDataUrl}
                                    alt={fig.title}
                                    className="max-h-[78mm] max-w-full object-contain border border-slate-200"
                                  />
                                </div>
                              )}
                              <p className="text-justify" style={{fontSize: '10pt', lineHeight: 1.3}}>
                                <span className="italic">Nota. </span>
                                {fig.note} Fuente: {fig.sourceUrl}
                              </p>
                            </div>
                          );
                        })}

                        {/* Tables attached to this section (APA 7: Tabla N + título arriba, horizontal borders only) */}
                        {secTabs.map((tab) => {
                          const tNum = tableNumbers.get(tab.id) || 1;
                          const tPage = paginated.tablePageMap[tab.id];
                          return (
                            <div
                              key={tab.id}
                              data-table-id={tab.id}
                              style={{marginTop: '10pt', marginBottom: '10pt'}}
                              className="group/item relative rounded border border-transparent p-1 transition-all hover:border-slate-200"
                            >
                              <div className="no-print absolute right-2 top-2 hidden gap-1 group-hover/item:flex">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenTableModal(item.id, tab);
                                  }}
                                  className="rounded border border-slate-300 bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-700 shadow-xs hover:bg-slate-50"
                                >
                                  Editar
                                </button>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteTable(tab.id);
                                  }}
                                  className="rounded border border-red-200 bg-white px-2 py-0.5 text-[10px] font-semibold text-red-600 shadow-xs hover:bg-red-50"
                                >
                                  Eliminar
                                </button>
                              </div>
                              <div className="flex items-baseline gap-2">
                                <p className="font-bold text-left" style={{fontSize: '12pt', lineHeight: 1.5}}>
                                  Tabla {tNum}
                                </p>
                                {tPage && (
                                  <span className="no-print font-mono-num text-[10px] font-semibold text-slate-400">
                                    Pág. {tPage}
                                  </span>
                                )}
                              </div>
                              <p className="italic text-left" style={{fontSize: '11pt', lineHeight: 1.35, marginBottom: '6pt'}}>
                                {tab.title}
                              </p>
                              <table className="tap-apa-table">
                                <thead>
                                  <tr>
                                    {tab.headers.map((h, hi) => (
                                      <th key={hi}>{h}</th>
                                    ))}
                                  </tr>
                                </thead>
                                <tbody>
                                  {tab.rows.map((row, ri) => {
                                    const isBoldRow = Boolean(tab.boldRows?.includes(ri));
                                    return (
                                      <tr key={ri} className="group/row relative">
                                        {row.map((cell, ci) => (
                                          <td key={ci} className={isBoldRow ? 'font-bold' : undefined}>
                                            <div className="flex items-start justify-between gap-1">
                                              <span>{cell}</span>
                                              {onUpdateTable && ci === row.length - 1 && (
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    const current = tab.boldRows || [];
                                                    const nextBold = current.includes(ri)
                                                      ? current.filter((idx) => idx !== ri)
                                                      : [...current, ri].sort((a, b) => a - b);
                                                    onUpdateTable({
                                                      ...tab,
                                                      boldRows: nextBold.length > 0 ? nextBold : undefined,
                                                    });
                                                  }}
                                                  title={
                                                    isBoldRow ? 'Quitar negrita de esta fila' : 'Poner fila en negrita'
                                                  }
                                                  className={`no-print shrink-0 rounded border px-1 py-0.5 text-[9px] transition-opacity ${
                                                    isBoldRow
                                                      ? 'border-[#527DA3] bg-[#527DA3] text-white opacity-90'
                                                      : 'border-slate-300 bg-white text-slate-500 opacity-0 hover:text-slate-800 group-hover/row:opacity-100'
                                                  }`}
                                                >
                                                  <Bold className="h-2.5 w-2.5" />
                                                </button>
                                              )}
                                            </div>
                                          </td>
                                        ))}
                                      </tr>
                                    );
                                  })}
                                </tbody>
                              </table>
                              <p className="text-justify" style={{fontSize: '10pt', lineHeight: 1.3, marginTop: '4pt'}}>
                                <span className="italic">Nota. </span>
                                {tab.note}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                    );
                  });
                  })()}
                  </div>
                </section>
              </React.Fragment>
            );
          })}

          {/* 5. REFERENCIAS (Sangría francesa 1,27 cm) */}
          <section
            ref={(el) => registerSectionContainer('referencias', el)}
            onClick={() => onSelectNode('referencias')}
            className="tap-word-sheet shadow-md border border-slate-300"
          >
            <div className="mb-3 flex items-center justify-between border-b border-slate-200 pb-2 text-[11px] font-medium text-slate-500">
              <span>Referencias APA 7 — Sangría francesa 1,27 cm</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenAddReference();
                }}
                className="no-print inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#527DA3] hover:bg-slate-50"
              >
                <Plus className="h-3 w-3" />
                Agregar referencia
              </button>
            </div>

            <p className="text-center font-bold" style={{fontSize: '12pt', marginBottom: '12pt', lineHeight: 1.5}}>
              Referencias
            </p>

            {sortedRefs.length === 0 ? (
              <p className="text-xs italic text-slate-500">
                Aún no hay referencias. Haz clic derecho en cualquier párrafo para agregar una cita y registrarla
                automáticamente aquí.
              </p>
            ) : (
              <div className="space-y-0">
                {sortedRefs.map((refObj) => {
                  const runs = formatReferenceRuns(refObj);
                  return (
                    <p key={refObj.id} className="tap-reference-item">
                      {runs.map((r, i) => (
                        <span key={i} className={r.italic ? 'italic' : ''}>
                          {r.text}
                        </span>
                      ))}
                    </p>
                  );
                })}
              </div>
            )}
          </section>

          {/* 6. APÉNDICES */}
          <section
            ref={(el) => registerSectionContainer('apendices', el)}
            onClick={() => onSelectNode('apendices')}
            className="tap-word-sheet shadow-md border border-slate-300 space-y-6"
          >
            <div className="flex items-center justify-between border-b border-slate-200 pb-2 text-[11px] font-medium text-slate-500">
              <span>Apéndices — Cada apéndice va en hoja independiente al exportar</span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddAppendix();
                }}
                className="no-print inline-flex items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#527DA3] hover:bg-slate-50"
              >
                <Plus className="h-3 w-3" />
                Agregar Apéndice
              </button>
            </div>

            {project.appendices.map((app) => {
              const appImages = getAppendixImages(app);
              return (
                <div key={app.id} className="space-y-2 border-b border-dashed border-slate-200 pb-4 last:border-0">
                  <div className="flex items-center justify-between">
                    <div className="flex-1 text-center">
                      <p className="font-bold" style={{fontSize: '12pt', lineHeight: 1.5}}>
                        Apéndice {app.letter}
                      </p>
                      <p
                        contentEditable
                        suppressContentEditableWarning
                        onBlur={(e) =>
                          onUpdateAppendix({...app, title: (e.currentTarget.textContent || '').trim() || app.title})
                        }
                        className="font-bold outline-none hover:bg-slate-50"
                        style={{fontSize: '12pt', lineHeight: 1.5}}
                      >
                        {app.title}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteAppendix(app.id);
                      }}
                      className="no-print rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      title="Eliminar apéndice"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <p
                    contentEditable
                    suppressContentEditableWarning
                    onBlur={(e) => onUpdateAppendix({...app, content: (e.currentTarget.textContent || '').trim()})}
                    className="tap-body-paragraph outline-none hover:bg-slate-50"
                  >
                    {app.content}
                  </p>

                  {appImages.map((img, imgIdx) => (
                    <div key={img.id} className="group relative my-3 flex flex-col items-center">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          const nextList = appImages.filter((item) => item.id !== img.id);
                          onUpdateAppendix({...app, images: nextList, imageDataUrl: nextList[0]?.dataUrl});
                        }}
                        className="no-print absolute right-1 top-1 rounded bg-white/90 p-1 text-slate-400 opacity-0 shadow-sm transition-opacity hover:bg-red-50 hover:text-red-600 group-hover:opacity-100"
                        title="Eliminar lámina"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                      <img
                        src={img.dataUrl}
                        alt={img.caption || `${app.title} - Lámina ${imgIdx + 1}`}
                        className="max-h-[110mm] max-w-full border border-slate-200 object-contain"
                      />
                      <input
                        type="text"
                        value={img.caption || ''}
                        placeholder={`Pie de lámina ${imgIdx + 1} (opcional)`}
                        onChange={(e) => {
                          const val = e.target.value;
                          const nextList = appImages.map((item) =>
                            item.id === img.id ? {...item, caption: val || undefined} : item
                          );
                          onUpdateAppendix({...app, images: nextList, imageDataUrl: nextList[0]?.dataUrl});
                        }}
                        className="mt-1 w-full bg-transparent text-center italic text-slate-800 outline-none placeholder:text-slate-300 hover:bg-slate-50 focus:bg-slate-50"
                        style={{fontSize: '10pt', lineHeight: 1.4}}
                      />
                    </div>
                  ))}

                  <div className="no-print flex justify-center pt-1">
                    <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-300 bg-white px-2.5 py-1 font-sans text-[11px] font-medium text-slate-600 hover:bg-slate-50">
                      <Upload className="h-3 w-3" />
                      + Adjuntar lámina(s)
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={(e) => {
                          const files = Array.from(e.target.files || []);
                          e.target.value = '';
                          if (files.length === 0) return;
                          Promise.all(
                            files.map(
                              (file, idx) =>
                                new Promise<TapAppendixImage | null>((resolve) => {
                                  const reader = new FileReader();
                                  reader.onload = () => {
                                    if (typeof reader.result === 'string') {
                                      const baseName = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
                                      resolve({
                                        id: `app_img_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
                                        dataUrl: reader.result,
                                        caption: baseName || undefined,
                                      });
                                    } else {
                                      resolve(null);
                                    }
                                  };
                                  reader.onerror = () => resolve(null);
                                  reader.readAsDataURL(file);
                                })
                            )
                          ).then((loaded) => {
                            const valid = loaded.filter((x): x is TapAppendixImage => x !== null);
                            if (valid.length === 0) return;
                            const nextList = [...getAppendixImages(app), ...valid];
                            onUpdateAppendix({...app, images: nextList, imageDataUrl: nextList[0]?.dataUrl});
                          });
                        }}
                        className="hidden"
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </section>
          </div>
        </div>
      </div>
    );
  }
);

WordDocumentEditor.displayName = 'WordDocumentEditor';
