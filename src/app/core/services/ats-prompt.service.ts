import { Injectable } from '@angular/core';
import { CvModel, parseCvJson, richFields, SKILL_SLOTS } from '../models/cv.model';

const htmlFields = Object.keys(richFields).join(', ');
const inlineFields = Object.entries(richFields).filter(([, inline]) => inline).map(([field]) => field).join(', ');

const ATS_PROMPT = `Actúa como un especialista senior en currículums ATS internacionales. Con la información que te proporcionaré, crea un currículum premium de 91–100 puntos en tercera persona, sin perder ninguna información relevante. Debes entregar: Perfil profesional ejecutivo de 1 párrafos corto (60–90 palabras) Objetivo profesional ${SKILL_SLOTS} habilidades técnicas optimizadas para ATS ${SKILL_SLOTS} aptitudes profesionales de alto valor corporativo, Experiencia laboral con 1 resumen corto de la actividad laboral en un solo párrafo, redactado con verbos de acción y enfoque en logros en tercera persona en verbo ar como ejemplo Diseñar con (40–60 palabras) Formación académica Cursos y certificaciones ### Requisitos obligatorios: * Formato *ATS limpio * Sin tablas ni columnas complejas * Redacción corporativa, moderna y orientada a resultados Uso de palabras clave estratégicas del cargo Corrección ortográfica y mejora de estilo profesional \\* Máximo 2 páginas Resultado listo para *PDF, LinkedIn, Indeed, Computrabajo y portales internacionales .`;

@Injectable({ providedIn: 'root' })
export class AtsPromptService {
  buildPrompt(cv: CvModel): string {
    const data = { ...cv, personal: { ...cv.personal, foto: '' } };
    return [
      ATS_PROMPT,
      `Devuelve únicamente un objeto JSON válido con las mismas claves, tipos y estructura que los datos de entrada. No uses Markdown. Conserva los hechos y datos de contacto sin inventar información. Deja vacío lo que no puedas inferir de los datos. Incluye exactamente ${SKILL_SLOTS} cadenas en habilidadesTecnicas y aptitudes, usando cadenas vacías si faltan datos. Deja personal.foto como cadena vacía.`,
      `Los campos ${htmlFields} pueden contener texto o HTML. Si devuelves HTML en esos campos, usa únicamente las etiquetas <p>, <br>, <strong>, <em>, <u>, <ul> y <li>, sin atributos. Los campos ${inlineFields} deben ocupar una sola línea por entrada y no deben contener listas.`,
      'Las referencias son datos de contacto. Conserva la lista referencias completa, en el mismo orden y con todos sus campos sin modificar.',
      'DATOS DEL CURRÍCULUM',
      JSON.stringify(data, null, 2),
    ].join('\n\n');
  }

  parseAiResponse(text: string, current: CvModel): CvModel {
    const trimmed = text.trim();
    const json = /^\x60{3}(?:json)?\s*([\s\S]*?)\s*\x60{3}$/i.exec(trimmed)?.[1] ?? trimmed;
    const cv = parseCvJson(json, current);
    return { ...cv, personal: { ...cv.personal, foto: current.personal.foto }, plantilla: current.plantilla };
  }
}
