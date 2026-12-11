import { Injectable } from '@angular/core';
import { CvModel } from '../models/cv.model';
import { atsSections, cvContent, lines, nonempty } from '../utils/cv-content';
import { richToPlain } from '../utils/rich-text';
import { richToWord } from '../utils/rich-text-docx';

@Injectable({ providedIn: 'root' })
export class ExportService {
  async downloadJson(blob: Blob, name: string): Promise<void> {
    const { default: saveAs } = await import('file-saver');
    saveAs(blob, this.fileName(name) + '.json');
  }

  async word(model: CvModel): Promise<void> {
    const [docx, { default: saveAs }] = await Promise.all([
      import('docx'), import('file-saver'),
    ]);
    const { Document, HeadingLevel, Packer, Paragraph } = docx;
    const cv = cvContent(model);
    const children: InstanceType<typeof Paragraph>[] = [];
    const add = (text: string, heading?: typeof HeadingLevel[keyof typeof HeadingLevel]) => {
      if (text) children.push(new Paragraph({ text, heading, spacing: { after: 100 } }));
    };
    add(cv.nombre, HeadingLevel.TITLE);
    add(cv.cargo);
    add(cv.contacto.join(' | '));
    for (const section of atsSections(cv)) {
      if (!(section.visible || section.entries?.length || section.richEntries?.length || section.jobs?.length)) continue;
      add(section.heading, HeadingLevel.HEADING_2);
      section.entries?.flatMap(lines).forEach(line => add(line));
      for (const entry of section.richEntries ?? []) children.push(...richToWord(entry, docx, section.bullets));
      for (const job of section.jobs ?? []) {
        add(nonempty([job.empresa, job.cargo]).join(' | '), HeadingLevel.HEADING_3);
        add(job.fechas);
        children.push(...richToWord(job.resumen, docx));
      }
    }
    const document = new Document({
      styles: { default: { document: { run: { font: 'Arial', size: 22 } } } },
      sections: [{ children, properties: { page: { size: { width: 12240, height: 15840 } } } }],
    });
    saveAs(await Packer.toBlob(document), this.fileName(cv.nombre) + '.docx');
  }

  private fileName(name: string): string {
    return richToPlain(name).normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9_-]+/gi, '_').replace(/^_+|_+$/g, '') || 'Curriculum';
  }
}
