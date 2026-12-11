import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { SeccionId } from '../../core/models/cv.model';
import { ContactList } from '../../shared/contact-list/contact-list';
import { CvSection } from './cv-section';
import { ModernLayout } from './modern-layout';

@Component({
  selector: 'app-lateral',
  imports: [CvSection, NgTemplateOutlet, ContactList],
  templateUrl: './modern-layout.html',
  styleUrls: ['./modern-layout.scss', './lateral.scss'],
})
export class Lateral extends ModernLayout {
  protected override readonly contactLayout = 'column';
  protected override readonly sidebarIds: readonly SeccionId[] = ['habilidades', 'aptitudes', 'idiomas', 'cursos'];
}
