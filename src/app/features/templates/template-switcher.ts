import { Component, computed, inject, Type } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';
import { Plantilla, plantillaLabels, plantillas } from '../../core/models/cv.model';
import { CvStore } from '../../core/services/cv-store.service';
import { cvContent } from '../../core/utils/cv-content';
import { Ejecutiva } from './ejecutiva';
import { HarvardLayout } from './harvard';
import { Ats } from './ats';
import { Moderna } from './moderna';
import { Lateral } from './lateral';
import { Timeline } from './timeline';
import { Elegante } from './elegante';
import { Compacta } from './compacta';

const components = {
  ejecutiva: Ejecutiva,
  harvard: HarvardLayout,
  'harvard-sin-foto': HarvardLayout,
  ats: Ats,
  moderna: Moderna,
  lateral: Lateral,
  timeline: Timeline,
  elegante: Elegante,
  compacta: Compacta,
} satisfies Record<Plantilla, unknown>;

export const templateRegistry = plantillas.map(id => ({ id, label: plantillaLabels[id], component: components[id] as Type<unknown> }));

@Component({
  selector: 'app-template-switcher',
  imports: [NgComponentOutlet],
  host: { '[style.--cv-accent]': 'store.cv().colorPrincipal || null' },
  styles: ':host { display: block; }',
  template: '<ng-container *ngComponentOutlet="selected().component; inputs: inputs()" />',
})
export class TemplateSwitcher {
  protected readonly store = inject(CvStore);
  protected readonly content = computed(() => cvContent(this.store.cv()));
  protected readonly selected = computed(() => templateRegistry.find(item => item.id === this.store.plantilla())!);
  protected readonly inputs = computed(() => {
    const content = this.content();
    const { id, component } = this.selected();
    return component === HarvardLayout ? { content, withPhoto: id === 'harvard' } : { content };
  });
}
