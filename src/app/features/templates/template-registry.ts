import type { Type } from '@angular/core';
import { CvModel, Plantilla, SeccionId, seccionLabels } from '../../core/models/cv.model';
import { Ats } from './ats';
import { Ejecutiva } from './ejecutiva';
import { HarvardLayout } from './harvard';
import { ModernLayout } from './modern-layout';

export type ModernVariant = 'moderna' | 'lateral' | 'timeline' | 'elegante' | 'compacta' | 'suiza' | 'monograma';

export interface TemplateSpec {
  id: Plantilla;
  label: string;
  grupo: 'clasicas' | 'modernas';
  component: Type<unknown>;
  inputs?: { variant: ModernVariant; contactLayout: 'inline' | 'column' };
  accentDefault: string;
  zonas: Record<'main' | 'sidebar', SeccionId[]>;
  /** Secciones con título breve o sin título; el resto usa el título completo. */
  headings?: Partial<Record<SeccionId, 'corto' | 'oculto'>>;
  skillsDisplay: 'bullets' | 'tags' | 'columns';
  jobsDisplay: 'list' | 'timeline';
  photoSlot: 'header' | 'sidebar' | 'none';
  referencesBulleted?: boolean;
}

const allSections = Object.keys(seccionLabels) as SeccionId[];
const singleColumn = { main: allSections, sidebar: [] };
const shortSkillHeadings = { habilidades: 'corto', aptitudes: 'corto' } as const;
const harvard: Omit<TemplateSpec, 'id' | 'label'> = {
  grupo: 'clasicas', component: HarvardLayout, accentDefault: '#174f78',
  zonas: singleColumn,
  headings: { perfil: 'oculto', ...shortSkillHeadings },
  skillsDisplay: 'columns', jobsDisplay: 'list', photoSlot: 'header',
};

const ejecutivaSidebar: SeccionId[] = ['formacion', 'cursos', 'habilidades', 'aptitudes', 'idiomas'];
const lateralSidebar: SeccionId[] = ['habilidades', 'aptitudes', 'idiomas', 'cursos'];

const modern: Pick<TemplateSpec, 'grupo' | 'component' | 'zonas' | 'skillsDisplay' | 'jobsDisplay' | 'photoSlot'> = {
  grupo: 'modernas', component: ModernLayout, zonas: singleColumn,
  skillsDisplay: 'tags', jobsDisplay: 'list', photoSlot: 'none',
};

export const templateRegistry: Record<Plantilla, TemplateSpec> = {
  ejecutiva: {
    id: 'ejecutiva', label: 'Ejecutiva', grupo: 'clasicas', component: Ejecutiva, accentDefault: '#075487',
    zonas: { ...singleColumn, main: allSections.filter(id => !ejecutivaSidebar.includes(id)), sidebar: ejecutivaSidebar },
    headings: { perfil: 'oculto', cursos: 'corto', ...shortSkillHeadings },
    skillsDisplay: 'bullets', jobsDisplay: 'list', photoSlot: 'sidebar', referencesBulleted: true,
  },
  harvard: { ...harvard, id: 'harvard', label: 'Harvard con foto' },
  'harvard-sin-foto': {
    ...harvard, id: 'harvard-sin-foto', label: 'Harvard sin foto', photoSlot: 'none', referencesBulleted: true,
  },
  ats: {
    id: 'ats', label: 'Modo ATS Estricto (1 columna)', grupo: 'clasicas', component: Ats, accentDefault: '#202020',
    zonas: singleColumn, skillsDisplay: 'columns', jobsDisplay: 'list', photoSlot: 'none',
  },
  moderna: {
    ...modern, id: 'moderna', label: 'Moderna Minimal', inputs: { variant: 'moderna', contactLayout: 'inline' }, accentDefault: '#2563EB',
  },
  lateral: {
    ...modern, id: 'lateral', label: 'Lateral Clara', inputs: { variant: 'lateral', contactLayout: 'column' },
    accentDefault: '#0F766E', photoSlot: 'sidebar',
    zonas: { ...singleColumn, main: allSections.filter(id => !lateralSidebar.includes(id)), sidebar: lateralSidebar },
  },
  timeline: {
    ...modern, id: 'timeline', label: 'Trayectoria', inputs: { variant: 'timeline', contactLayout: 'inline' }, accentDefault: '#F59E0B',
    jobsDisplay: 'timeline', photoSlot: 'header',
  },
  elegante: {
    ...modern, id: 'elegante', label: 'Elegante Serif', inputs: { variant: 'elegante', contactLayout: 'inline' }, accentDefault: '#B08D57',
  },
  compacta: {
    ...modern, id: 'compacta', label: 'Compacta Tech', inputs: { variant: 'compacta', contactLayout: 'column' },
    accentDefault: '#7C3AED',
  },
  suiza: {
    ...modern, id: 'suiza', label: 'Suiza (grilla)', inputs: { variant: 'suiza', contactLayout: 'inline' },
    accentDefault: '#DC2626', skillsDisplay: 'columns', headings: shortSkillHeadings,
  },
  monograma: {
    ...modern, id: 'monograma', label: 'Monograma', inputs: { variant: 'monograma', contactLayout: 'column' },
    accentDefault: '#0E7490', photoSlot: 'header', headings: shortSkillHeadings,
    zonas: { main: allSections.filter(id => !lateralSidebar.includes(id)), sidebar: lateralSidebar },
  },
};

/** Color del CV: el elegido o, si no hay, el propio de la plantilla. */
export function accentFor(cv: CvModel): string {
  return cv.colorPrincipal || templateRegistry[cv.plantilla].accentDefault;
}
