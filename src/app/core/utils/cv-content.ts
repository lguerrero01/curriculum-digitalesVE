import { CvModel } from '../models/cv.model';
import { escapeText, isRichEmpty, richEntries } from './rich-text';
import { nonempty } from './text';

function rich(value: string): string {
  return isRichEmpty(value) ? '' : value;
}

function plainEntries(values: string[]): string[] {
  return nonempty(values).map(escapeText);
}

function skillEntries(value: string): string[] {
  return richEntries(value).map(entry => '<p>' + entry + '</p>');
}

export function cvContent(cv: CvModel) {
  const personal = cv.personal;
  const adicional = rich(cv.adicional.contenido);
  return {
    nombre: personal.nombre.trim(), cargo: personal.cargo.trim(), foto: personal.foto,
    contacto: nonempty([personal.telefono, personal.email, personal.ubicacion, personal.linkedin]),
    perfil: rich(cv.perfil), objetivo: rich(cv.objetivo),
    experiencias: cv.experiencias.map(job => ({
      empresa: job.empresa.trim(),
      cargo: nonempty([job.cargo, job.ubicacion]).join(' | '),
      fechas: job.fechas.trim(),
      resumen: rich(job.resumen),
    })).filter(job => Object.values(job).some(Boolean)),
    formacion: plainEntries(cv.formacion.map(item => nonempty([item.titulo, item.institucion, item.fechas]).join(' | '))),
    cursos: plainEntries(cv.cursos.map(item => nonempty([item.nombre, item.entidad, item.fecha]).join(' | '))),
    habilidades: skillEntries(cv.habilidadesTecnicas),
    aptitudes: skillEntries(cv.aptitudes),
    idiomas: plainEntries(cv.idiomas),
    adicionalTitulo: cv.adicional.titulo.trim() || 'Información adicional',
    adicional,
    adicionalVisible: Boolean(cv.adicional.titulo.trim()) || Boolean(adicional),
    referencias: plainEntries(cv.referencias.map(item => {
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
  jobs?: CvContent['experiencias'];
  bullets: boolean;
  visible?: boolean;
}

export function sectionVisible(section: Pick<AtsSection, 'visible' | 'entries' | 'jobs'>): boolean {
  return Boolean(section.visible || section.entries?.length || section.jobs?.length);
}

export function atsSections(cv: CvContent): AtsSection[] {
  return [
    { heading: 'Perfil profesional', entries: cv.perfil ? [cv.perfil] : [], bullets: false },
    { heading: 'Objetivo profesional', entries: cv.objetivo ? [cv.objetivo] : [], bullets: false },
    { heading: 'Habilidades técnicas', entries: cv.habilidades, bullets: true },
    { heading: 'Aptitudes profesionales', entries: cv.aptitudes, bullets: true },
    { heading: 'Experiencia laboral', jobs: cv.experiencias, bullets: false },
    { heading: 'Formación académica', entries: cv.formacion, bullets: true },
    { heading: 'Cursos y certificaciones', entries: cv.cursos, bullets: true },
    { heading: 'Idiomas', entries: cv.idiomas, bullets: true },
    { heading: cv.adicionalTitulo, entries: cv.adicional ? [cv.adicional] : [], bullets: false, visible: cv.adicionalVisible },
    { heading: 'Referencias', entries: cv.referencias, bullets: false },
  ];
}
