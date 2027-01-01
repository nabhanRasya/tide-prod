export type InlineNode =
  | {type: 'text'; value: string}
  | {type: 'strong'; children: InlineNode[]}
  | {type: 'em'; children: InlineNode[]}
  | {type: 'strike'; children: InlineNode[]}
  | {type: 'code'; value: string}
  | {type: 'link'; href: string; children: InlineNode[]};

export type BlockNode =
  | {type: 'heading'; level: 1 | 2 | 3 | 4; children: InlineNode[]}
  | {type: 'paragraph'; children: InlineNode[]}
  | {type: 'ul'; items: InlineNode[][]}
  | {type: 'ol'; items: InlineNode[][]}
  | {type: 'blockquote'; children: InlineNode[]}
  | {type: 'codeblock'; lang?: string; value: string}
  | {type: 'table'; headers: InlineNode[][]; rows: InlineNode[][][]}
  | {type: 'hr'};

export function sanitizeMarkdownUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const u = new URL(trimmed);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
    return u.toString();
  } catch {
    return null;
  }
}

export function parseInlineMarkdown(input: string, depth = 0): InlineNode[] {
  if (!input) return [];
  if (depth > 4) return [{type: 'text', value: input}];

  const nodes: InlineNode[] = [];
  let i = 0;

  const pushText = (chunk: string) => {
    if (!chunk) return;
    const prev = nodes[nodes.length - 1];
    if (prev && prev.type === 'text') prev.value += chunk;
    else nodes.push({type: 'text', value: chunk});
  };

  while (i < input.length) {
    // Inline code: `code`
    if (input[i] === '`') {
      const end = input.indexOf('`', i + 1);
      if (end > i + 1) {
        nodes.push({type: 'code', value: input.slice(i + 1, end)});
        i = end + 1;
        continue;
      }
    }

    // Markdown link: [label](url)
    if (input[i] === '[') {
      const closeBracket = input.indexOf(']', i + 1);
      if (closeBracket > i + 1 && input[closeBracket + 1] === '(') {
        const closeParen = input.indexOf(')', closeBracket + 2);
        if (closeParen > closeBracket + 2) {
          const label = input.slice(i + 1, closeBracket);
          const rawUrl = input.slice(closeBracket + 2, closeParen);
          const href = sanitizeMarkdownUrl(rawUrl);
          if (href) {
            nodes.push({
              type: 'link',
              href,
              children: parseInlineMarkdown(label, depth + 1),
            });
            i = closeParen + 1;
            continue;
          }
        }
      }
    }

    // Bold + italic: ***text*** or ___text___
    if (input.startsWith('***', i) || input.startsWith('___', i)) {
      const delim = input.slice(i, i + 3);
      const end = input.indexOf(delim, i + 3);
      if (end > i + 3) {
        const inner = input.slice(i + 3, end);
        nodes.push({
          type: 'strong',
          children: [{type: 'em', children: parseInlineMarkdown(inner, depth + 1)}],
        });
        i = end + 3;
        continue;
      }
    }

    // Bold: **text** or __text__
    if (input.startsWith('**', i) || input.startsWith('__', i)) {
      const delim = input.slice(i, i + 2);
      const end = input.indexOf(delim, i + 2);
      if (end > i + 2) {
        const inner = input.slice(i + 2, end);
        nodes.push({
          type: 'strong',
          children: parseInlineMarkdown(inner, depth + 1),
        });
        i = end + 2;
        continue;
      }
    }

    // Strikethrough: ~~text~~
    if (input.startsWith('~~', i)) {
      const end = input.indexOf('~~', i + 2);
      if (end > i + 2) {
        const inner = input.slice(i + 2, end);
        nodes.push({
          type: 'strike',
          children: parseInlineMarkdown(inner, depth + 1),
        });
        i = end + 2;
        continue;
      }
    }

    // Italic: *text* (avoid matching stray list bullets or multiplication like "2 * 3")
    if (input[i] === '*' && input[i + 1] !== ' ' && input[i + 1] !== undefined) {
      const end = input.indexOf('*', i + 1);
      if (end > i + 1 && input[end - 1] !== ' ') {
        const inner = input.slice(i + 1, end);
        nodes.push({
          type: 'em',
          children: parseInlineMarkdown(inner, depth + 1),
        });
        i = end + 1;
        continue;
      }
    }

    // Italic: _text_ (only on word boundaries so snake_case stays intact)
    if (
      input[i] === '_' &&
      input[i + 1] !== ' ' &&
      input[i + 1] !== undefined &&
      (i === 0 || !/[a-zA-Z0-9]/.test(input[i - 1]))
    ) {
      const end = input.indexOf('_', i + 1);
      if (
        end > i + 1 &&
        input[end - 1] !== ' ' &&
        (end + 1 >= input.length || !/[a-zA-Z0-9]/.test(input[end + 1]))
      ) {
        const inner = input.slice(i + 1, end);
        nodes.push({
          type: 'em',
          children: parseInlineMarkdown(inner, depth + 1),
        });
        i = end + 1;
        continue;
      }
    }

    pushText(input[i]);
    i += 1;
  }

  return nodes;
}

function splitTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|') && !trimmed.includes('-')) return false;
  return /^\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?$/.test(trimmed);
}

const HEADING_RE = /^(#{1,4})\s+(.+?)\s*#*$/;
const HR_RE = /^(-{3,}|\*{3,}|_{3,})$/;
const UL_RE = /^\s*[-*•]\s+(.+)$/;
const OL_RE = /^\s*\d+[.)]\s+(.+)$/;
const BQ_RE = /^>\s?(.*)$/;
const FENCE_RE = /^```([\w+-]*)\s*$/;

export function parseMarkdownBlocks(raw: string): BlockNode[] {
  const normalized = String(raw || '').replace(/\r\n?/g, '\n');
  if (!normalized.trim()) return [];

  const lines = normalized.split('\n');
  const blocks: BlockNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i += 1;
      continue;
    }

    // Fenced code block
    const fence = trimmed.match(FENCE_RE);
    if (fence) {
      const lang = fence[1] || undefined;
      const buf: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buf.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) i += 1;
      blocks.push({type: 'codeblock', lang, value: buf.join('\n')});
      continue;
    }

    // Horizontal rule
    if (HR_RE.test(trimmed)) {
      blocks.push({type: 'hr'});
      i += 1;
      continue;
    }

    // Heading
    const heading = trimmed.match(HEADING_RE);
    if (heading) {
      const level = Math.min(4, Math.max(1, heading[1].length)) as 1 | 2 | 3 | 4;
      blocks.push({type: 'heading', level, children: parseInlineMarkdown(heading[2])});
      i += 1;
      continue;
    }

    // Table
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
      const headers = splitTableRow(line).map((c) => parseInlineMarkdown(c));
      i += 2;
      const rows: InlineNode[][][] = [];
      while (i < lines.length && lines[i].trim().includes('|') && lines[i].trim() !== '') {
        rows.push(splitTableRow(lines[i]).map((c) => parseInlineMarkdown(c)));
        i += 1;
      }
      blocks.push({type: 'table', headers, rows});
      continue;
    }

    // Blockquote
    if (BQ_RE.test(trimmed)) {
      const quoteLines: string[] = [];
      while (i < lines.length) {
        const m = lines[i].trim().match(BQ_RE);
        if (!m) break;
        quoteLines.push(m[1]);
        i += 1;
      }
      blocks.push({
        type: 'blockquote',
        children: parseInlineMarkdown(quoteLines.join('\n')),
      });
      continue;
    }

    // Unordered list
    if (UL_RE.test(line)) {
      const items: InlineNode[][] = [];
      while (i < lines.length) {
        const m = lines[i].match(UL_RE);
        if (!m) break;
        items.push(parseInlineMarkdown(m[1].trim()));
        i += 1;
      }
      blocks.push({type: 'ul', items});
      continue;
    }

    // Ordered list
    if (OL_RE.test(line)) {
      const items: InlineNode[][] = [];
      while (i < lines.length) {
        const m = lines[i].match(OL_RE);
        if (!m) break;
        items.push(parseInlineMarkdown(m[1].trim()));
        i += 1;
      }
      blocks.push({type: 'ol', items});
      continue;
    }

    // Paragraph (preserve soft single line breaks)
    const paraLines: string[] = [];
    while (i < lines.length) {
      const cur = lines[i];
      const curTrim = cur.trim();
      if (
        !curTrim ||
        FENCE_RE.test(curTrim) ||
        HR_RE.test(curTrim) ||
        HEADING_RE.test(curTrim) ||
        BQ_RE.test(curTrim) ||
        UL_RE.test(cur) ||
        OL_RE.test(cur) ||
        (curTrim.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        break;
      }
      paraLines.push(curTrim);
      i += 1;
    }
    blocks.push({
      type: 'paragraph',
      children: parseInlineMarkdown(paraLines.join('\n')),
    });
  }

  return blocks;
}
