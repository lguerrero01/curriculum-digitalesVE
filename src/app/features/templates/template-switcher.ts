import { Component, computed, inject } from '@angular/core';
import { CvStore } from '../../core/services/cv-store.service';
import { cvContent } from '../../core/utils/cv-content';
import { Ejecutiva } from './ejecutiva';
import { HarvardLayout } from './harvard';
import { Ats } from './ats';

@Component({
  selector: 'app-template-switcher',
  imports: [Ejecutiva, HarvardLayout, Ats],
  template: `
    @let data = content();
    @switch (store.plantilla()) {
      @case ('ejecutiva') { <app-ejecutiva [content]="data" /> }
      @case ('harvard')
      @case ('harvard-sin-foto') { <app-harvard-layout [content]="data" [withPhoto]="store.plantilla() === 'harvard'" /> }
      @case ('ats') { <app-ats [content]="data" /> }
    }
  `,
})
export class TemplateSwitcher {
  protected readonly store = inject(CvStore);
  protected readonly content = computed(() => cvContent(this.store.cv()));
}