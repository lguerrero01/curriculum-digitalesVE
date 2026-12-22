import { templateRegistry } from '../../features/templates/template-registry';
import { layoutSections } from '../../features/templates/layout-sections';
import { cvContent } from '../utils/cv-content';
import { createEmptyCv, IdiomaPlantilla, parseCv, Plantilla } from './cv.model';

function titulos(idiomaPlantilla: IdiomaPlantilla, plantilla: Plantilla, titulo = ''): string[] {
  const cv = {
    ...createEmptyCv(), idiomaPlantilla, perfil: 'Vendedor', habilidadesTecnicas: '<ul><li>Excel</li></ul>',
    cursos: [{ nombre: 'Ventas', entidad: '', fecha: '' }], adicional: { titulo, contenido: 'Licencia' },
  };
  const { main, sidebar } = layoutSections(cvContent(() => cv)(), templateRegistry[plantilla]);
  return [...main, ...sidebar].map(section => section.heading);
}

describe('idioma de la plantilla', () => {
  it('traduce los títulos completos', () => {
    expect(titulos('en', 'ats')).toEqual(['Professional Profile', 'Technical Skills', 'Courses and Certifications', 'Additional Information']);
  });

  it('usa títulos breves y respeta los ocultos', () => {
    expect(titulos('fr', 'ejecutiva')).toEqual(['', 'Informations complémentaires', 'Compétences', 'Cours suivis']);
    expect(titulos('es', 'ejecutiva')).toEqual(['', 'Información adicional', 'Habilidades', 'Cursos realizados']);
  });

  it('no traduce el subtítulo escrito por la persona', () => {
    expect(titulos('it', 'ats', 'Otros datos')).toContain('Otros datos');
  });

  it('un CV anterior o con idioma desconocido queda en español', () => {
    const { idiomaPlantilla, ...anterior } = createEmptyCv();
    expect(parseCv(anterior).idiomaPlantilla).toBe('es');
    expect(parseCv({ ...anterior, idiomaPlantilla: 'xx' }).idiomaPlantilla).toBe('es');
    expect(parseCv({ ...anterior, idiomaPlantilla: 'pt' }).idiomaPlantilla).toBe('pt');
  });
});
