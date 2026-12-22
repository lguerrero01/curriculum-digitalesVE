import { richEntries, sanitizeRich } from '../utils/rich-text';
import { lines } from '../utils/text';

import { normalizeAccent } from '../utils/color';

export const plantillas = ['ejecutiva', 'harvard', 'harvard-sin-foto', 'ats', 'moderna', 'lateral', 'timeline', 'elegante', 'compacta', 'suiza', 'monograma'] as const;
export type Plantilla = typeof plantillas[number];

export const SKILL_TARGET = 8;

export const alineaciones = {
  justificado: 'Justificado (última línea a la izquierda)',
  izquierda: 'Alineado a la izquierda',
  centrado: 'Centrado',
  derecha: 'Alineado a la derecha',
} as const;
export type Alineacion = keyof typeof alineaciones;
/** Secciones con alineación propia; '' = igual que la alineación general. */
export const seccionesAlineables = ['habilidades', 'aptitudes', 'formacion'] as const;
export type AlineacionSecciones = Record<typeof seccionesAlineables[number], Alineacion | ''>;
const esAlineacion = (value: unknown): value is Alineacion => Object.hasOwn(alineaciones, String(value));

/** Idiomas de los títulos de la plantilla. Los datos que escribe la persona no se traducen. */
export const idiomasPlantilla = {
  es: 'Español',
  en: 'Inglés',
  it: 'Italiano',
  pt: 'Portugués',
  fr: 'Francés',
} as const;
export type IdiomaPlantilla = keyof typeof idiomasPlantilla;
const esIdiomaPlantilla = (value: unknown): value is IdiomaPlantilla => Object.hasOwn(idiomasPlantilla, String(value));

export const seccionLabels = {
  perfil: 'Perfil profesional',
  objetivo: 'Objetivo profesional',
  habilidades: 'Habilidades técnicas',
  aptitudes: 'Aptitudes profesionales',
  experiencia: 'Experiencia laboral',
  formacion: 'Formación académica',
  cursos: 'Cursos y certificaciones',
  idiomas: 'Idiomas',
  adicional: 'Información adicional',
  referencias: 'Referencias',
} as const;
export type SeccionId = keyof typeof seccionLabels;
const ordenPredeterminado = Object.keys(seccionLabels) as SeccionId[];

function parseOrdenSecciones(value: unknown): SeccionId[] {
  const valid = Array.isArray(value)
    ? value.filter((id): id is SeccionId => typeof id === 'string' && Object.hasOwn(seccionLabels, id))
    : [];
  return [...new Set([...valid, ...ordenPredeterminado])];
}

export const richFields = [
  'perfil', 'objetivo', 'experiencias[].resumen', 'habilidadesTecnicas', 'aptitudes', 'adicional.contenido',
] as const;

export type FotoForma = 'circulo' | 'rectangulo';

const personalTextDefaults = {
  nombre: '', cargo: '', email: '', telefono: '', ubicacion: '', linkedin: '',
  sitioWeb: '', github: '', instagram: '', x: '', behance: '', foto: '',
};

export interface CvModel {
  ordenSecciones: SeccionId[];
  personal: typeof personalTextDefaults & { fotoForma: FotoForma };
  perfil: string;
  objetivo: string;
  habilidadesTecnicas: string;
  aptitudes: string;
  experiencias: { empresa: string; cargo: string; fechas: string; ubicacion: string; resumen: string }[];
  formacion: { institucion: string; titulo: string; fechas: string }[];
  cursos: { nombre: string; entidad: string; fecha: string }[];
  referencias: Referencia[];
  idiomas: string[];
  plantilla: Plantilla;
  /** Idioma de los títulos de sección; el contenido queda como se escribió. */
  idiomaPlantilla: IdiomaPlantilla;
  colorPrincipal: string;
  mostrarIconos: boolean;
  alineacion: Alineacion;
  alineacionSecciones: AlineacionSecciones;
  adicional: { titulo: string; contenido: string };
}

export const experienciaVacia = { empresa: '', cargo: '', fechas: '', ubicacion: '', resumen: '' };
export const formacionVacia = { institucion: '', titulo: '', fechas: '' };
export const cursoVacio = { nombre: '', entidad: '', fecha: '' };
export const referenciaVacia = { nombre: '', relacion: '', empresa: '', telefono: '', email: '' };
export type Referencia = typeof referenciaVacia;

export function createEmptyCv(): CvModel {
  return {
    ordenSecciones: [...ordenPredeterminado],
    personal: { ...personalTextDefaults, fotoForma: 'rectangulo' },
    perfil: '', objetivo: '', habilidadesTecnicas: '', aptitudes: '',
    experiencias: [], formacion: [], cursos: [], referencias: [], idiomas: [],
    plantilla: 'ejecutiva', idiomaPlantilla: 'es', colorPrincipal: '', mostrarIconos: true, alineacion: 'justificado',
    alineacionSecciones: { habilidades: '', aptitudes: '', formacion: '' }, adicional: { titulo: '', contenido: '' },
  };
}

export const imageDataUrl = /^data:image\/(png|jpe?g|webp);base64,/i;

function migrarReferencias(text: string): Referencia[] {
  return lines(text).map(line => {
    const [nombre, relacion = '', ...contacto] = line.split('|').map(part => part.trim());
    const dato = contacto.join(' | ');
    const esEmail = contacto[0]?.includes('@');
    return { ...referenciaVacia, nombre, relacion, telefono: esEmail ? '' : dato, email: esEmail ? dato : '' };
  });
}

export function parseCv(value: unknown): CvModel {
  function object(value: unknown): Record<string, unknown> {
    if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Se esperaba un objeto de currículum.');
    return value as Record<string, unknown>;
  }
  function string(value: unknown): string {
    if (value === undefined) return '';
    if (typeof value !== 'string') throw new Error('Los campos de texto deben contener cadenas.');
    return value;
  }
  function array(value: unknown): unknown[] {
    if (value === undefined) return [];
    if (!Array.isArray(value)) throw new Error('Los campos de lista deben contener arreglos.');
    return value;
  }
  function row<T extends Record<string, string>>(shape: T, value: unknown): T {
    const data = object(value ?? {});
    return Object.fromEntries(Object.keys(shape).map(key => [key, string(data[key])])) as T;
  }
  function rich(value: unknown): string {
    return sanitizeRich(string(value));
  }
  function skillList(value: unknown): string {
    if (!Array.isArray(value)) return rich(value);
    const entries = value.map(entry => richEntries(rich(entry)).join('<br>')).filter(Boolean);
    return entries.length ? '<ul>' + entries.map(entry => '<li>' + entry + '</li>').join('') + '</ul>' : '';
  }
  const data = object(value);
  if (!data['personal']) throw new Error('Falta la sección personal del currículum.');
  const defaults = createEmptyCv();
  const { fotoForma, ...personalData } = object(data['personal']);
  const personal = {
    ...row(personalTextDefaults, personalData),
    fotoForma: fotoForma === 'circulo' ? 'circulo' as const : defaults.personal.fotoForma,
  };
  if (personal.foto && !imageDataUrl.test(personal.foto)) throw new Error('La fotografía debe ser una imagen válida en formato data URL.');
  const plantilla = (data['plantilla'] ?? defaults.plantilla) as Plantilla;
  if (!plantillas.includes(plantilla)) throw new Error('La plantilla indicada no existe.');
  const mostrarIconos = data['mostrarIconos'] === undefined ? defaults.mostrarIconos : data['mostrarIconos'];
  if (typeof mostrarIconos !== 'boolean') throw new Error('Mostrar iconos debe ser un valor booleano.');
  const adicionalData = object(data['adicional'] ?? {});
  const adicional = row(defaults.adicional, adicionalData);
  const referencias = data['referencias'] === undefined
    ? migrarReferencias(string(adicionalData['referencias']))
    : array(data['referencias']).map(value => row(referenciaVacia, value));
  return {
    personal, plantilla, mostrarIconos, colorPrincipal: normalizeAccent(data['colorPrincipal']),
    idiomaPlantilla: esIdiomaPlantilla(data['idiomaPlantilla']) ? data['idiomaPlantilla'] : defaults.idiomaPlantilla,
    alineacion: esAlineacion(data['alineacion']) ? data['alineacion'] : defaults.alineacion,
    alineacionSecciones: Object.fromEntries(seccionesAlineables.map(id => {
      const value = object(data['alineacionSecciones'] ?? {})[id];
      return [id, esAlineacion(value) ? value : ''];
    })) as AlineacionSecciones,
    ordenSecciones: parseOrdenSecciones(data['ordenSecciones']),
    perfil: rich(data['perfil']), objetivo: rich(data['objetivo']),
    habilidadesTecnicas: skillList(data['habilidadesTecnicas']), aptitudes: skillList(data['aptitudes']),
    experiencias: array(data['experiencias']).map(value => {
      const experiencia = row(experienciaVacia, value);
      return { ...experiencia, resumen: rich(experiencia.resumen) };
    }),
    formacion: array(data['formacion']).map(value => row(formacionVacia, value)),
    cursos: array(data['cursos']).map(value => row(cursoVacio, value)),
    referencias,
    idiomas: array(data['idiomas']).map(string),
    adicional: { ...adicional, contenido: rich(adicional.contenido) },
  };
}
/** Con `base`, las claves ausentes del JSON conservan su valor actual (respuestas parciales de la IA). */
export function parseCvJson(text: string, base?: CvModel): CvModel {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('El texto no contiene un JSON válido.');
  }
  if (base && value && typeof value === 'object' && !Array.isArray(value)) {
    const patch = value as Partial<CvModel>;
    value = { ...base, ...patch, personal: { ...base.personal, ...patch.personal } };
  }
  return parseCv(value);
}
