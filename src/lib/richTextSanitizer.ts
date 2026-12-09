const ALLOWED_TAGS = new Set([
  'p',
  'br',
  'div',
  'strong',
  'b',
  'em',
  'i',
  'u',
  's',
  'strike',
  'h1',
  'h2',
  'h3',
  'h4',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'a',
]);

const VOID_TAGS = new Set(['br']);

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#([0-9]+);?/g, (_, dec: string) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&nbsp;/gi, ' ')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}

function escapeHtmlAttr(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function sanitizeLinkHref(rawHref: string): string {
  const decoded = decodeHtmlEntities(rawHref)
    .replace(/[\u0000-\u001F\u007F\s]+/g, ' ')
    .trim();
  if (!decoded) return '';
  try {
    const parsed = new URL(decoded);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 600);
    }
  } catch {
    return '';
  }
  return '';
}

function extractHrefAttribute(rawAttrText: string): string {
  if (!rawAttrText) return '';
  const attrRegex = /([a-zA-Z0-9_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrText)) !== null) {
    const attrName = match[1].toLowerCase();
    if (attrName === 'href') {
      const val = match[2] ?? match[3] ?? match[4] ?? '';
      return sanitizeLinkHref(val);
    }
  }
  return '';
}

export function extractPlainTextFromHtml(safeHtml: string): string {
  if (!safeHtml) return '';
  const withBreaks = safeHtml
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|div|h[1-4]|li|blockquote|pre)\s*>/gi, '\n')
    .replace(/<[^>]+>/g, '');
  return decodeHtmlEntities(withBreaks)
    .replace(/\u00A0/g, ' ')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface SanitizedRichTextResult {
  html: string;
  plainText: string;
}

export function sanitizeRichTextHtml(
  rawHtml: unknown,
  maxCleanLength = 30000
): SanitizedRichTextResult {
  if (typeof rawHtml !== 'string') {
    return { html: '', plainText: '' };
  }

  let working = rawHtml.slice(0, Math.max(maxCleanLength * 2, 60000));

  // Remove HTML comments and dangerous executable/embedded element blocks completely
  working = working.replace(/<!--[\s\S]*?-->/g, '');
  const dangerousBlockTags = ['script', 'style', 'iframe', 'object', 'embed', 'svg', 'math', 'template'];
  for (const tag of dangerousBlockTags) {
    const blockRegex = new RegExp(`<\\s*${tag}\\b[^>]*>[\\s\\S]*?<\\/\\s*${tag}\\s*>`, 'gi');
    working = working.replace(blockRegex, '');
    const selfOrOpenRegex = new RegExp(`<\\s*\\/?\\s*${tag}\\b[^>]*>`, 'gi');
    working = working.replace(selfOrOpenRegex, '');
  }

  // Rebuild HTML allowing strictly allowlisted tags and sanitized href on <a>
  const output: string[] = [];
  const tagRegex = /<\s*(\/?)\s*([a-zA-Z0-9]+)([^>]*)>/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = tagRegex.exec(working)) !== null) {
    if (match.index > lastIndex) {
      output.push(working.slice(lastIndex, match.index));
    }
    lastIndex = tagRegex.lastIndex;

    const isClosing = match[1] === '/';
    const tagName = match[2].toLowerCase();
    const attrText = match[3] || '';

    if (!ALLOWED_TAGS.has(tagName)) {
      // Strip disallowed tags while keeping safe inline phrasing text
      continue;
    }

    if (VOID_TAGS.has(tagName)) {
      if (!isClosing) {
        output.push(`<${tagName} />`);
      }
      continue;
    }

    if (isClosing) {
      output.push(`</${tagName}>`);
      continue;
    }

    if (tagName === 'a') {
      const safeHref = extractHrefAttribute(attrText);
      if (safeHref) {
        output.push(
          `<a href="${escapeHtmlAttr(safeHref)}" target="_blank" rel="noopener noreferrer">`
        );
      } else {
        output.push('<a>');
      }
      continue;
    }

    output.push(`<${tagName}>`);
  }

  if (lastIndex < working.length) {
    output.push(working.slice(lastIndex));
  }

  // Remove any stray unclosed '<' fragments left over
  const cleanHtml = output
    .join('')
    .replace(/<(?!\/?(?:p|br|div|strong|b|em|i|u|s|strike|h[1-4]|ul|ol|li|blockquote|pre|code|a)\b)/gi, '&lt;')
    .trim()
    .slice(0, maxCleanLength);

  const plainText = extractPlainTextFromHtml(cleanHtml);
  if (!plainText) {
    return { html: '', plainText: '' };
  }

  return {
    html: cleanHtml,
    plainText,
  };
}
