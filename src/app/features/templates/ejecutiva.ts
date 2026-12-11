import { Component, input } from '@angular/core';
import { CvContent } from '../../core/utils/cv-content';
import { CvSection } from './cv-section';

@Component({
  selector: 'app-ejecutiva',
  imports: [CvSection],
  template: `
    @let cv = content();
    <article class="cv page">
      <aside>
        @if (cv.foto) { <div class="photo-wrap"><img [src]="cv.foto" alt="Fotografía profesional"></div> }
        @for (contact of cv.contacto; track $index) { <p class="contact">{{ contact }}</p> }
        <app-cv-section heading="Formación académica" [entries]="cv.formacion" bullets />
        <app-cv-section heading="Cursos realizados" [entries]="cv.cursos" bullets />
        <app-cv-section heading="Habilidades" [entries]="cv.habilidades" bullets />
        <app-cv-section heading="Aptitudes" [entries]="cv.aptitudes" bullets />
        <app-cv-section heading="Idiomas" [entries]="cv.idiomas" bullets />
      </aside>
      <div class="main">
        @if (cv.nombre) { <h1>{{ cv.nombre }}</h1> }
        @if (cv.cargo) { <p class="headline">{{ cv.cargo }}</p> }
        <app-cv-section class="profile" [entries]="cv.perfil ? [cv.perfil] : []" />
        <app-cv-section heading="Experiencia laboral" [jobs]="cv.experiencias" />
        <app-cv-section heading="Objetivo profesional" [entries]="cv.objetivo ? [cv.objetivo] : []" />
        <app-cv-section [heading]="cv.adicionalTitulo" [entries]="cv.adicional ? [cv.adicional] : []" [visible]="cv.adicionalVisible" />
        <app-cv-section heading="Referencias" [entries]="cv.referencias" bullets />
      </div>
    </article>
  `,
  styleUrl: './ejecutiva.scss',
})
export class Ejecutiva {
  readonly content = input.required<CvContent>();
}
