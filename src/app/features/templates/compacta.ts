import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CvSection } from './cv-section';
import { ModernLayout } from './modern-layout';

@Component({
  selector: 'app-compacta',
  imports: [CvSection, NgTemplateOutlet],
  templateUrl: './modern-layout.html',
  styleUrls: ['./modern-layout.scss', './compacta.scss'],
})
export class Compacta extends ModernLayout {
  protected override readonly technical = true;
}
