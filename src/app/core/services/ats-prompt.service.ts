import { Injectable } from '@angular/core';
import {
  createEmptyCv, cursoVacio, CvModel, experienciaVacia, formacionVacia, parseCvJson, referenciaVacia, richFields, SKILL_TARGET,
} from '../models/cv.model';

const htmlFields = richFields.join(', ');

const ATS_PROMPT = `Actúa como un especialista senior en currículums ATS internacionales. Con la información que te proporcionaré, crea un currículum premium de 91–100 puntos en tercera persona, sin perder ninguna información relevante. Debes entregar: Perfil profesional ejecutivo de 1 párrafos corto (60–90 palabras) Objetivo profesional ${SKILL_TARGET} habilidades técnicas optimizadas para ATS ${SKILL_TARGET} aptitudes profesionales de alto valor corporativo, Experiencia laboral con 1 resumen corto de la actividad laboral en un solo párrafo, redactado con verbos de acción y enfoque en logros en tercera persona en verbo ar como ejemplo Diseñar con (40–60 palabras) Formación académica Cursos y certificaciones. Requisitos obligatorios: * Formato *ATS limpio * Sin tablas ni columnas complejas * Redacción corporativa, moderna y orientada a resultados Uso de palabras clave estratégicas del cargo Corrección ortográfica y mejora de estilo profesional \\* Máximo 2 páginas Resultado listo para *PDF, LinkedIn, Indeed, Computrabajo y portales internacionales .
Optimiza la siguiente evaluación.
Datos de contacto 10 - 10
Estructura y secciones 15-15
Perfil profesional 10-10
Experiencia laboral 15-15
Formación y certificaciones 10-10
Habilidades y competencias 10-10
Palabras clave profesionales 10-10
Legibilidad y extensión 10-10`;

@Injectable({ providedIn: 'root' })
export class AtsPromptService {
  buildPrompt(cv: CvModel): string {
    const data = { ...cv, idiomaPlantilla: undefined, personal: { ...cv.personal, foto: '' } };
    return [
      ATS_PROMPT,
      `Devuelve únicamente un objeto JSON válido con las mismas claves, tipos y estructura que los datos de entrada. No uses Markdown. Conserva los hechos y datos de contacto sin inventar información. Deja vacío lo que no puedas inferir de los datos. Devuelve habilidadesTecnicas y aptitudes como cadenas HTML, cada una con una lista <ul> de exactamente ${SKILL_TARGET} elementos <li>. Usa <li></li> para las entradas sin datos. Deja personal.foto como cadena vacía.`,
      `Los campos ${htmlFields} pueden contener texto o HTML. Si devuelves HTML en esos campos, usa únicamente las etiquetas <p>, <br>, <strong>, <em>, <u>, <ul> y <li>, sin atributos.`,
      'Las referencias son datos de contacto. Conserva la lista referencias completa, en el mismo orden y con todos sus campos sin modificar.',
      'Conserva ordenSecciones exactamente como se recibió y mantén el orden de los ítems en todas las listas del currículum.',
      'DATOS DEL CURRÍCULUM',
      JSON.stringify(data, null, 2),
    ].join('\n\n');
  }

  parseAiResponse(text: string, current: CvModel): CvModel {
    const trimmed = text.trim();
    const json = /^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i.exec(trimmed)?.[1] ?? trimmed;
    const cv = parseCvJson(json, current);
    return {
      ...cv, personal: { ...cv.personal, foto: current.personal.foto, fotoForma: current.personal.fotoForma },
      plantilla: current.plantilla, idiomaPlantilla: current.idiomaPlantilla, colorPrincipal: current.colorPrincipal, ordenSecciones: current.ordenSecciones,
    };
  }

  /**
   * Prompt para pasar un CV en PDF a los campos del editor. Transcribe sin reescribir: para
   * optimizarlo después está el prompt ATS del editor. Sin texto (PDF escaneado), pide adjuntar el PDF.
   */
  buildExtractionPrompt(text: string): string {
    const { plantilla, idiomaPlantilla, colorPrincipal, mostrarIconos, alineacion, alineacionSecciones, ordenSecciones, ...fields } = createEmptyCv();
    const shape = {
      ...fields,
      personal: { ...fields.personal, foto: undefined, fotoForma: undefined },
      experiencias: [experienciaVacia], formacion: [formacionVacia], cursos: [cursoVacio], referencias: [referenciaVacia], idiomas: [''],
    };
    return [
      'Convierte el currículum de abajo en un objeto JSON con exactamente esta estructura. Transcribe fielmente: no inventes, no resumas y no reescribas; corrige solo errores evidentes de ortografía. Deja vacío lo que no aparezca.',
      'Pon cada empleo en experiencias (el más reciente primero), cada estudio en formacion, cada curso o certificación en cursos y cada idioma como texto en idiomas. Si el CV no trae referencias, deja referencias como lista vacía.',
      `habilidadesTecnicas y aptitudes van como HTML con una lista <ul> y un <li> por elemento. Los campos ${htmlFields} pueden llevar HTML usando solo <p>, <br>, <strong>, <em>, <u>, <ul> y <li>, sin atributos.`,
      'Devuelve únicamente el JSON, sin Markdown ni comentarios.',
      'ESTRUCTURA',
      JSON.stringify(shape, null, 2),
      'CURRÍCULUM',
      text.trim() || 'El texto no se pudo extraer (PDF escaneado): toma los datos del PDF adjunto.',
    ].join('\n\n');
  }

  /** CV nuevo a partir de la respuesta de la IA al prompt de extracción. */
  parseExtraction(text: string): CvModel {
    return this.parseAiResponse(text, createEmptyCv());
  }
}
