import { computed, Directive, input } from '@angular/core';
import { SeccionId } from '../../core/models/cv.model';
import { AtsSection, atsSections, CvContent, seccionesDe, sectionVisible } from '../../core/utils/cv-content';

@Directive()
export abstract class ModernLayout {
  readonly content = input.required<CvContent>();
  protected readonly sidebarIds: readonly SeccionId[] = [];
  protected get sidebar(): boolean { return this.sidebarIds.length > 0; }
  protected readonly timeline: boolean = false;
  protected readonly technical: boolean = false;

  private readonly sections = computed(() => atsSections(this.content()).filter(sectionVisible));
  protected readonly mainSections = computed(() => seccionesDe(this.sections(), this.sidebarIds, true));
  protected readonly sidebarSections = computed(() => seccionesDe(this.sections(), this.sidebarIds));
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
