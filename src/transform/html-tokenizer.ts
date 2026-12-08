export interface HtmlAttribute {
  name: string;
  value: string | null;
  quote: '"' | "'" | '';
}

export type HtmlToken =
  | { type: 'doctype'; raw: string }
  | { type: 'comment'; raw: string }
  | { type: 'raw-block'; tagName: string; raw: string }
  | {
      type: 'open-tag';
      tagName: string;
      attributes: HtmlAttribute[];
      selfClosing: boolean;
      raw: string;
    }
  | { type: 'close-tag'; tagName: string; raw: string }
  | { type: 'text'; raw: string };

export const VOID_HTML_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const RAW_TEXT_ELEMENTS = new Set(['script', 'style', 'pre', 'textarea', 'code']);

/**
 * Context-aware HTML tokenizer that respects quoted `>` inside attributes and treats
 * `<script>`, `<style>`, `<pre>`, `<textarea>`, `<code>`, and comments as atomic raw blocks.
 * Guarantees inline JS (`a < b && c > d`, template literals) and CSS (`ul > li`) are never corrupted.
 */
export function tokenizeHtml(html: string): HtmlToken[] {
  const tokens: HtmlToken[] = [];
  const len = html.length;
  let i = 0;

  while (i < len) {
    const lt = html.indexOf('<', i);
    if (lt === -1) {
      tokens.push({ type: 'text', raw: html.slice(i) });
      break;
    }

    if (lt > i) {
      tokens.push({ type: 'text', raw: html.slice(i, lt) });
      i = lt;
    }

    // 1. HTML Comment <!-- ... -->
    if (html.startsWith('<!--', i)) {
      const endComment = html.indexOf('-->', i + 4);
      if (endComment === -1) {
        tokens.push({ type: 'comment', raw: html.slice(i) });
        break;
      }
      tokens.push({ type: 'comment', raw: html.slice(i, endComment + 3) });
      i = endComment + 3;
      continue;
    }

    // 2. DOCTYPE or CDATA / Declaration <! ... >
    if (html.startsWith('<!', i) || html.startsWith('<?', i)) {
      const endDecl = findTagEndRespectingQuotes(html, i + 2);
      if (endDecl === -1) {
        tokens.push({ type: 'doctype', raw: html.slice(i) });
        break;
      }
      tokens.push({ type: 'doctype', raw: html.slice(i, endDecl + 1) });
      i = endDecl + 1;
      continue;
    }

    // 3. Closing tag </tagName>
    if (html.startsWith('</', i)) {
      const nameMatch = /^<\/([a-zA-Z][a-zA-Z0-9:-]*)\s*>/.exec(html.slice(i));
      if (nameMatch) {
        tokens.push({
          type: 'close-tag',
          tagName: nameMatch[1].toLowerCase(),
          raw: nameMatch[0],
        });
        i += nameMatch[0].length;
        continue;
      }
    }

    // 4. Opening tag <tagName ...>
    const tagStartMatch = /^<([a-zA-Z][a-zA-Z0-9:-]*)(?=[\s/>]|$)/.exec(html.slice(i));
    if (!tagStartMatch) {
      // Bare `<` in text (e.g. "5 < 10")
      tokens.push({ type: 'text', raw: '<' });
      i += 1;
      continue;
    }

    const rawTagName = tagStartMatch[1];
    const tagName = rawTagName.toLowerCase();
    const tagEnd = findTagEndRespectingQuotes(html, i + 1 + rawTagName.length);
    if (tagEnd === -1) {
      tokens.push({ type: 'text', raw: html.slice(i) });
      break;
    }

    const openTagRaw = html.slice(i, tagEnd + 1);
    const innerAttrSlice = html.slice(i + 1 + rawTagName.length, tagEnd);
    const trimmedInner = innerAttrSlice.trimEnd();
    const explicitSelfClose = trimmedInner.endsWith('/');

    // Atomic raw-text elements (<script>, <style>, <pre>, <textarea>, <code>)
    if (RAW_TEXT_ELEMENTS.has(tagName) && !explicitSelfClose) {
      const closeIndex = findMatchingRawCloseTag(html, tagEnd + 1, tagName);
      if (closeIndex === -1) {
        tokens.push({ type: 'raw-block', tagName, raw: html.slice(i) });
        break;
      }
      tokens.push({
        type: 'raw-block',
        tagName,
        raw: html.slice(i, closeIndex.end),
      });
      i = closeIndex.end;
      continue;
    }

    const attrSource = explicitSelfClose
      ? trimmedInner.slice(0, trimmedInner.length - 1)
      : innerAttrSlice;
    const attributes = parseAttributes(attrSource);
    const selfClosing = explicitSelfClose || VOID_HTML_ELEMENTS.has(tagName);

    tokens.push({
      type: 'open-tag',
      tagName,
      attributes,
      selfClosing,
      raw: openTagRaw,
    });
    i = tagEnd + 1;
  }

  return tokens;
}

function findTagEndRespectingQuotes(html: string, startIndex: number): number {
  let quote: '"' | "'" | null = null;
  for (let i = startIndex; i < html.length; i++) {
    const ch = html[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
  }
  return -1;
}

function findMatchingRawCloseTag(
  html: string,
  searchFrom: number,
  tagName: string
): { start: number; end: number } | -1 {
  // For <script> and <style>, HTML5 rawtext ends at the first `</tagName` followed by whitespace, `/` or `>`
  // For <pre>/<code>/<textarea>, handle potential same-tag nesting cleanly
  const allowNesting = tagName !== 'script' && tagName !== 'style';
  let depth = 1;
  let pos = searchFrom;
  const lowerHtml = html.toLowerCase();
  const openNeedle = `<${tagName}`;
  const closeNeedle = `</${tagName}`;

  while (pos < html.length) {
    const nextClose = lowerHtml.indexOf(closeNeedle, pos);
    if (nextClose === -1) return -1;

    if (allowNesting) {
      const nextOpen = lowerHtml.indexOf(openNeedle, pos);
      if (nextOpen !== -1 && nextOpen < nextClose) {
        const afterOpen = lowerHtml[nextOpen + openNeedle.length];
        if (afterOpen === ' ' || afterOpen === '\t' || afterOpen === '\n' || afterOpen === '\r' || afterOpen === '>' || afterOpen === '/') {
          const openEnd = findTagEndRespectingQuotes(html, nextOpen + openNeedle.length);
          if (openEnd !== -1) {
            depth++;
            pos = openEnd + 1;
            continue;
          }
        }
      }
    }

    const afterCloseIdx = nextClose + closeNeedle.length;
    const afterCh = lowerHtml[afterCloseIdx];
    if (
      afterCh === '>' ||
      afterCh === '/' ||
      afterCh === ' ' ||
      afterCh === '\t' ||
      afterCh === '\n' ||
      afterCh === '\r'
    ) {
      const closeGt = html.indexOf('>', afterCloseIdx);
      if (closeGt === -1) return -1;
      depth--;
      if (depth === 0) {
        return { start: nextClose, end: closeGt + 1 };
      }
      pos = closeGt + 1;
    } else {
      pos = afterCloseIdx;
    }
  }
  return -1;
}

export function parseAttributes(attrText: string): HtmlAttribute[] {
  const attrs: HtmlAttribute[] = [];
  const len = attrText.length;
  let i = 0;

  while (i < len) {
    while (i < len && /\s/.test(attrText[i])) i++;
    if (i >= len) break;

    const nameStart = i;
    while (i < len && !/[\s=/>"']/.test(attrText[i])) i++;
    if (i === nameStart) {
      i++;
      continue;
    }
    const name = attrText.slice(nameStart, i);

    while (i < len && /\s/.test(attrText[i])) i++;
    if (i < len && attrText[i] === '=') {
      i++;
      while (i < len && /\s/.test(attrText[i])) i++;
      if (i < len && (attrText[i] === '"' || attrText[i] === "'")) {
        const quote = attrText[i] as '"' | "'";
        i++;
        const valStart = i;
        while (i < len && attrText[i] !== quote) i++;
        const value = attrText.slice(valStart, i);
        if (i < len && attrText[i] === quote) i++;
        attrs.push({ name, value, quote });
      } else {
        const valStart = i;
        while (i < len && !/\s/.test(attrText[i])) i++;
        const value = attrText.slice(valStart, i);
        attrs.push({ name, value, quote: '' });
      }
    } else {
      attrs.push({ name, value: null, quote: '' });
    }
  }

  return attrs;
}

export function serializeOpenTag(
  tagName: string,
  attributes: HtmlAttribute[],
  selfClosing: boolean,
  explicitSlash = false
): string {
  const parts: string[] = [`<${tagName}`];
  for (const attr of attributes) {
    if (attr.value === null) {
      parts.push(` ${attr.name}`);
    } else {
      const q = attr.quote || '"';
      parts.push(` ${attr.name}=${q}${attr.value}${q}`);
    }
  }
  if (selfClosing && explicitSlash) {
    parts.push(' />');
  } else {
    parts.push('>');
  }
  return parts.join('');
}
