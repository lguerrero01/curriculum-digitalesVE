import { computed } from '@angular/core';
import { CvModel, SeccionId, Alineacion } from '../models/cv.model';
import { titulosSeccion } from '../models/titulos-seccion';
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

export function cvContent(model: () => CvModel) {
  const field = <K extends keyof CvModel>(key: K) => computed(() => model()[key]);
  const personal = field('personal');
  const contacto = computed(() => datosContacto(personal()));
  const perfil = field('perfil');
  const objetivo = field('objetivo');
  const perfilRich = computed(() => rich(perfil()));
  const objetivoRich = computed(() => rich(objetivo()));
  const trabajos = field('experiencias');
  const experiencias = computed(() => trabajos().map(job => ({
    empresa: job.empresa.trim(),
    cargo: nonempty([job.cargo, job.ubicacion]).join(' | '),
    fechas: job.fechas.trim(),
    resumen: rich(job.resumen),
  })).filter(job => Object.values(job).some(Boolean)));
  const estudios = field('formacion');
  const formacion = computed(() => estudios().map(item => ({
    empresa: item.titulo.trim(), cargo: item.institucion.trim(), fechas: item.fechas.trim(), resumen: '',
  })).filter(item => Object.values(item).some(Boolean)));
  const listaCursos = field('cursos');
  const cursos = computed(() => plainEntries(listaCursos().map(item => nonempty([item.nombre, item.entidad, item.fecha]).join(' | '))));
  const habilidadesTecnicas = field('habilidadesTecnicas');
  const habilidades = computed(() => skillEntries(habilidadesTecnicas()));
  const aptitudesProfesionales = field('aptitudes');
  const aptitudes = computed(() => skillEntries(aptitudesProfesionales()));
  const listaIdiomas = field('idiomas');
  const idiomas = computed(() => plainEntries(listaIdiomas()));
  const informacionAdicional = field('adicional');
  const adicional = computed(() => {
    const { titulo, contenido } = informacionAdicional();
    const heading = titulo.trim();
    const html = rich(contenido);
    return {
      adicionalTitulo: heading,
      adicional: html,
      adicionalVisible: Boolean(heading || html),
    };
  });
  const listaReferencias = field('referencias');
  const referencias = computed(() => plainEntries(listaReferencias().map(item => {
    const detalle = nonempty([item.relacion, item.empresa]).join(', ');
    const identidad = nonempty([item.nombre, detalle]).join(' — ');
    return nonempty([identidad, item.telefono, item.email]).join(' | ');
  })));
  const formacionEntries = computed(() => plainEntries(formacion().map(item =>
    nonempty([item.empresa, item.cargo, item.fechas]).join(' | '))));

  return computed(() => {
    const { ordenSecciones, idiomaPlantilla, mostrarIconos, alineacionSecciones } = model();
    const { nombre, cargo, foto } = personal();
    return {
      ordenSecciones, idiomaPlantilla, alineacionSecciones, nombre: nombre.trim(), cargo: cargo.trim(), foto, mostrarIconos,
      contacto: contacto(), perfil: perfilRich(), objetivo: objetivoRich(), experiencias: experiencias(),
      formacion: formacionEntries(), formacionJobs: formacion(), cursos: cursos(),
      habilidades: habilidades(), aptitudes: aptitudes(), idiomas: idiomas(),
      ...adicional(), referencias: referencias(),
    };
  });
}

export type CvContent = ReturnType<ReturnType<typeof cvContent>>;
export interface AtsSection {
  id: SeccionId;
  heading: string;
  entries?: string[];
  jobs?: CvContent['experiencias'];
  bullets: boolean;
  kind?: 'skills';
  visible?: boolean;
  /** Alineación propia de la sección; sin valor usa la general. */
  align?: Alineacion;
}

export function sectionVisible(section: Pick<AtsSection, 'visible' | 'entries' | 'jobs'>): boolean {
  return Boolean(section.visible || section.entries?.length || section.jobs?.length);
}

export function atsSections(cv: CvContent): AtsSection[] {
  const titulos = titulosSeccion[cv.idiomaPlantilla];
  const sections: Record<SeccionId, Omit<AtsSection, 'id' | 'heading'> & { heading?: string }> = {
    perfil: { entries: cv.perfil ? [cv.perfil] : [], bullets: false },
    objetivo: { entries: cv.objetivo ? [cv.objetivo] : [], bullets: false },
    habilidades: { entries: cv.habilidades, bullets: true, kind: 'skills' },
    aptitudes: { entries: cv.aptitudes, bullets: true, kind: 'skills' },
    experiencia: { jobs: cv.experiencias, bullets: false },
    formacion: { entries: cv.formacion, jobs: cv.formacionJobs, bullets: true },
    cursos: { entries: cv.cursos, bullets: true },
    idiomas: { entries: cv.idiomas, bullets: true },
    adicional: { heading: cv.adicionalTitulo || titulos.adicional, entries: cv.adicional ? [cv.adicional] : [], bullets: false, visible: cv.adicionalVisible },
    referencias: { entries: cv.referencias, bullets: false },
  };
  const align = (id: SeccionId) => (cv.alineacionSecciones as Partial<Record<SeccionId, Alineacion | ''>>)[id] || undefined;
  return cv.ordenSecciones.map(id => ({ id, heading: titulos[id], align: align(id), ...sections[id] }));
}
