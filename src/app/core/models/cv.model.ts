import { richEntries, sanitizeRich } from '../utils/rich-text';
import { lines } from '../utils/text';

export const plantillas = ['ejecutiva', 'harvard', 'harvard-sin-foto', 'ats'] as const;
export type Plantilla = typeof plantillas[number];

export const plantillaLabels: Record<Plantilla, string> = {
  ejecutiva: 'Ejecutiva',
  harvard: 'Harvard con foto',
  'harvard-sin-foto': 'Harvard sin foto',
  ats: 'Modo ATS Estricto (1 columna)',
};
export const SKILL_TARGET = 8;

export const richFields = [
  'perfil', 'objetivo', 'experiencias[].resumen', 'habilidadesTecnicas', 'aptitudes', 'adicional.contenido',
] as const;

export interface CvModel {
  personal: { nombre: string; cargo: string; email: string; telefono: string; ubicacion: string; linkedin: string; foto: string };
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
  adicional: { titulo: string; contenido: string };
}

export const experienciaVacia = { empresa: '', cargo: '', fechas: '', ubicacion: '', resumen: '' };
export const formacionVacia = { institucion: '', titulo: '', fechas: '' };
export const cursoVacio = { nombre: '', entidad: '', fecha: '' };
export const referenciaVacia = { nombre: '', relacion: '', empresa: '', telefono: '', email: '' };
export type Referencia = typeof referenciaVacia;

export function createEmptyCv(): CvModel {
  return {
    personal: { nombre: '', cargo: '', email: '', telefono: '', ubicacion: '', linkedin: '', foto: '' },
    perfil: '', objetivo: '', habilidadesTecnicas: '', aptitudes: '',
    experiencias: [], formacion: [], cursos: [], referencias: [], idiomas: [],
    plantilla: 'ejecutiva', adicional: { titulo: '', contenido: '' },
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
  const personal = row(defaults.personal, data['personal']);
  if (personal.foto && !imageDataUrl.test(personal.foto)) throw new Error('La fotografía debe ser una imagen válida en formato data URL.');
  const plantilla = (data['plantilla'] ?? defaults.plantilla) as Plantilla;
  if (!plantillas.includes(plantilla)) throw new Error('La plantilla indicada no existe.');
  const adicionalData = object(data['adicional'] ?? {});
  const adicional = row(defaults.adicional, adicionalData);
  const referencias = data['referencias'] === undefined
    ? migrarReferencias(string(adicionalData['referencias']))
    : array(data['referencias']).map(value => row(referenciaVacia, value));
  return {
    personal, plantilla, perfil: rich(data['perfil']), objetivo: rich(data['objetivo']),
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
