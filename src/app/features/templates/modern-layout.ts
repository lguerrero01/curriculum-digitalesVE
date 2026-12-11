import { computed, Directive, input } from '@angular/core';
import { AtsSection, atsSections, CvContent, sectionVisible } from '../../core/utils/cv-content';

const sidebarIds = new Set<AtsSection['id']>(['habilidades', 'aptitudes', 'idiomas', 'cursos']);

@Directive()
export abstract class ModernLayout {
  readonly content = input.required<CvContent>();
  protected readonly sidebar: boolean = false;
  protected readonly timeline: boolean = false;
  protected readonly technical: boolean = false;

  private readonly sections = computed(() => atsSections(this.content()).filter(sectionVisible));
  protected readonly mainSections = computed(() => this.sections().filter(section => !this.sidebar || !sidebarIds.has(section.id)));
  protected readonly sidebarSections = computed(() => this.sections().filter(section => sidebarIds.has(section.id)));
  protected readonly linkedinUrl = computed(() => {
    const value = this.content().linkedin;
    return /^https?:\/\//i.test(value) ? value
      : /^(?:[\w-]+\.)?linkedin\.com\//i.test(value) ? 'https://' + value : null;
  });

  protected renderSection(section: AtsSection): AtsSection {
    return this.timeline && section.id === 'formacion'
      ? { ...section, entries: [], jobs: this.content().formacionCronologica }
      : section;
  }

  protected hasTags(section: AtsSection): boolean {
    return ((this.sidebar || this.technical) && section.id === 'habilidades')
      || (this.sidebar && section.id === 'aptitudes');
  }
}
