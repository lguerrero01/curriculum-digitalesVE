import { Component, computed, input } from '@angular/core';
import { SeccionId } from '../../core/models/cv.model';
import { atsSections, CvContent, seccionesDe, sectionVisible } from '../../core/utils/cv-content';
import { ContactList } from '../../shared/contact-list/contact-list';
import { CvSection } from './cv-section';

const firstPageJobLimit = 3;
const secondPageOnly: readonly SeccionId[] = ['objetivo', 'adicional', 'referencias'];
const secondPageIds: readonly SeccionId[] = ['experiencia', ...secondPageOnly];

@Component({
  selector: 'app-harvard-layout',
  imports: [CvSection, ContactList],
  templateUrl: './harvard.html',
  styleUrl: './harvard.scss',
})
export class HarvardLayout {
  readonly content = input.required<CvContent>();
  readonly withPhoto = input.required<boolean>();
  private readonly sections = computed(() => atsSections(this.content()));
  protected readonly firstPage = computed(() => seccionesDe(this.sections(), secondPageOnly, true).map(section => {
    switch (section.id) {
      case 'perfil': return { ...section, heading: '' };
      case 'habilidades': return { ...section, heading: 'Habilidades' };
      case 'aptitudes': return { ...section, heading: 'Aptitudes' };
      case 'experiencia': return { ...section, jobs: section.jobs?.slice(0, firstPageJobLimit) };
      default: return section;
    }
  }));
  protected readonly secondPage = computed(() => seccionesDe(this.sections(), secondPageIds).map(section => {
    switch (section.id) {
      case 'experiencia': return { ...section, heading: '', jobs: section.jobs?.slice(firstPageJobLimit) };
      case 'referencias': return { ...section, bullets: !this.withPhoto() };
      default: return section;
    }
  }));
  protected readonly showSecondPage = computed(() => this.secondPage().some(sectionVisible));
}
