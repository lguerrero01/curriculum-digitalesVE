import type { PDFDocumentProxy } from 'pdfjs-dist';

/** pdf.js se carga solo cuando hace falta (es pesado); el worker se sirve como asset. */
export async function openPdf(data: ArrayBuffer): Promise<PDFDocumentProxy> {
  const pdfjs = await import('pdfjs-dist');
  pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', document.baseURI).href;
  return pdfjs.getDocument({ data }).promise;
}

/** Dibuja una página (desde 1) al ancho pedido, en píxeles de pantalla nítidos. */
export async function renderPdfPage(pdf: PDFDocumentProxy, number: number, width: number, canvas = document.createElement('canvas')): Promise<HTMLCanvasElement> {
  const page = await pdf.getPage(number);
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const viewport = page.getViewport({ scale: (width / page.getViewport({ scale: 1 }).width) * ratio });
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: canvas.getContext('2d')!, viewport }).promise;
  return canvas;
}

/** Texto plano de todo el PDF, una línea por renglón. */
export async function pdfText(pdf: PDFDocumentProxy): Promise<string> {
  const pages: string[] = [];
  for (let number = 1; number <= pdf.numPages; number++) {
    const { items } = await (await pdf.getPage(number)).getTextContent();
    pages.push(items.map(item => ('str' in item ? item.str + (item.hasEOL ? '\n' : ' ') : '')).join(''));
  }
  return pages.join('\n\n').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
}
