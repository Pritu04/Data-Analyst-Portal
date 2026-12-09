import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const MODERN_COLOR_PREFIXES = [
  'oklch(',
  'oklab(',
  'lch(',
  'lab(',
  'hwb(',
  'color-mix(',
  'color(',
  'light-dark(',
];

const UNSUPPORTED_COLOR_FN_RE = /(?:^|[^a-z0-9_-])(?:oklch|oklab|lch|lab|hwb|color-mix|color|light-dark)\(/i;

function substituteCssVars(expr: string, rootStyle: CSSStyleDeclaration | null): string {
  if (!rootStyle || !expr.includes('var(')) return expr;

  let current = expr;
  for (let pass = 0; pass < 4 && current.includes('var('); pass++) {
    let next = '';
    let i = 0;
    let changed = false;

    while (i < current.length) {
      if (
        current.slice(i, i + 4).toLowerCase() === 'var(' &&
        (i === 0 || !/[a-z0-9_-]/i.test(current[i - 1]))
      ) {
        let depth = 1;
        let j = i + 4;
        while (j < current.length && depth > 0) {
          if (current[j] === '(') depth++;
          else if (current[j] === ')') depth--;
          j++;
        }
        const inner = current.slice(i + 4, j - 1);
        // Split top-level comma for optional fallback value
        let commaIdx = -1;
        let innerDepth = 0;
        for (let k = 0; k < inner.length; k++) {
          if (inner[k] === '(') innerDepth++;
          else if (inner[k] === ')') innerDepth--;
          else if (inner[k] === ',' && innerDepth === 0) {
            commaIdx = k;
            break;
          }
        }
        const varName = (commaIdx >= 0 ? inner.slice(0, commaIdx) : inner).trim();
        const fallback = commaIdx >= 0 ? inner.slice(commaIdx + 1).trim() : '';
        const resolvedVar = rootStyle.getPropertyValue(varName).trim();
        if (resolvedVar) {
          next += resolvedVar;
          changed = true;
        } else if (fallback) {
          next += fallback;
          changed = true;
        } else {
          next += current.slice(i, j);
        }
        i = j;
      } else {
        next += current[i];
        i++;
      }
    }

    current = next;
    if (!changed) break;
  }

  return current;
}

function createColorConverter(doc: Document, rootStyle: CSSStyleDeclaration | null) {
  const canvas = doc.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const cache = new Map<string, string>();

  const resolveExpr = (expr: string): string => {
    const cached = cache.get(expr);
    if (cached !== undefined) return cached;

    if (!ctx) return '#0f172a';
    const expanded = substituteCssVars(expr, rootStyle);

    try {
      ctx.fillStyle = '#010203';
      ctx.fillStyle = expanded;
      const firstResult = ctx.fillStyle;

      ctx.fillStyle = '#fefdfc';
      ctx.fillStyle = expanded;
      const secondResult = ctx.fillStyle;

      if (firstResult === '#010203' && secondResult === '#fefdfc') {
        const fallback = /transparent|\/\s*0(?:\s*\)|\.0+\s*\))/i.test(expanded)
          ? 'transparent'
          : 'rgba(15, 23, 42, 0.15)';
        cache.set(expr, fallback);
        return fallback;
      }

      ctx.clearRect(0, 0, 1, 1);
      ctx.fillStyle = expanded;
      ctx.fillRect(0, 0, 1, 1);
      const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;

      let rgb: string;
      if (a === 0) {
        rgb = 'transparent';
      } else if (a === 255) {
        rgb = `rgb(${r}, ${g}, ${b})`;
      } else {
        rgb = `rgba(${r}, ${g}, ${b}, ${Number((a / 255).toFixed(3))})`;
      }
      cache.set(expr, rgb);
      return rgb;
    } catch {
      const fallback = /transparent/i.test(expanded) ? 'transparent' : '#0f172a';
      cache.set(expr, fallback);
      return fallback;
    }
  };

  return (cssText: string): string => {
    if (!UNSUPPORTED_COLOR_FN_RE.test(cssText)) {
      return cssText;
    }

    const lower = cssText.toLowerCase();
    let out = '';
    let i = 0;

    while (i < cssText.length) {
      let matchedPrefix: string | null = null;
      if (i === 0 || !/[a-z0-9_-]/i.test(cssText[i - 1])) {
        for (const p of MODERN_COLOR_PREFIXES) {
          if (lower.startsWith(p, i)) {
            matchedPrefix = p;
            break;
          }
        }
      }

      if (!matchedPrefix) {
        out += cssText[i];
        i++;
        continue;
      }

      let depth = 1;
      let j = i + matchedPrefix.length;
      while (j < cssText.length && depth > 0) {
        if (cssText[j] === '(') depth++;
        else if (cssText[j] === ')') depth--;
        j++;
      }
      const expr = cssText.slice(i, j);
      out += resolveExpr(expr);
      i = j;
    }

    return out;
  };
}

async function waitForImages(root: HTMLElement): Promise<void> {
  const images = Array.from(root.querySelectorAll('img'));
  await Promise.all(
    images.map(async (img) => {
      if (img.complete && img.naturalWidth > 0) return;
      try {
        if (typeof img.decode === 'function') {
          await img.decode();
          return;
        }
      } catch {
        // Fallback to event listener
      }
      await new Promise<void>((resolve) => {
        const done = () => resolve();
        img.addEventListener('load', done, { once: true });
        img.addEventListener('error', done, { once: true });
        setTimeout(done, 2500);
      });
    })
  );
}

export async function downloadCertificateAsPdf(
  element: HTMLElement,
  certificateId: string
): Promise<void> {
  await waitForImages(element);

  const rootComputedStyle = window.getComputedStyle(document.documentElement);

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#fffefb',
    logging: false,
    windowWidth: 1280,
    onclone: (clonedDoc, clonedEl) => {
      const convertCss = createColorConverter(clonedDoc, rootComputedStyle);

      clonedEl.style.width = '1040px';
      clonedEl.style.maxWidth = '1040px';
      clonedEl.style.boxShadow = 'none';
      clonedEl.style.margin = '0';

      // Neutralize root/body Tailwind theme classes so html2canvas never inherits oklch colors
      if (clonedDoc.documentElement) {
        clonedDoc.documentElement.style.backgroundColor = '#fffefb';
        clonedDoc.documentElement.style.color = '#0f172a';
      }
      if (clonedDoc.body) {
        clonedDoc.body.className = '';
        clonedDoc.body.style.backgroundColor = '#fffefb';
        clonedDoc.body.style.color = '#0f172a';
      }

      // Clear adoptedStyleSheets if present in the cloned document
      try {
        if ('adoptedStyleSheets' in clonedDoc && Array.isArray(clonedDoc.adoptedStyleSheets)) {
          clonedDoc.adoptedStyleSheets = [];
        }
      } catch {
        // Ignore read-only environments
      }

      // Collect and sanitize accessible stylesheets (handles both dev <style> and prod <link> bundles)
      const sanitizedCssChunks: string[] = [];
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          const rules = Array.from(sheet.cssRules || []);
          const rawCss = rules.map((r) => r.cssText).join('\n');
          if (rawCss) {
            sanitizedCssChunks.push(convertCss(rawCss));
          }
        } catch {
          // Cross-origin font stylesheets (e.g., Google Fonts) are kept as-is
        }
      }

      if (sanitizedCssChunks.length > 0) {
        const toRemove = Array.from(
          clonedDoc.querySelectorAll('style, link[rel="stylesheet"]')
        ).filter((node) => {
          if (node.tagName.toLowerCase() === 'link') {
            const href = (node as HTMLLinkElement).href || '';
            // Keep external font stylesheets; remove local/blob stylesheets that were inlined+sanitized
            return !href.startsWith('https://fonts.googleapis.com');
          }
          return true;
        });
        for (const node of toRemove) {
          node.parentNode?.removeChild(node);
        }
        const styleEl = clonedDoc.createElement('style');
        styleEl.textContent = sanitizedCssChunks.join('\n');
        clonedDoc.head.appendChild(styleEl);
      }

      // Sanitize any inline style attributes across the cloned DOM
      for (const node of Array.from(clonedDoc.querySelectorAll('[style]'))) {
        const rawStyle = node.getAttribute('style');
        if (rawStyle && UNSUPPORTED_COLOR_FN_RE.test(rawStyle)) {
          node.setAttribute('style', convertCss(rawStyle));
        }
      }

      // Final safety net: normalize any remaining computed modern colors on clonedEl & descendants
      const view = clonedDoc.defaultView;
      if (view) {
        const colorProps: Array<keyof CSSStyleDeclaration> = [
          'color',
          'backgroundColor',
          'borderTopColor',
          'borderRightColor',
          'borderBottomColor',
          'borderLeftColor',
          'outlineColor',
          'textDecorationColor',
          'boxShadow',
          'backgroundImage',
          'fill',
          'stroke',
        ];
        const targets = [clonedEl, ...Array.from(clonedEl.querySelectorAll('*'))];
        for (const target of targets) {
          const el = target as HTMLElement;
          const computed = view.getComputedStyle(el);
          for (const prop of colorProps) {
            const val = computed[prop];
            if (typeof val === 'string' && UNSUPPORTED_COLOR_FN_RE.test(val)) {
              (el.style as unknown as Record<string, string>)[prop as string] = convertCss(val);
            }
          }
        }
      }
    },
  });

  const imgData = canvas.toDataURL('image/png');
  const pdf = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth(); // 297mm
  const pageHeight = pdf.internal.pageSize.getHeight(); // 210mm
  const margin = 8;
  const maxWidth = pageWidth - margin * 2;
  const maxHeight = pageHeight - margin * 2;

  const imgRatio = canvas.width / canvas.height;
  let drawWidth = maxWidth;
  let drawHeight = drawWidth / imgRatio;

  if (drawHeight > maxHeight) {
    drawHeight = maxHeight;
    drawWidth = drawHeight * imgRatio;
  }

  const offsetX = (pageWidth - drawWidth) / 2;
  const offsetY = (pageHeight - drawHeight) / 2;

  pdf.addImage(imgData, 'PNG', offsetX, offsetY, drawWidth, drawHeight, undefined, 'FAST');

  const safeId = certificateId.replace(/[^a-zA-Z0-9_\-]/g, '_') || 'certificate';
  pdf.save(`${safeId}.pdf`);
}
