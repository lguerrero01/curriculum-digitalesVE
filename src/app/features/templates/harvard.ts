import { Component, computed, input } from '@angular/core';
import { CvContent } from '../../core/utils/cv-content';
import { CvSection } from './cv-section';

const firstPageJobLimit = 3;

@Component({
  selector: 'app-harvard-layout',
  imports: [CvSection],
  templateUrl: './harvard.html',
  styleUrl: './harvard.scss',
})
export class HarvardLayout {
  readonly content = input.required<CvContent>();
  readonly withPhoto = input.required<boolean>();
  protected readonly firstPageJobs = computed(() => this.content().experiencias.slice(0, firstPageJobLimit));
  protected readonly laterJobs = computed(() => this.content().experiencias.slice(firstPageJobLimit));
}
