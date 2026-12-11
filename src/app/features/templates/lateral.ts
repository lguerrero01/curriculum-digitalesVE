import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { SeccionId } from '../../core/models/cv.model';
import { CvSection } from './cv-section';
import { ModernLayout } from './modern-layout';

@Component({
  selector: 'app-lateral',
  imports: [CvSection, NgTemplateOutlet],
  templateUrl: './modern-layout.html',
  styleUrls: ['./modern-layout.scss', './lateral.scss'],
})
export class Lateral extends ModernLayout {
  protected override readonly sidebarIds: readonly SeccionId[] = ['habilidades', 'aptitudes', 'idiomas', 'cursos'];
}
