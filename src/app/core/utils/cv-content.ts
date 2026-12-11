import { CvModel } from '../models/cv.model';

import { isRichEmpty, sanitizeRich } from './rich-text';

export const nonempty = (values: string[]): string[] => values.map(value => value.trim()).filter(Boolean);

export const lines = (text: string): string[] => nonempty(text.split(/\r?\n/));

function richEntries(values: string[], inline = false): string[] {
  return values.map(value => sanitizeRich(value, inline)).filter(value => !isRichEmpty(value));
}

export function cvContent(cv: CvModel) {
  const personal = cv.personal;
  return {
    nombre: personal.nombre.trim(), cargo: personal.cargo.trim(), foto: personal.foto,
    contacto: nonempty([personal.telefono, personal.email, personal.ubicacion, personal.linkedin]),
    perfil: richEntries([cv.perfil]), objetivo: richEntries([cv.objetivo]),
    experiencias: cv.experiencias.map(job => ({
      empresa: job.empresa.trim(),
      cargo: nonempty([job.cargo, job.ubicacion]).join(' | '),
      fechas: job.fechas.trim(),
      resumen: richEntries([job.resumen])[0] ?? '',
    })).filter(job => Object.values(job).some(Boolean)),
    formacion: nonempty(cv.formacion.map(item => nonempty([item.titulo, item.institucion, item.fechas]).join(' | '))),
    cursos: nonempty(cv.cursos.map(item => nonempty([item.nombre, item.entidad, item.fecha]).join(' | '))),
    habilidades: richEntries(cv.habilidadesTecnicas, true),
    aptitudes: richEntries(cv.aptitudes, true),
    idiomas: nonempty(cv.idiomas),
    adicionalTitulo: cv.adicional.titulo.trim() || 'Información adicional',
    adicional: richEntries([cv.adicional.contenido]),
    adicionalVisible: Boolean(cv.adicional.titulo.trim()) || !isRichEmpty(cv.adicional.contenido),
    referencias: nonempty(cv.referencias.map(item => {
      const detalle = nonempty([item.relacion, item.empresa]).join(', ');
      const identidad = nonempty([item.nombre, detalle]).join(' — ');
      return nonempty([identidad, item.telefono, item.email]).join(' | ');
    })),
  };
}

export type CvContent = ReturnType<typeof cvContent>;
interface AtsSection {
  heading: string;
  entries?: string[];
  richEntries?: string[];
  jobs?: CvContent['experiencias'];
  bullets: boolean;
  visible?: boolean;
}

export function atsSections(cv: CvContent): AtsSection[] {
  return [
    { heading: 'Perfil profesional', richEntries: cv.perfil, bullets: false },
    { heading: 'Objetivo profesional', richEntries: cv.objetivo, bullets: false },
    { heading: 'Habilidades técnicas', richEntries: cv.habilidades, bullets: true },
    { heading: 'Aptitudes profesionales', richEntries: cv.aptitudes, bullets: true },
    { heading: 'Experiencia laboral', jobs: cv.experiencias, bullets: false },
    { heading: 'Formación académica', entries: cv.formacion, bullets: true },
    { heading: 'Cursos y certificaciones', entries: cv.cursos, bullets: true },
    { heading: 'Idiomas', entries: cv.idiomas, bullets: true },
    { heading: cv.adicionalTitulo, richEntries: cv.adicional, bullets: false, visible: cv.adicionalVisible },
    { heading: 'Referencias', entries: cv.referencias, bullets: false },
  ];
}
