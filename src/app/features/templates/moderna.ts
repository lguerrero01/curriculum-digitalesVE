import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { CvSection } from './cv-section';
import { ModernLayout } from './modern-layout';

@Component({
  selector: 'app-moderna',
  imports: [CvSection, NgTemplateOutlet],
  templateUrl: './modern-layout.html',
  styleUrls: ['./modern-layout.scss', './moderna.scss'],
})
export class Moderna extends ModernLayout {
}
