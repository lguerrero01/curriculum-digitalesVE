import { Injectable } from '@angular/core';
import { CvModel } from '../models/cv.model';
import { atsSections, cvContent, sectionVisible } from '../utils/cv-content';
import { nonempty } from '../utils/text';
import { richToWord } from '../utils/rich-text-docx';

/** Nombre de archivo a partir del nombre de la persona (sin acentos ni símbolos). */
export function cvFileName(name: string): string {
  return name.normalize('NFD').replace(/\p{M}/gu, '').replace(/[^a-z0-9_-]+/gi, '_').replace(/^_+|_+$/g, '') || 'Curriculum';
}

@Injectable({ providedIn: 'root' })
export class ExportService {
  async downloadJson(blob: Blob, name: string): Promise<void> {
    const { default: saveAs } = await import('file-saver');
    saveAs(blob, cvFileName(name) + '.json');
  }

  async word(model: CvModel, accent: string): Promise<void> {
    const [docx, { default: saveAs }] = await Promise.all([
      import('docx'), import('file-saver'),
    ]);
    const { AlignmentType, Document, HeadingLevel, Packer, Paragraph } = docx;
    // Word justifica dejando la última línea a la izquierda, igual que la vista previa.
    const alignments = { justificado: AlignmentType.BOTH, izquierda: AlignmentType.LEFT, centrado: AlignmentType.CENTER, derecha: AlignmentType.RIGHT };
    const alignment = alignments[model.alineacion];
    const cv = cvContent(() => model)();
    const children: InstanceType<typeof Paragraph>[] = [];
    const add = (text: string, heading?: typeof HeadingLevel[keyof typeof HeadingLevel]) => {
      if (text) children.push(new Paragraph({ text, heading, spacing: { after: 100 } }));
    };
    add(cv.nombre, HeadingLevel.TITLE);
    add(cv.cargo);
    add(cv.contacto.map(({ texto }) => texto).join(' | '));
    for (const section of atsSections(cv)) {
      if (!sectionVisible(section)) continue;
      add(section.heading, HeadingLevel.HEADING_2);
      for (const entry of section.entries ?? []) children.push(...richToWord(entry, docx, section.bullets, section.align && alignments[section.align]));
      if (section.id === 'formacion') continue;
      for (const job of section.jobs ?? []) {
        add(nonempty([job.empresa, job.cargo]).join(' | '), HeadingLevel.HEADING_3);
        add(job.fechas);
        children.push(...richToWord(job.resumen, docx));
      }
    }
    const document = new Document({
      styles: { default: {
        document: { run: { font: 'Arial', size: 22 }, paragraph: { alignment } },
        heading2: { run: { color: accent.slice(1) } },
      } },
      sections: [{ children, properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 720, right: 720, bottom: 720, left: 720 } } } }],
    });
    saveAs(await Packer.toBlob(document), cvFileName(cv.nombre) + '.docx');
  }
}
