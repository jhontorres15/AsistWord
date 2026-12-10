export interface InlineStyleRun {
  text: string;
  bold?: boolean;
  italic?: boolean;
}

function findClosingDouble(text: string, fromIdx: number): number {
  let i = fromIdx;
  while (i < text.length) {
    if (text[i] === '\n') return -1;
    if (text.startsWith('**', i)) {
      const inner = text.slice(fromIdx, i);
      if (i > fromIdx && inner.trim().length > 0) return i;
    }
    i++;
  }
  return -1;
}

function findClosingSingle(text: string, fromIdx: number): number {
  let i = fromIdx;
  while (i < text.length) {
    if (text[i] === '\n') return -1;
    if (text.startsWith('**', i)) {
      const innerEnd = findClosingDouble(text, i + 2);
      if (innerEnd !== -1) {
        i = innerEnd + 2;
        continue;
      }
      i += 2;
      continue;
    }
    if (text[i] === '*' && text[i + 1] !== '*') {
      const prevChar = text[i - 1] || '';
      const inner = text.slice(fromIdx, i);
      if (i > fromIdx && inner.trim().length > 0 && !/\s/.test(prevChar)) {
        return i;
      }
    }
    i++;
  }
  return -1;
}

function parseSegment(text: string, bold: boolean, italic: boolean, out: InlineStyleRun[]) {
  let i = 0;
  let buf = '';

  const flush = () => {
    if (!buf) return;
    const prev = out[out.length - 1];
    if (prev && Boolean(prev.bold) === bold && Boolean(prev.italic) === italic) {
      prev.text += buf;
    } else {
      const run: InlineStyleRun = {text: buf};
      if (bold) run.bold = true;
      if (italic) run.italic = true;
      out.push(run);
    }
    buf = '';
  };

  while (i < text.length) {
    if (!bold && !italic && text.startsWith('***', i)) {
      const closeIdx = text.indexOf('***', i + 3);
      if (closeIdx > i + 3) {
        const inner = text.slice(i + 3, closeIdx);
        if (!inner.includes('\n') && inner.trim().length > 0) {
          flush();
          parseSegment(inner, true, true, out);
          i = closeIdx + 3;
          continue;
        }
      }
    }

    if (!bold && text.startsWith('**', i)) {
      const closeIdx = findClosingDouble(text, i + 2);
      if (closeIdx > i + 2) {
        flush();
        parseSegment(text.slice(i + 2, closeIdx), true, italic, out);
        i = closeIdx + 2;
        continue;
      }
    }

    if (!italic && text[i] === '*' && text[i + 1] !== '*') {
      const nextChar = text[i + 1] || '';
      if (!/\s/.test(nextChar)) {
        const closeIdx = findClosingSingle(text, i + 1);
        if (closeIdx > i + 1) {
          flush();
          parseSegment(text.slice(i + 1, closeIdx), bold, true, out);
          i = closeIdx + 1;
          continue;
        }
      }
    }

    buf += text[i];
    i++;
  }

  flush();
}

/**
 * Parses ***bold+italic***, **bold**, and *italic* inline markers (including nested combinations)
 * cleanly for A4Preview, WordDocumentEditor, pdfExporter, and docxExporter.
 */
export function parseInlineStyleRuns(input: string): InlineStyleRun[] {
  if (!input) return [{text: ''}];
  const runs: InlineStyleRun[] = [];
  parseSegment(input, false, false, runs);
  return runs.length > 0 ? runs : [{text: input}];
}
