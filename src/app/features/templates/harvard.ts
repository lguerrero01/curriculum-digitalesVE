import { Component, computed, input } from '@angular/core';
import { CvContent } from '../../core/utils/cv-content';
import { ContactList } from '../../shared/contact-list/contact-list';
import { CvSection } from './cv-section';
import { layoutSections } from './layout-sections';
import type { TemplateSpec } from './template-registry';

@Component({
  selector: 'app-harvard-layout',
  imports: [CvSection, ContactList],
  templateUrl: './harvard.html',
  styleUrl: './harvard.scss',
})
export class HarvardLayout {
  readonly content = input.required<CvContent>();
  readonly spec = input.required<TemplateSpec>();
  protected readonly sections = computed(() => layoutSections(this.content(), this.spec()));
  protected readonly withPhoto = computed(() => this.spec().photoSlot === 'header');
}
