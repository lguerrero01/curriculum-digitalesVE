import { AtsSection, atsSections, CvContent, sectionVisible } from '../../core/utils/cv-content';
import type { TemplateSpec } from './template-registry';

type LayoutSection = AtsSection & { skills: TemplateSpec['skillsDisplay'] | null };

export function layoutSections(content: CvContent, spec: TemplateSpec) {
  const sections: LayoutSection[] = atsSections(content).map(section => ({
    ...section,
    heading: spec.headings?.[section.id] ?? section.heading,
    bullets: section.bullets || (section.id === 'referencias' && !!spec.referencesBulleted),
    skills: section.kind === 'skills' ? spec.skillsDisplay : null,
  }));

  function inZone(zone: keyof TemplateSpec['zonas']): LayoutSection[] {
    return sections.filter(section => spec.zonas[zone].includes(section.id)).map(section => {
      if (section.id === 'formacion') {
        return spec.jobsDisplay === 'timeline' ? { ...section, entries: [] } : { ...section, jobs: [] };
      }
      if (section.id === 'experiencia' && spec.firstPageJobLimit !== undefined) {
        return zone === 'continuation'
          ? { ...section, heading: '', jobs: section.jobs?.slice(spec.firstPageJobLimit) }
          : { ...section, jobs: section.jobs?.slice(0, spec.firstPageJobLimit) };
      }
      return section;
    }).filter(sectionVisible);
  }

  return { main: inZone('main'), sidebar: inZone('sidebar'), continuation: inZone('continuation') };
}
