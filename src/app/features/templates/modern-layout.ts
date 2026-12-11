import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { CvContent } from '../../core/utils/cv-content';
import { initials } from '../../core/utils/initials';
import { ContactList } from '../../shared/contact-list/contact-list';
import { CvSection } from './cv-section';
import { layoutSections } from './layout-sections';
import type { ModernVariant, TemplateSpec } from './template-registry';

@Component({
  selector: 'app-modern-layout',
  imports: [CvSection, NgTemplateOutlet, ContactList],
  host: { '[class]': 'variant()' },
  templateUrl: './modern-layout.html',
  styleUrls: [
    './modern-layout.scss', './moderna.scss', './lateral.scss',
    './timeline.scss', './elegante.scss', './compacta.scss',
    './suiza.scss', './monograma.scss',
  ],
})
export class ModernLayout {
  readonly content = input.required<CvContent>();
  readonly spec = input.required<TemplateSpec>();
  readonly variant = input.required<ModernVariant>();
  readonly contactLayout = input<'inline' | 'column'>('inline');

  protected readonly sections = computed(() => layoutSections(this.content(), this.spec()));
  protected readonly monogram = computed(() => initials(this.content().nombre));
}
