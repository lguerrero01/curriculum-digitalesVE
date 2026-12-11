import { sanitizeRich } from '../utils/rich-text';

export const plantillas = ['ejecutiva', 'harvard', 'harvard-sin-foto', 'ats'] as const;
export type Plantilla = typeof plantillas[number];

export const plantillaLabels: Record<Plantilla, string> = {
  ejecutiva: 'Ejecutiva',
  harvard: 'Harvard con foto',
  'harvard-sin-foto': 'Harvard sin foto',
  ats: 'Modo ATS Estricto (1 columna)',
};
export const SKILL_SLOTS = 8;

export interface CvModel {
  personal: { nombre: string; cargo: string; email: string; telefono: string; ubicacion: string; linkedin: string; foto: string };
  perfil: string;
  objetivo: string;
  habilidadesTecnicas: string[];
  aptitudes: string[];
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
    perfil: '', objetivo: '', habilidadesTecnicas: Array<string>(SKILL_SLOTS).fill(''),
    aptitudes: Array<string>(SKILL_SLOTS).fill(''), experiencias: [], formacion: [], cursos: [], referencias: [], idiomas: [],
    plantilla: 'ejecutiva', adicional: { titulo: '', contenido: '' },
  };
}

export const imageDataUrl = /^data:image\/(png|jpe?g|webp);base64,/i;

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
  function skillSlots(value: unknown): string[] {
    const entries = array(value).map(entry => sanitizeRich(string(entry), true));
    if (entries.length > SKILL_SLOTS) throw new Error(`Se permiten hasta ${SKILL_SLOTS} habilidades y ${SKILL_SLOTS} aptitudes.`);
    return Array.from({ length: SKILL_SLOTS }, (_, index) => entries[index] ?? '');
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
    ? string(adicionalData['referencias']).split(/\r?\n/).map(line => line.trim()).filter(Boolean).map(line => {
      const [nombre, relacion = '', ...contacto] = line.split('|').map(part => part.trim());
      const dato = contacto.join(' | ');
      const esEmail = contacto[0]?.includes('@');
      return { ...referenciaVacia, nombre, relacion, telefono: esEmail ? '' : dato, email: esEmail ? dato : '' };
    })
    : array(data['referencias']).map(value => row(referenciaVacia, value));
  return {
    personal, plantilla, perfil: sanitizeRich(string(data['perfil'])), objetivo: sanitizeRich(string(data['objetivo'])),
    habilidadesTecnicas: skillSlots(data['habilidadesTecnicas']), aptitudes: skillSlots(data['aptitudes']),
    experiencias: array(data['experiencias']).map(value => {
      const experiencia = row(experienciaVacia, value);
      return { ...experiencia, resumen: sanitizeRich(experiencia.resumen) };
    }),
    formacion: array(data['formacion']).map(value => row(formacionVacia, value)),
    cursos: array(data['cursos']).map(value => row(cursoVacio, value)),
    referencias,
    idiomas: array(data['idiomas']).map(string),
    adicional: { ...adicional, contenido: sanitizeRich(adicional.contenido) },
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
