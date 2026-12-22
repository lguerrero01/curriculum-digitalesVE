import { AtsSection, atsSections, CvContent, sectionVisible } from '../../core/utils/cv-content';
import { titulosCortos } from '../../core/models/titulos-seccion';
import type { TemplateSpec } from './template-registry';

type LayoutSection = AtsSection & { skills: TemplateSpec['skillsDisplay'] | null };

export function layoutSections(content: CvContent, spec: TemplateSpec) {
  const cortos = titulosCortos[content.idiomaPlantilla];
  const titulo = ({ id, heading }: AtsSection) => {
    const modo = spec.headings?.[id];
    return modo === 'oculto' ? '' : modo === 'corto' ? cortos[id] ?? heading : heading;
  };
  const sections: LayoutSection[] = atsSections(content).map(section => ({
    ...section,
    heading: titulo(section),
    bullets: section.bullets || (section.id === 'referencias' && !!spec.referencesBulleted),
    skills: section.kind === 'skills' ? spec.skillsDisplay : null,
  }));

  function inZone(zone: keyof TemplateSpec['zonas']): LayoutSection[] {
    return sections.filter(section => spec.zonas[zone].includes(section.id)).map(section => {
      if (section.id === 'formacion') {
        return spec.jobsDisplay === 'timeline' ? { ...section, entries: [] } : { ...section, jobs: [] };
      }
      return section;
    }).filter(sectionVisible);
  }

  return { main: inZone('main'), sidebar: inZone('sidebar') };
}
