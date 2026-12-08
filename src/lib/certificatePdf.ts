import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

function convertModernColorsToRgb(cssText: string, doc: Document): string {
  if (
    !cssText.includes('oklch(') &&
    !cssText.includes('oklab(') &&
    !cssText.includes('color-mix(')
  ) {
    return cssText;
  }

  const canvas = doc.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext('2d');

  const resolveExpr = (expr: string): string => {
    if (!ctx) return '#0f172a';
    try {
      ctx.fillStyle = '#010203';
      ctx.fillStyle = expr;
      const resolved = ctx.fillStyle;
      if (resolved && resolved !== '#010203') {
        return resolved;
      }
    } catch {
      // Fallback below
    }
    return '#0f172a';
  };

  let out = '';
  let i = 0;
  const prefixes = ['oklch(', 'oklab(', 'color-mix('];

  while (i < cssText.length) {
    let matchedPrefix: string | null = null;
    for (const p of prefixes) {
      if (cssText.startsWith(p, i)) {
        matchedPrefix = p;
        break;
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

  const canvas = await html2canvas(element, {
    scale: 2,
    useCORS: true,
    allowTaint: false,
    backgroundColor: '#fffefb',
    logging: false,
    windowWidth: 1280,
    onclone: (clonedDoc, clonedEl) => {
      clonedEl.style.width = '1040px';
      clonedEl.style.maxWidth = '1040px';
      clonedEl.style.boxShadow = 'none';
      clonedEl.style.margin = '0';

      // Collect and sanitize accessible stylesheets (handles both dev <style> and prod <link> bundles)
      const sanitizedCssChunks: string[] = [];
      for (const sheet of Array.from(document.styleSheets)) {
        try {
          const rules = Array.from(sheet.cssRules || []);
          const rawCss = rules.map((r) => r.cssText).join('\n');
          if (rawCss) {
            sanitizedCssChunks.push(convertModernColorsToRgb(rawCss, clonedDoc));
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
            // Keep external font links; remove local app stylesheets that were inlined+sanitized
            return href.startsWith(window.location.origin) || href.startsWith('/');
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
