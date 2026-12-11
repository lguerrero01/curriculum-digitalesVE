import type { Paragraph, TextRun } from 'docx';
import { richFragment, sanitizeRich } from './rich-text';

export function richToWord(html: string, docx: Pick<typeof import('docx'), 'Paragraph' | 'TextRun'>, bullet = false): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  let runs: TextRun[] = [];
  let nextBullet = bullet;
  type Format = { bold?: boolean; italics?: boolean; underline?: Record<string, never> };

  function flush(force = false): void {
    if (!runs.length && !force) return;
    paragraphs.push(new docx.Paragraph({
      children: runs,
      bullet: nextBullet ? { level: 0 } : undefined,
      spacing: { after: 100 },
    }));
    runs = [];
    nextBullet = false;
  }

  function visit(node: Node, format: Format = {}): void {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent ?? '').replaceAll('\u00a0', ' ');
      // Ignore indentation between block elements in imported HTML.
      if (text.trim() || runs.length || node.parentNode?.nodeType === Node.ELEMENT_NODE) {
        runs.push(new docx.TextRun({ text, ...format }));
      }
      return;
    }
    switch (node.nodeName) {
      case 'BR':
        if (node.parentNode?.childNodes.length !== 1) runs.push(new docx.TextRun({ break: 1, ...format }));
        return;
      case 'STRONG': format = { ...format, bold: true }; break;
      case 'EM': format = { ...format, italics: true }; break;
      case 'U': format = { ...format, underline: {} }; break;
      case 'P':
      case 'UL':
      case 'LI': flush(); break;
    }
    if (node.nodeName === 'LI') nextBullet = true;
    for (const child of node.childNodes) visit(child, format);
    if (node.nodeName === 'P' || node.nodeName === 'LI' || node.nodeName === 'UL') {
      flush(node.nodeName === 'P');
      if (node.nodeName === 'LI') nextBullet = false;
    }
  }

  visit(richFragment(sanitizeRich(html)));
  flush();
  return paragraphs;
}
