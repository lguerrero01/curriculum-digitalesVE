import { CvModel } from '../models/cv.model';

export const nonempty = (values: string[]): string[] => values.map(value => value.trim()).filter(Boolean);

export const lines = (text: string): string[] => nonempty(text.split(/\r?\n/));

export function cvContent(cv: CvModel) {
  const personal = cv.personal;
  return {
    nombre: personal.nombre.trim(), cargo: personal.cargo.trim(), foto: personal.foto,
    contacto: nonempty([personal.telefono, personal.email, personal.ubicacion, personal.linkedin]),
    perfil: nonempty([cv.perfil]), objetivo: nonempty([cv.objetivo]),
    experiencias: cv.experiencias.map(job => ({
      empresa: job.empresa.trim(),
      cargo: nonempty([job.cargo, job.ubicacion]).join(' | '),
      fechas: job.fechas.trim(),
      resumen: job.resumen.trim(),
    })).filter(job => Object.values(job).some(Boolean)),
    formacion: nonempty(cv.formacion.map(item => nonempty([item.titulo, item.institucion, item.fechas]).join(' | '))),
    cursos: nonempty(cv.cursos.map(item => nonempty([item.nombre, item.entidad, item.fecha]).join(' | '))),
    habilidades: nonempty(cv.habilidadesTecnicas),
    aptitudes: nonempty(cv.aptitudes),
    idiomas: nonempty(cv.idiomas),
    adicionalTitulo: cv.adicional.titulo.trim() || 'Información adicional',
    adicional: nonempty([cv.adicional.contenido]),
    adicionalVisible: nonempty([cv.adicional.titulo, cv.adicional.contenido]).length > 0,
    referencias: lines(cv.adicional.referencias),
  };
}

export type CvContent = ReturnType<typeof cvContent>;
interface AtsSection {
  heading: string;
  entries?: string[];
  jobs?: CvContent['experiencias'];
  bullets: boolean;
  visible?: boolean;
}

export function atsSections(cv: CvContent): AtsSection[] {
  return [
    { heading: 'Perfil profesional', entries: cv.perfil, bullets: false },
    { heading: 'Objetivo profesional', entries: cv.objetivo, bullets: false },
    { heading: 'Habilidades técnicas', entries: cv.habilidades, bullets: true },
    { heading: 'Aptitudes profesionales', entries: cv.aptitudes, bullets: true },
    { heading: 'Experiencia laboral', jobs: cv.experiencias, bullets: false },
    { heading: 'Formación académica', entries: cv.formacion, bullets: true },
    { heading: 'Cursos y certificaciones', entries: cv.cursos, bullets: true },
    { heading: 'Idiomas', entries: cv.idiomas, bullets: true },
    { heading: cv.adicionalTitulo, entries: cv.adicional, bullets: false, visible: cv.adicionalVisible },
    { heading: 'Referencias', entries: cv.referencias, bullets: false },
  ];
}
