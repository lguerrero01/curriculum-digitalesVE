import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CvSection } from './cv-section';
import { ModernLayout } from './modern-layout';

@Component({
  selector: 'app-timeline',
  imports: [CvSection, NgTemplateOutlet],
  templateUrl: './modern-layout.html',
  styleUrls: ['./modern-layout.scss', './timeline.scss'],
})
export class Timeline extends ModernLayout {
  protected override readonly timeline = true;
}
