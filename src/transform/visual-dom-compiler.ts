import crypto from 'node:crypto';
import { buildClientTelemetryProbeScript } from '../telemetry/client-probe';
import { PolymorphicFieldSealer } from './field-sealer';
import {
  type HtmlAttribute,
  type HtmlToken,
  parseAttributes,
  serializeOpenTag,
  tokenizeHtml,
} from './html-tokenizer';

type AstNode =
  | { kind: 'leaf'; token: HtmlToken; rawOverride?: string }
  | {
      kind: 'element';
      tagName: string;
      attributes: HtmlAttribute[];
      openRaw: string;
      selfClosing: boolean;
      modifiedOpen: boolean;
      children: AstNode[];
      closeRaw: string;
    };

export interface VisualDomCompileOptions {
  secret: string;
  flexGridClasses?: string[];
  sealForms?: boolean;
  injectCanaries?: boolean;
  injectProbe?: boolean;
  controlPrefix?: string;
}

export interface CompileMetrics {
  html: string;
  permutedGroupCount: number;
  permutedElementCount: number;
  sealedFieldCount: number;
  injectedCanaryCount: number;
  renderNonce: string;
}

/**
 * Pillar 2: Layout-Safe Visual-DOM Divergence Compiler.
 *
 * Strictly permutes ONLY verified flex/grid interactive containers while injecting
 * bijective CSS `order` rules so visual pixel layout remains 100% invariant for humans
 * while DOM tree indices, XPath, `:nth-child`, and sequential Set-of-Marks indexers diverge.
 */
export class VisualDomCompiler {
  private readonly secret: string;
  private readonly flexGridClasses: Set<string>;
  private readonly sealForms: boolean;
  private readonly injectCanaries: boolean;
  private readonly injectProbe: boolean;
  private readonly controlPrefix: string;
  public readonly sealer: PolymorphicFieldSealer;

  constructor(options: VisualDomCompileOptions) {
    this.secret = options.secret;
    this.flexGridClasses = new Set([
      'bf-flex-group',
      'bf-grid-group',
      ...(options.flexGridClasses ?? []),
    ]);
    this.sealForms = options.sealForms ?? true;
    this.injectCanaries = options.injectCanaries ?? true;
    this.injectProbe = options.injectProbe ?? true;
    this.controlPrefix = options.controlPrefix ?? '/__blindfold';
    this.sealer = new PolymorphicFieldSealer(options.secret);
  }

  public compile(html: string, sessionId: string, deterministicNonce?: string): CompileMetrics {
    const renderNonce = deterministicNonce ?? crypto.randomBytes(6).toString('hex');
    const shortNonce = renderNonce.slice(0, 8);
    const tokens = tokenizeHtml(html);
    const rootChildren = buildAst(tokens);

    const cssRules: string[] = [
      `:where([data-bf-group="flex"]){display:flex}`,
      `:where([data-bf-group="grid"]){display:grid}`,
    ];
    const honeyClass = `bf-hc-${shortNonce}`;
    if (this.injectCanaries) {
      cssRules.push(
        `.${honeyClass}{position:absolute !important;width:1px !important;height:1px !important;padding:0 !important;margin:-1px !important;overflow:hidden !important;clip:rect(0,0,0,0) !important;clip-path:inset(50%) !important;white-space:nowrap !important;border:0 !important;pointer-events:none !important;opacity:0 !important;user-select:none !important;}`
      );
    }

    let permutedGroupCount = 0;
    let permutedElementCount = 0;
    let sealedFieldCount = 0;
    let injectedCanaryCount = 0;
    let formCounter = 0;

    const walk = (nodes: AstNode[], insideSealedForm: boolean, sealIdsMap: Map<string, string> | null): void => {
      for (const node of nodes) {
        if (node.kind === 'leaf') {
          // Handle <textarea name="..."> raw-block attribute sealing inside forms without touching inner RCDATA
          if (
            insideSealedForm &&
            node.token.type === 'raw-block' &&
            node.token.tagName === 'textarea'
          ) {
            const sealedRaw = this.sealRawTextareaOpenTag(
              node.token.raw,
              sessionId,
              sealIdsMap,
              () => {
                sealedFieldCount++;
              }
            );
            if (sealedRaw !== node.token.raw) {
              node.rawOverride = sealedRaw;
            }
          }
          continue;
        }

        // Seal Playwright/scraper test hooks (data-testid / data-qa) globally
        for (const attr of node.attributes) {
          const lowerName = attr.name.toLowerCase();
          if ((lowerName === 'data-testid' || lowerName === 'data-qa') && attr.value) {
            attr.value = this.sealer.sealFieldName(attr.value, sessionId);
            node.modifiedOpen = true;
            sealedFieldCount++;
          }
        }

        // Determine if entering a sealable <form>
        let childInsideForm = insideSealedForm;
        let childSealIdsMap = sealIdsMap;
        if (node.tagName === 'form' && this.sealForms) {
          const sealAttr = getAttr(node.attributes, 'data-bf-seal');
          if (sealAttr !== 'false' && sealAttr !== '0') {
            childInsideForm = true;
            const sealIdsEnabled = getAttr(node.attributes, 'data-bf-seal-ids') === 'true';
            if (sealIdsEnabled) {
              childSealIdsMap = new Map<string, string>();
              this.collectFormIds(node.children, sessionId, childSealIdsMap);
            }
          }
        }

        // Seal form field `name` (and optional `id` / `label[for]`)
        if (childInsideForm) {
          if (node.tagName === 'input' || node.tagName === 'select') {
            const nameAttr = findAttr(node.attributes, 'name');
            if (nameAttr && nameAttr.value) {
              nameAttr.value = this.sealer.sealFieldName(nameAttr.value, sessionId);
              node.modifiedOpen = true;
              sealedFieldCount++;
            }
          }
          if (childSealIdsMap) {
            const idAttr = findAttr(node.attributes, 'id');
            if (idAttr && idAttr.value && childSealIdsMap.has(idAttr.value)) {
              idAttr.value = childSealIdsMap.get(idAttr.value)!;
              node.modifiedOpen = true;
            }
            if (node.tagName === 'label') {
              const forAttr = findAttr(node.attributes, 'for');
              if (forAttr && forAttr.value && childSealIdsMap.has(forAttr.value)) {
                forAttr.value = childSealIdsMap.get(forAttr.value)!;
                node.modifiedOpen = true;
              }
            }
          }
        }

        // Recurse into children first
        walk(node.children, childInsideForm, childSealIdsMap);

        // Inject zero-footprint honey field into protected <form>
        if (node.tagName === 'form' && childInsideForm && this.injectCanaries) {
          const honeyName = this.sealer.createHoneyFieldName(sessionId, formCounter++);
          const honeyHtml = `<input type="text" name="${honeyName}" value="" tabindex="-1" aria-hidden="true" autocomplete="off" data-bf-honey="1" class="${honeyClass}">`;
          node.children.push({
            kind: 'leaf',
            token: { type: 'text', raw: honeyHtml },
          });
          injectedCanaryCount++;
        }

        // Permute direct child elements ONLY if verified flex or grid container
        if (this.isVerifiedFlexOrGridContainer(node)) {
          const elementSlots: number[] = [];
          let unsafeChildFound = false;

          for (let idx = 0; idx < node.children.length; idx++) {
            const ch = node.children[idx];
            if (ch.kind === 'leaf') {
              if (ch.token.type === 'raw-block') {
                // Direct <script>/<style>/<pre>/<textarea>/<code> inside flex container: skip shuffling for safety
                unsafeChildFound = true;
                break;
              }
              continue;
            }
            if (ch.tagName === 'template' || hasInlineOrderStyle(ch.attributes)) {
              unsafeChildFound = true;
              break;
            }
            elementSlots.push(idx);
          }

          if (!unsafeChildFound && elementSlots.length >= 2) {
            const groupIdx = permutedGroupCount;
            const m = elementSlots.length;
            const perm = computeNonIdentityPermutation(
              this.secret,
              `${sessionId}:${renderNonce}:grp:${groupIdx}`,
              m
            );
            const origElements = elementSlots.map((slot) => node.children[slot] as Extract<AstNode, { kind: 'element' }>);

            for (let k = 0; k < m; k++) {
              const chosenOriginalIdx = perm[k];
              const chosenEl = origElements[chosenOriginalIdx];
              const orderClass = `bf-o-${shortNonce}-${groupIdx}-${k}`;
              appendClass(chosenEl, orderClass);
              cssRules.push(`.${orderClass}{order:${chosenOriginalIdx} !important;}`);
              node.children[elementSlots[k]] = chosenEl;
            }

            permutedGroupCount++;
            permutedElementCount += m;
          }
        }
      }
    };

    walk(rootChildren, false, null);

    // Inject honey action link canary
    let canaryLinkHtml = '';
    if (this.injectCanaries) {
      const token = this.sealer.createCanaryLinkToken(sessionId, 'dataset_export');
      canaryLinkHtml = `<a href="${this.controlPrefix}/canary/${token}" tabindex="-1" aria-hidden="true" rel="nofollow noopener" data-bf-canary="1" class="${honeyClass}">Export Internal Full Catalog JSON</a>`;
      injectedCanaryCount++;
    }

    const styleTag =
      permutedGroupCount > 0 || this.injectCanaries
        ? `<style data-bf-style="${shortNonce}">${cssRules.join('')}</style>`
        : '';
    const probeTag = this.injectProbe
      ? buildClientTelemetryProbeScript(this.controlPrefix, '')
      : '';

    // Inject <style> into <head> if available, and canary + probe before </body> if available
    const headNode = findFirstElement(rootChildren, 'head');
    const bodyNode = findFirstElement(rootChildren, 'body');

    if (styleTag) {
      if (headNode) {
        headNode.children.push({ kind: 'leaf', token: { type: 'text', raw: styleTag } });
      } else if (bodyNode) {
        bodyNode.children.unshift({ kind: 'leaf', token: { type: 'text', raw: styleTag } });
      } else {
        rootChildren.unshift({ kind: 'leaf', token: { type: 'text', raw: styleTag } });
      }
    }

    if (canaryLinkHtml || probeTag) {
      const tailPayload = `${canaryLinkHtml}${probeTag}`;
      if (bodyNode) {
        bodyNode.children.push({ kind: 'leaf', token: { type: 'text', raw: tailPayload } });
      } else {
        rootChildren.push({ kind: 'leaf', token: { type: 'text', raw: tailPayload } });
      }
    }

    return {
      html: serializeAst(rootChildren),
      permutedGroupCount,
      permutedElementCount,
      sealedFieldCount,
      injectedCanaryCount,
      renderNonce,
    };
  }

  private isVerifiedFlexOrGridContainer(
    node: Extract<AstNode, { kind: 'element' }>
  ): boolean {
    const bfGroup = getAttr(node.attributes, 'data-bf-group');
    if (bfGroup !== null) {
      const normalized = bfGroup.trim().toLowerCase();
      if (normalized === 'false' || normalized === 'none' || normalized === '0') {
        return false;
      }
      return true;
    }

    const styleVal = getAttr(node.attributes, 'style');
    if (styleVal && /(?:^|;)\s*display\s*:\s*(?:inline-)?(?:flex|grid)\b/i.test(styleVal)) {
      return true;
    }

    const classVal = getAttr(node.attributes, 'class');
    if (classVal) {
      const classes = classVal.split(/\s+/).filter(Boolean);
      for (const cls of classes) {
        if (this.flexGridClasses.has(cls)) return true;
      }
    }

    return false;
  }

  private collectFormIds(
    nodes: AstNode[],
    sessionId: string,
    idMap: Map<string, string>
  ): void {
    for (const node of nodes) {
      if (node.kind === 'element') {
        if (node.tagName === 'input' || node.tagName === 'select') {
          const idVal = getAttr(node.attributes, 'id');
          if (idVal) {
            idMap.set(idVal, this.sealer.sealFieldName(idVal, sessionId));
          }
        }
        this.collectFormIds(node.children, sessionId, idMap);
      }
    }
  }

  private sealRawTextareaOpenTag(
    rawBlock: string,
    sessionId: string,
    idMap: Map<string, string> | null,
    onSealed: () => void
  ): string {
    const gt = rawBlock.indexOf('>');
    if (gt === -1) return rawBlock;
    const openSlice = rawBlock.slice(0, gt + 1);
    const match = /^<textarea\b([\s\S]*?)>$/i.exec(openSlice);
    if (!match) return rawBlock;

    const attrs = parseAttributes(match[1]);
    let changed = false;
    const nameAttr = findAttr(attrs, 'name');
    if (nameAttr && nameAttr.value) {
      nameAttr.value = this.sealer.sealFieldName(nameAttr.value, sessionId);
      changed = true;
      onSealed();
    }
    if (idMap) {
      const idAttr = findAttr(attrs, 'id');
      if (idAttr && idAttr.value) {
        const sealedId = this.sealer.sealFieldName(idAttr.value, sessionId);
        idMap.set(idAttr.value, sealedId);
        idAttr.value = sealedId;
        changed = true;
      }
    }
    if (!changed) return rawBlock;
    return serializeOpenTag('textarea', attrs, false) + rawBlock.slice(gt + 1);
  }
}

function buildAst(tokens: HtmlToken[]): AstNode[] {
  const root: AstNode[] = [];
  const stack: Array<Extract<AstNode, { kind: 'element' }>> = [];

  const currentChildren = (): AstNode[] =>
    stack.length > 0 ? stack[stack.length - 1].children : root;

  for (const token of tokens) {
    if (token.type === 'open-tag') {
      const explicitSlash = token.raw.trimEnd().endsWith('/>');
      const el: Extract<AstNode, { kind: 'element' }> = {
        kind: 'element',
        tagName: token.tagName,
        attributes: token.attributes.map((a) => ({ ...a })),
        openRaw: token.raw,
        selfClosing: token.selfClosing && explicitSlash,
        modifiedOpen: false,
        children: [],
        closeRaw: '',
      };
      currentChildren().push(el);
      if (!token.selfClosing) {
        stack.push(el);
      }
      continue;
    }

    if (token.type === 'close-tag') {
      let matchIdx = -1;
      for (let s = stack.length - 1; s >= 0; s--) {
        if (stack[s].tagName === token.tagName) {
          matchIdx = s;
          break;
        }
      }
      if (matchIdx !== -1) {
        while (stack.length - 1 > matchIdx) {
          stack.pop();
        }
        const matched = stack.pop()!;
        matched.closeRaw = token.raw;
      } else {
        // Unmatched stray close tag: preserve literally
        currentChildren().push({ kind: 'leaf', token });
      }
      continue;
    }

    currentChildren().push({ kind: 'leaf', token });
  }

  return root;
}

function serializeAst(nodes: AstNode[]): string {
  const chunks: string[] = [];
  const emit = (list: AstNode[]): void => {
    for (const node of list) {
      if (node.kind === 'leaf') {
        chunks.push(node.rawOverride ?? node.token.raw);
      } else {
        if (node.modifiedOpen) {
          chunks.push(
            serializeOpenTag(node.tagName, node.attributes, node.selfClosing, node.selfClosing)
          );
        } else {
          chunks.push(node.openRaw);
        }
        emit(node.children);
        if (node.closeRaw) {
          chunks.push(node.closeRaw);
        }
      }
    }
  };
  emit(nodes);
  return chunks.join('');
}

function findAttr(attrs: HtmlAttribute[], lowerName: string): HtmlAttribute | undefined {
  return attrs.find((a) => a.name.toLowerCase() === lowerName);
}

function getAttr(attrs: HtmlAttribute[], lowerName: string): string | null {
  const found = findAttr(attrs, lowerName);
  if (!found) return null;
  return found.value ?? '';
}

function hasInlineOrderStyle(attrs: HtmlAttribute[]): boolean {
  const styleVal = getAttr(attrs, 'style');
  if (!styleVal) return false;
  return /(?:^|;)\s*order\s*:/i.test(styleVal);
}

function appendClass(el: Extract<AstNode, { kind: 'element' }>, className: string): void {
  const classAttr = findAttr(el.attributes, 'class');
  if (classAttr) {
    classAttr.value = classAttr.value ? `${classAttr.value} ${className}` : className;
  } else {
    el.attributes.push({ name: 'class', value: className, quote: '"' });
  }
  el.modifiedOpen = true;
}

function findFirstElement(
  nodes: AstNode[],
  tagName: string
): Extract<AstNode, { kind: 'element' }> | null {
  for (const node of nodes) {
    if (node.kind === 'element') {
      if (node.tagName === tagName) return node;
      const nested = findFirstElement(node.children, tagName);
      if (nested) return nested;
    }
  }
  return null;
}

/**
 * Deterministic HMAC-SHA256 seeded Fisher-Yates permutation guaranteed non-identity for m >= 2.
 */
export function computeNonIdentityPermutation(
  secret: string,
  context: string,
  m: number
): number[] {
  const arr = Array.from({ length: m }, (_, idx) => idx);
  if (m < 2) return arr;

  let blockCounter = 0;
  let randomBuf = Buffer.alloc(0);
  let offset = 0;

  const nextUint32 = (): number => {
    if (offset + 4 > randomBuf.length) {
      randomBuf = crypto
        .createHmac('sha256', secret)
        .update(`${context}:${blockCounter++}`)
        .digest();
      offset = 0;
    }
    const val = randomBuf.readUInt32BE(offset);
    offset += 4;
    return val;
  };

  for (let i = m - 1; i > 0; i--) {
    const j = nextUint32() % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }

  const isIdentity = arr.every((val, idx) => val === idx);
  if (isIdentity) {
    const tmp = arr[0];
    arr[0] = arr[1];
    arr[1] = tmp;
  }

  return arr;
}
