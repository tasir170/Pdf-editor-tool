import * as pdfjsLib from 'pdfjs-dist';
// Import local worker via Vite ?url so it is bundled locally with zero network dependency
import pdfjsWorker from 'pdfjs-dist/build/pdf.worker.mjs?url';
import {
  matchPdfFontStyle,
  hasRtlOrUrduScript,
  normalizeArabicPresentationForms,
  type FontFamilyId,
} from './fontConfig';

if (typeof window !== 'undefined') {
  try {
    pdfjsLib.GlobalWorkerOptions.workerSrc = pdfjsWorker;
  } catch (e) {
    console.error('Failed to configure PDF.js worker:', e);
  }
}

export interface RenderedPage {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
  aspectRatio: number;
}

/**
 * Loads a PDF from Uint8Array or ArrayBuffer and renders thumbnail images for all pages.
 */
export async function renderPdfPages(
  pdfData: ArrayBuffer | Uint8Array,
  scale = 1.0,
  maxPages = 100
): Promise<{ pages: RenderedPage[]; numPages: number; title?: string }> {
  // Always clone buffer to prevent detaching when transferred to Web Worker
  const bufferCopy = pdfData instanceof Uint8Array ? pdfData.slice().buffer : pdfData.slice(0);

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(bufferCopy),
  });

  const pdf = await loadingTask.promise;
  const numPages = pdf.numPages;
  const pagesToRender = Math.min(numPages, maxPages);
  const pages: RenderedPage[] = [];

  for (let i = 1; i <= pagesToRender; i++) {
    const page = await pdf.getPage(i);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);

    await page.render({
      canvasContext: ctx,
      viewport: viewport,
    }).promise;

    pages.push({
      pageNumber: i,
      dataUrl: canvas.toDataURL('image/jpeg', 0.85),
      width: viewport.width,
      height: viewport.height,
      aspectRatio: viewport.width / viewport.height,
    });
  }

  let title = '';
  try {
    const metadata = await pdf.getMetadata();
    if (metadata?.info && typeof metadata.info === 'object' && 'Title' in metadata.info) {
      title = String((metadata.info as { Title?: string }).Title || '');
    }
  } catch {
    // Ignore metadata error
  }

  return { pages, numPages, title };
}

export interface ExtractedPdfTextItem {
  id: string;
  str: string;
  x: number;
  y: number;
  baselineY: number;
  width: number;
  height: number;
  fontSize: number;
  fontFamily: FontFamilyId;
  isBold: boolean;
  isItalic: boolean;
  color: string;
  bgColor: string;
  ascentRatio: number;
  descentRatio: number;
  isRtl: boolean;
  pdfLoadedFont?: string;
  supportedChars?: string;
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

/**
 * Samples the rendered page canvas to detect the true background color and ink color of a text item
 */
function sampleTextAndBgColors(
  ctx: CanvasRenderingContext2D,
  canvasW: number,
  canvasH: number,
  xPt: number,
  yPt: number,
  wPt: number,
  hPt: number,
  scale: number
): { color: string; bgColor: string } {
  try {
    const px = Math.max(0, Math.floor(xPt * scale));
    const py = Math.max(0, Math.floor(yPt * scale));
    const pw = Math.max(4, Math.min(canvasW - px, Math.ceil(wPt * scale)));
    const ph = Math.max(4, Math.min(canvasH - py, Math.ceil(hPt * scale)));

    // 1. Sample background from outer perimeter just around the bounding box
    const bgSamples: [number, number, number][] = [];
    const padX = Math.max(0, px - 2);
    const padY = Math.max(0, py - 2);
    const padW = Math.min(canvasW - padX, pw + 4);
    const padH = Math.min(canvasH - padY, ph + 4);

    if (padW <= 0 || padH <= 0) {
      return { color: '#0f172a', bgColor: '#ffffff' };
    }

    const imgData = ctx.getImageData(padX, padY, padW, padH).data;

    const pushPixel = (lx: number, ly: number) => {
      if (lx < 0 || ly < 0 || lx >= padW || ly >= padH) return;
      const idx = (ly * padW + lx) * 4;
      bgSamples.push([imgData[idx], imgData[idx + 1], imgData[idx + 2]]);
    };

    // Sample top & bottom strips outside text
    for (let sx = 0; sx < padW; sx += Math.max(1, Math.floor(padW / 12))) {
      pushPixel(sx, 0);
      pushPixel(sx, padH - 1);
    }
    pushPixel(0, Math.floor(padH / 2));
    pushPixel(padW - 1, Math.floor(padH / 2));

    let bgR = 255, bgG = 255, bgB = 255;
    if (bgSamples.length > 0) {
      const rs = bgSamples.map((s) => s[0]).sort((a, b) => a - b);
      const gs = bgSamples.map((s) => s[1]).sort((a, b) => a - b);
      const bs = bgSamples.map((s) => s[2]).sort((a, b) => a - b);
      const mid = Math.floor(rs.length / 2);
      bgR = rs[mid];
      bgG = gs[mid];
      bgB = bs[mid];
    }

    // 2. Sample foreground ink pixels inside the box that contrast most strongly with background
    const candidates: { dist: number; r: number; g: number; b: number }[] = [];
    const inspectW = Math.min(padW - 2, Math.max(20, Math.floor(padW * 0.7)));
    const yStart = Math.max(1, Math.floor(padH * 0.15));
    const yEnd = Math.min(padH - 1, Math.ceil(padH * 0.88));
    const stepX = Math.max(1, Math.floor(inspectW / 50));

    for (let ly = yStart; ly < yEnd; ly++) {
      for (let lx = 2; lx < inspectW; lx += stepX) {
        const idx = (ly * padW + lx) * 4;
        const r = imgData[idx];
        const g = imgData[idx + 1];
        const b = imgData[idx + 2];
        const dist = Math.hypot(r - bgR, g - bgG, b - bgB);
        if (dist > 30) {
          candidates.push({ dist, r, g, b });
        }
      }
    }

    let fgR = bgR > 128 ? 15 : 255;
    let fgG = bgR > 128 ? 23 : 255;
    let fgB = bgR > 128 ? 42 : 255;

    if (candidates.length > 0) {
      candidates.sort((a, b) => b.dist - a.dist);
      const topCount = Math.max(1, Math.ceil(candidates.length * 0.18));
      let sumR = 0, sumG = 0, sumB = 0;
      for (let k = 0; k < topCount; k++) {
        sumR += candidates[k].r;
        sumG += candidates[k].g;
        sumB += candidates[k].b;
      }
      fgR = sumR / topCount;
      fgG = sumG / topCount;
      fgB = sumB / topCount;
    }

    return {
      color: rgbToHex(fgR, fgG, fgB),
      bgColor: rgbToHex(bgR, bgG, bgB),
    };
  } catch {
    return { color: '#0f172a', bgColor: '#ffffff' };
  }
}

/**
 * Render a single page at high resolution for editing canvas
 */
export async function renderSinglePageHiRes(
  pdfData: ArrayBuffer | Uint8Array,
  pageNumber: number,
  scale = 2.0
): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  unscaledWidth: number;
  unscaledHeight: number;
  extractedTextItems: ExtractedPdfTextItem[];
}> {
  // Always clone buffer to prevent detaching when transferred to Web Worker
  const bufferCopy = pdfData instanceof Uint8Array ? pdfData.slice().buffer : pdfData.slice(0);

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(bufferCopy),
    fontExtraProperties: true,
  });

  const pdf = await loadingTask.promise;
  const page = await pdf.getPage(pageNumber);
  const unscaledViewport = page.getViewport({ scale: 1.0 });
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Canvas 2D context not available');
  }

  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);

  await page.render({
    canvasContext: ctx,
    viewport: viewport,
  }).promise;

  const rawItems: ExtractedPdfTextItem[] = [];
  try {
    const textContent = await page.getTextContent();
    for (let idx = 0; idx < textContent.items.length; idx++) {
      const item = textContent.items[idx];
      if ('str' in item && typeof item.str === 'string' && item.str.trim()) {
        const cleanStr = normalizeArabicPresentationForms(item.str);
        const isRtl = hasRtlOrUrduScript(cleanStr) || ('dir' in item && item.dir === 'rtl');

        // Compute exact coordinates in unscaled top-left viewport space
        const tx = pdfjsLib.Util.transform(unscaledViewport.transform, item.transform);
        const scaleY = Math.hypot(tx[2], tx[3]);
        const scaleX = Math.hypot(tx[0], tx[1]);
        const calculatedSize = scaleY > 0 ? scaleY : scaleX;
        const fontSize = Math.max(4, Math.round(calculatedSize * 10) / 10);

        // Extract real PDF font descriptor metadata from commonObjs
        const fontId = item.fontName || '';
        const style = textContent.styles && fontId ? (textContent.styles as Record<string, any>)[fontId] : null;
        let fontObj: any = null;
        try {
          if (fontId && page.commonObjs.has(fontId)) {
            fontObj = page.commonObjs.get(fontId);
          }
        } catch {
          // Ignore if commonObj unavailable
        }

        const matched = matchPdfFontStyle({
          rawFontName: fontObj?.name || fontId,
          styleFamily: style?.fontFamily,
          sampleText: cleanStr,
          isBoldFlag: fontObj?.bold,
          isItalicFlag: fontObj?.italic,
          isBlackFlag: fontObj?.black,
          isSerifFlag: fontObj?.isSerifFont,
          isMonoFlag: fontObj?.isMonospace,
        });

        const rawAscent =
          typeof fontObj?.ascent === 'number'
            ? fontObj.ascent
            : typeof style?.ascent === 'number'
            ? style.ascent
            : isRtl
            ? 1.05
            : 0.82;
        const ascentRatio = rawAscent > 0.5 && rawAscent < 1.8 ? Number(rawAscent.toFixed(3)) : isRtl ? 1.05 : 0.82;

        const rawDescent =
          typeof fontObj?.descent === 'number'
            ? Math.abs(fontObj.descent)
            : typeof style?.descent === 'number'
            ? Math.abs(style.descent)
            : isRtl
            ? 0.55
            : 0.25;
        const descentRatio = rawDescent > 0.1 && rawDescent < 1.3 ? Number(rawDescent.toFixed(3)) : isRtl ? 0.55 : 0.28;

        // Capture embedded PDF font face ONLY for non-RTL Latin/symbol fonts.
        // Subsetted PDF Arabic/Urdu fonts strip OpenType GSUB tables and corrupt cursive shaping when edited.
        let pdfLoadedFont: string | undefined;
        let supportedChars: string | undefined;
        if (!isRtl && fontObj && fontObj.missingFile === false && typeof fontObj.loadedName === 'string' && fontObj.loadedName) {
          pdfLoadedFont = fontObj.loadedName;
          const mapObj = fontObj.toUnicode?._map;
          if (mapObj && typeof mapObj === 'object') {
            const chars = new Set<string>(Array.from(cleanStr));
            for (const val of Object.values(mapObj)) {
              if (typeof val === 'string' && val.length > 0) {
                chars.add(val);
              }
            }
            supportedChars = Array.from(chars).join('');
          }
        }

        const w = Math.max(8, item.width || fontSize * cleanStr.length * 0.55);
        const minHeight = fontSize * (ascentRatio + Math.max(descentRatio, isRtl ? 0.55 : 0.28));
        const h = Math.max(minHeight, item.height || fontSize * 1.1);
        const x = tx[4];
        const baselineY = tx[5];
        const y = baselineY - fontSize * ascentRatio;

        const { color, bgColor } = sampleTextAndBgColors(
          ctx,
          canvas.width,
          canvas.height,
          x,
          y,
          w,
          h,
          scale
        );

        rawItems.push({
          id: `raw-text-${pageNumber}-${idx}`,
          str: cleanStr,
          x,
          y,
          baselineY,
          width: w,
          height: h,
          fontSize,
          fontFamily: matched.fontFamily,
          isBold: matched.isBold,
          isItalic: matched.isItalic,
          color,
          bgColor,
          ascentRatio,
          descentRatio,
          isRtl,
          pdfLoadedFont,
          supportedChars,
        });
      }
    }
  } catch (err) {
    console.warn('Could not extract text content:', err);
  }

  // Merge contiguous text runs on the same baseline with identical font style (supports both LTR and RTL Urdu/Arabic order)
  const extractedTextItems: ExtractedPdfTextItem[] = [];
  for (const cur of rawItems) {
    const prev = extractedTextItems[extractedTextItems.length - 1];
    if (prev) {
      const sameBaseline = Math.abs(cur.baselineY - prev.baselineY) <= Math.max(2, cur.fontSize * (prev.isRtl || cur.isRtl ? 0.35 : 0.25));
      const sameFont =
        prev.fontFamily === cur.fontFamily &&
        prev.pdfLoadedFont === cur.pdfLoadedFont &&
        Math.abs(prev.fontSize - cur.fontSize) < 0.8 &&
        prev.isBold === cur.isBold &&
        prev.isItalic === cur.isItalic;

      if (sameBaseline && sameFont) {
        const rtlLine = prev.isRtl || cur.isRtl;

        if (rtlLine) {
          // Determine spatial relationship: in RTL lines, rightmost fragment logically precedes leftmost fragment
          const prevCenter = prev.x + prev.width / 2;
          const curCenter = cur.x + cur.width / 2;
          const prevIsRightOfCur = prevCenter >= curCenter;
          const rtlGap = prevIsRightOfCur
            ? prev.x - (cur.x + cur.width)
            : cur.x - (prev.x + prev.width);

          // Nastaleeq words/ligatures can overlap horizontally up to ~0.55 * fontSize
          if (rtlGap >= -cur.fontSize * 0.55 && rtlGap <= cur.fontSize * 0.85) {
            const rightPart = prevIsRightOfCur ? prev.str : cur.str;
            const leftPart = prevIsRightOfCur ? cur.str : prev.str;
            const needsSpace =
              rtlGap > cur.fontSize * 0.14 && !rightPart.endsWith(' ') && !leftPart.startsWith(' ');
            prev.str = rightPart + (needsSpace ? ' ' : '') + leftPart;
            const newLeft = Math.min(prev.x, cur.x);
            const newRight = Math.max(prev.x + prev.width, cur.x + cur.width);
            prev.x = newLeft;
            prev.width = newRight - newLeft;
            prev.height = Math.max(prev.height, cur.height);
            prev.isRtl = true;
            continue;
          }
        } else {
          const prevEnd = prev.x + prev.width;
          const gap = cur.x - prevEnd;
          const closeEnough = gap >= -4 && gap <= cur.fontSize * 0.65;

          if (closeEnough) {
            const needsSpace = gap > cur.fontSize * 0.16 && !prev.str.endsWith(' ') && !cur.str.startsWith(' ');
            prev.str = prev.str + (needsSpace ? ' ' : '') + cur.str;
            prev.width = Math.max(prev.width, cur.x + cur.width - prev.x);
            prev.height = Math.max(prev.height, cur.height);
            continue;
          }
        }
      }
    }
    extractedTextItems.push(cur);
  }

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: viewport.width,
    height: viewport.height,
    unscaledWidth: unscaledViewport.width,
    unscaledHeight: unscaledViewport.height,
    extractedTextItems,
  };
}
