import { CvModel, SeccionId, seccionLabels } from '../models/cv.model';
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

const tiposContacto = ['telefono', 'email', 'ubicacion', 'linkedin', 'sitioWeb', 'github', 'instagram', 'x', 'behance'] as const;
export type TipoContacto = typeof tiposContacto[number];

export interface Contacto {
  tipo: TipoContacto;
  texto: string;
  href: string | null;
}

function contactoWeb(valor: string): string | null {
  if (/\s|\\/.test(valor) || (/^[\w+.-]+:\/\//.test(valor) && !/^https?:\/\//i.test(valor))) return null;
  const href = /^https?:\/\//i.test(valor) ? valor : 'https://' + valor.replace(/^\/\//, '');
  try {
    const url = new URL(href);
    return url.username || url.password ? null : url.href;
  } catch {
    return null;
  }
}

function datosContacto(personal: CvModel['personal']): Contacto[] {
  return tiposContacto.flatMap<Contacto>(tipo => {
    const valor = personal[tipo].trim();
    if (!valor) return [];
    switch (tipo) {
      case 'telefono':
      case 'email':
      case 'ubicacion':
        return [{ tipo, texto: valor, href: null }];
      default:
        return [{ tipo, texto: valor.replace(/^(?:https?:)?\/\//i, ''), href: contactoWeb(valor) }];
    }
  });
}

export function cvContent(cv: CvModel) {
  const personal = cv.personal;
  const adicional = rich(cv.adicional.contenido);
  const formacion = cv.formacion.map(item => ({
    empresa: item.titulo.trim(), cargo: item.institucion.trim(), fechas: item.fechas.trim(), resumen: '',
  })).filter(item => Object.values(item).some(Boolean));
  return {
    ordenSecciones: cv.ordenSecciones,
    nombre: personal.nombre.trim(), cargo: personal.cargo.trim(), foto: personal.foto,
    contacto: datosContacto(personal),
    mostrarIconos: cv.mostrarIconos,
    perfil: rich(cv.perfil), objetivo: rich(cv.objetivo),
    experiencias: cv.experiencias.map(job => ({
      empresa: job.empresa.trim(),
      cargo: nonempty([job.cargo, job.ubicacion]).join(' | '),
      fechas: job.fechas.trim(),
      resumen: rich(job.resumen),
    })).filter(job => Object.values(job).some(Boolean)),
    formacion: plainEntries(formacion.map(item => nonempty([item.empresa, item.cargo, item.fechas]).join(' | '))),
    formacionCronologica: formacion,
    cursos: plainEntries(cv.cursos.map(item => nonempty([item.nombre, item.entidad, item.fecha]).join(' | '))),
    habilidades: skillEntries(cv.habilidadesTecnicas),
    aptitudes: skillEntries(cv.aptitudes),
    idiomas: plainEntries(cv.idiomas),
    adicionalTitulo: cv.adicional.titulo.trim() || seccionLabels.adicional,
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
export interface AtsSection {
  id: SeccionId;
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
  const sections: Record<SeccionId, Omit<AtsSection, 'id' | 'heading'> & { heading?: string }> = {
    perfil: { entries: cv.perfil ? [cv.perfil] : [], bullets: false },
    objetivo: { entries: cv.objetivo ? [cv.objetivo] : [], bullets: false },
    habilidades: { entries: cv.habilidades, bullets: true },
    aptitudes: { entries: cv.aptitudes, bullets: true },
    experiencia: { jobs: cv.experiencias, bullets: false },
    formacion: { entries: cv.formacion, bullets: true },
    cursos: { entries: cv.cursos, bullets: true },
    idiomas: { entries: cv.idiomas, bullets: true },
    adicional: { heading: cv.adicionalTitulo, entries: cv.adicional ? [cv.adicional] : [], bullets: false, visible: cv.adicionalVisible },
    referencias: { entries: cv.referencias, bullets: false },
  };
  return cv.ordenSecciones.map(id => ({ id, heading: seccionLabels[id], ...sections[id] }));
}

export function seccionesDe(sections: readonly AtsSection[], ids: readonly SeccionId[], exclude = false): AtsSection[] {
  return sections.filter(section => ids.includes(section.id) !== exclude);
}
