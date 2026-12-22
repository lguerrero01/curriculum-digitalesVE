import { IdiomaPlantilla, SeccionId, seccionLabels } from './cv.model';

export const titulosSeccion: Record<IdiomaPlantilla, Record<SeccionId, string>> = {
  es: seccionLabels,
  en: {
    perfil: 'Professional Profile', objetivo: 'Career Objective', habilidades: 'Technical Skills', aptitudes: 'Professional Skills',
    experiencia: 'Work Experience', formacion: 'Education', cursos: 'Courses and Certifications', idiomas: 'Languages',
    adicional: 'Additional Information', referencias: 'References',
  },
  it: {
    perfil: 'Profilo professionale', objetivo: 'Obiettivo professionale', habilidades: 'Competenze tecniche', aptitudes: 'Competenze professionali',
    experiencia: 'Esperienza lavorativa', formacion: 'Istruzione e formazione', cursos: 'Corsi e certificazioni', idiomas: 'Lingue',
    adicional: 'Informazioni aggiuntive', referencias: 'Referenze',
  },
  pt: {
    perfil: 'Perfil profissional', objetivo: 'Objetivo profissional', habilidades: 'Habilidades técnicas', aptitudes: 'Competências profissionais',
    experiencia: 'Experiência profissional', formacion: 'Formação acadêmica', cursos: 'Cursos e certificações', idiomas: 'Idiomas',
    adicional: 'Informações adicionais', referencias: 'Referências',
  },
  fr: {
    perfil: 'Profil professionnel', objetivo: 'Objectif professionnel', habilidades: 'Compétences techniques', aptitudes: 'Compétences professionnelles',
    experiencia: 'Expérience professionnelle', formacion: 'Formation', cursos: 'Cours et certifications', idiomas: 'Langues',
    adicional: 'Informations complémentaires', referencias: 'Références',
  },
};

/** Títulos breves para las plantillas con columnas angostas. */
export const titulosCortos: Record<IdiomaPlantilla, Partial<Record<SeccionId, string>>> = {
  es: { habilidades: 'Habilidades', aptitudes: 'Aptitudes', cursos: 'Cursos realizados' },
  en: { habilidades: 'Skills', aptitudes: 'Strengths', cursos: 'Courses' },
  it: { habilidades: 'Competenze', aptitudes: 'Attitudini', cursos: 'Corsi svolti' },
  pt: { habilidades: 'Habilidades', aptitudes: 'Competências', cursos: 'Cursos realizados' },
  fr: { habilidades: 'Compétences', aptitudes: 'Atouts', cursos: 'Cours suivis' },
};
