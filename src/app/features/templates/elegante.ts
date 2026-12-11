import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { ContactList } from '../../shared/contact-list/contact-list';
import { CvSection } from './cv-section';
import { ModernLayout } from './modern-layout';

@Component({
  selector: 'app-elegante',
  imports: [CvSection, NgTemplateOutlet, ContactList],
  templateUrl: './modern-layout.html',
  styleUrls: ['./modern-layout.scss', './elegante.scss'],
})
export class Elegante extends ModernLayout {
}
