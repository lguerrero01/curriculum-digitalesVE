import { inject, Injectable } from '@angular/core';
import { openPdf, renderPdfPage } from '../utils/pdf';
import { AuthService } from './auth.service';

const bucket = 'cv-files';
/** Ancho de la miniatura guardada: nítida en la cuadrícula y liviana (~30 KB). */
const thumbWidth = 360;

export interface CvFile {
  id: string;
  name: string;
  size: number;
  pages: number;
  /** CV editable creado a partir de este PDF. */
  document_id: string | null;
  created_at: string;
  /** URL firmada de la miniatura (vence en una hora). */
  thumb: string;
}

/** Nombre legible a partir del archivo: "Adolfo_Jose_Barrios.pdf" → "Adolfo Jose Barrios". */
export function fileTitle(fileName: string): string {
  return fileName.replace(/\.pdf$/i, '').replace(/[_\s]+/g, ' ').trim() || 'Sin nombre';
}

/** CVs en PDF (tabla cv_files + bucket privado cv-files, solo admin). */
@Injectable({ providedIn: 'root' })
export class CvFiles {
  private readonly sb = inject(AuthService).sb;

  async list(): Promise<CvFile[]> {
    const { data, error } = await this.sb.from('cv_files')
      .select('id, name, size, pages, document_id, created_at')
      .order('name');
    if (error) throw error;
    if (!data.length) return [];
    const { data: urls, error: urlError } = await this.sb.storage.from(bucket)
      .createSignedUrls(data.map(row => `${row.id}.jpg`), 3600);
    if (urlError) throw urlError;
    return data.map((row, index) => ({ ...row, thumb: urls[index]?.signedUrl ?? '' }));
  }

  /** Sube un PDF con su miniatura. Si algo falla, no deja la fila ni archivos a medias. */
  async upload(file: File): Promise<void> {
    const bytes = await file.arrayBuffer();
    // pdf.js se queda con el buffer: se le pasa una copia.
    const pdf = await openPdf(bytes.slice(0));
    let id = '';
    try {
      const canvas = await renderPdfPage(pdf, 1, thumbWidth);
      const thumb = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.75));
      if (!thumb) throw new Error('No se pudo crear la miniatura.');
      const { data, error } = await this.sb.from('cv_files')
        .insert({ name: fileTitle(file.name), size: file.size, pages: pdf.numPages }).select('id').single();
      if (error) throw error;
      id = data.id;
      const storage = this.sb.storage.from(bucket);
      const uploads = await Promise.all([
        storage.upload(`${id}.pdf`, bytes, { contentType: 'application/pdf' }),
        storage.upload(`${id}.jpg`, thumb, { contentType: 'image/jpeg' }),
      ]);
      const failed = uploads.find(result => result.error);
      if (failed?.error) throw failed.error;
    } catch (error) {
      if (id) await this.remove(id);
      throw error;
    } finally {
      await pdf.destroy();
    }
  }

  async pdf(id: string): Promise<ArrayBuffer> {
    const { data, error } = await this.sb.storage.from(bucket).download(`${id}.pdf`);
    if (error) throw error;
    return data.arrayBuffer();
  }

  async downloadUrl(item: CvFile): Promise<string> {
    const { data, error } = await this.sb.storage.from(bucket).createSignedUrl(`${item.id}.pdf`, 600, { download: `${item.name}.pdf` });
    if (error) throw error;
    return data.signedUrl;
  }

  async linkDocument(id: string, documentId: string): Promise<void> {
    const { error } = await this.sb.from('cv_files').update({ document_id: documentId }).eq('id', id);
    if (error) throw error;
  }

  async remove(id: string): Promise<void> {
    await this.sb.storage.from(bucket).remove([`${id}.pdf`, `${id}.jpg`]);
    const { error } = await this.sb.from('cv_files').delete().eq('id', id);
    if (error) throw error;
  }
}
