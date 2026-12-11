import type { Paragraph, TextRun } from 'docx';
import { richFragment } from './rich-text';
import { lines } from './text';

export function richToWord(html: string, docx: Pick<typeof import('docx'), 'Paragraph' | 'TextRun'>, bullet = false, alignment?: (typeof import('docx'))['AlignmentType'][keyof (typeof import('docx'))['AlignmentType']]): Paragraph[] {
  const fragment = richFragment(html);
  if (!fragment.childElementCount) {
    return lines(fragment.textContent ?? '').map(text => new docx.Paragraph({ text, alignment, spacing: { after: 100 } }));
  }

  const paragraphs: Paragraph[] = [];
  let runs: TextRun[] = [];
  let nextBullet = bullet;
  type Format = { bold?: boolean; italics?: boolean; underline?: Record<string, never> };

  function flush(force = false): void {
    if (!runs.length && !force) return;
    paragraphs.push(new docx.Paragraph({
      children: runs,
      alignment,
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
    const name = node.nodeName;
    const block = ['P', 'UL', 'LI'].includes(name);
    if (block) flush();
    switch (name) {
      case 'BR':
        if (node.parentNode?.childNodes.length !== 1) runs.push(new docx.TextRun({ break: 1, ...format }));
        return;
      case 'STRONG': format = { ...format, bold: true }; break;
      case 'EM': format = { ...format, italics: true }; break;
      case 'U': format = { ...format, underline: {} }; break;
    }
    if (name === 'LI') nextBullet = true;
    for (const child of node.childNodes) visit(child, format);
    if (block) {
      flush(name === 'P');
      if (name === 'LI') nextBullet = false;
    }
  }

  visit(fragment);
  flush();
  return paragraphs;
}
