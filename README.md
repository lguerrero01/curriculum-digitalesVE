# Curriculum Digitales VE

Aplicación Angular 22 instalable para editar currículums en español. Incluye borrador local y vista previa en tamaño carta. Las ediciones se reflejan en la vista previa y se guardan en este navegador.

## Requisitos y comandos

Usa Node 22.22 o posterior de la rama 22, o Node 24. En una copia nueva, instala las dependencias del archivo de bloqueo con `npm ci`. Si ya están instaladas, puedes iniciar o compilar directamente.

```sh
npm ci
npx ng serve
npx ng build
```

Abre `http://localhost:4200` durante el desarrollo. Para probar la PWA, sirve `dist/curriculum-digitalesVE/browser` por HTTPS o localhost. Tras una primera carga y la activación del service worker, podrás abrir la aplicación y trabajar con el borrador sin conexión.

En el entorno Windows de este proyecto, la compilación usa el binario de Node 24 indicado. La variable de entorno evita la pregunta interactiva sobre autocompletado.

```powershell
$env:CI = 'true'
& "C:/Users/luis-/AppData/Local/Temp/claude/s/359387740610/scratchpad/node24/node_modules/node/bin/node.exe" node_modules/@angular/cli/bin/ng.js build
```

## Arquitectura

| Carpeta | Responsabilidad |
| --- | --- |
| `src/app/core/models` | Modelo, valores iniciales y validación de borradores. |
| `src/app/core/services` | Store con signals y guardado diferido, prompt ATS y exportación. |
| `src/app/core/utils` | Conteo de palabras y preparación del contenido visible. |
| `src/app/shared` | Editor de texto enriquecido y contador de palabras reutilizables. |
| `src/app/features/editor` | Signal Forms para editar los campos y registros del currículum. |
| `src/app/features/templates` | Registro de nueve plantillas y renderizado compartido de secciones. |
| `src/app/features/ai-modal` | Diálogo para copiar el prompt y aplicar la respuesta JSON. |

`CvModel` contiene los datos personales (incluida la foto como data URL), perfil, objetivo, habilidades técnicas (`habilidadesTecnicas`) y aptitudes profesionales (`aptitudes`) como cadenas HTML, listas de experiencias, formación, cursos, referencias personales e idiomas, apartados adicionales y la plantilla seleccionada. Cada campo de habilidades y aptitudes tiene una meta de ocho entradas. Al recuperar un borrador o importar un JSON antiguo, los arreglos de habilidades y aptitudes se convierten en listas HTML con una viñeta por entrada no vacía. Cada elemento de `referencias` guarda nombre, cargo o relación, empresa, teléfono y correo. Al abrir un borrador o importar un JSON antiguo, el texto de referencias se convierte a la lista de contactos. `createEmptyCv()` genera un borrador vacío.

En **Datos personales** puedes añadir sitio web (`sitioWeb`), GitHub, Instagram, X (Twitter) y Behance, además de LinkedIn. Los enlaces web se muestran sin el prefijo `https://` y son clicables en el PDF. El interruptor **Mostrar iconos en los datos de contacto** está activado por defecto. ATS estricto y Word siempre muestran los datos de contacto sin iconos.

## Plantillas

| Grupo | Diseño | Identificador |
| --- | --- | --- |
| Clásicas | Ejecutiva | `ejecutiva` |
| Clásicas | Harvard con foto | `harvard` |
| Clásicas | Harvard sin foto | `harvard-sin-foto` |
| Clásicas | Modo ATS Estricto (1 columna) | `ats` |
| Modernas | Moderna Minimal | `moderna` |
| Modernas | Lateral Clara | `lateral` |
| Modernas | Trayectoria | `timeline` |
| Modernas | Elegante Serif | `elegante` |
| Modernas | Compacta Tech | `compacta` |
| Modernas | Suiza (grilla) | `suiza` |
| Modernas | Monograma | `monograma` |

`colorPrincipal` guarda el acento elegido como `#RRGGBB`. Con una cadena vacía, la vista previa y la impresión usan el color de la plantilla y Word usa `#075487` en los títulos de sección. Word conserva la estructura ATS común.

## Idioma de la plantilla

**Idioma de la plantilla** cambia los títulos de las secciones a español, inglés, italiano, portugués o francés en la vista previa, el PDF y Word. No traduce los datos escritos ni el subtítulo personalizado. Se guarda con cada CV (`idiomaPlantilla`); los CVs anteriores quedan en español. Los textos están en `src/app/core/models/titulos-seccion.ts`.

## Instalar la app

- En Chrome o Edge para Android y escritorio, pulsa **Instalar app** cuando aparezca en el encabezado y confirma en el navegador.
- En iPhone o iPad, abre la web en Safari y selecciona **Compartir → Agregar a pantalla de inicio**. El botón **Instalar app** muestra estos pasos.
- Cuando aparezca el aviso de una nueva versión, pulsa **Actualizar** para recargar la app.

Para publicar con los iconos de marca, exporta `public/icons/icon.svg` a los tamaños PNG de tipo `any` del manifest y `public/icons/icon-maskable.svg` a `maskable-192x192.png` y `maskable-512x512.png` dentro de `public/icons/`.

## Optimizar con IA

1. Completa los datos y pulsa **Copiar prompt para IA**.
2. Copia el texto del diálogo y pégalo en la herramienta de IA de tu elección. El prompt pide un objeto JSON con la estructura del currículum y deja el campo de la foto vacío.
3. Pega el JSON recibido en **Respuesta JSON** y pulsa **Aplicar respuesta**. El editor conserva la fotografía y la plantilla elegida. Si hay un error en el JSON, el diálogo muestra el problema y conserva el borrador.

## Formato de texto

El perfil, el objetivo, las habilidades técnicas, las aptitudes profesionales, los resúmenes de experiencia y el contenido adicional admiten negrita, cursiva, subrayado y listas con viñetas. Escribe cada habilidad o aptitud en una viñeta o, si no usas una lista, en un párrafo independiente.

El borrador y el JSON guardan HTML limitado y siguen admitiendo datos antiguos en texto plano. La vista previa, el PDF y Word conservan el formato.

## Exportar y recuperar un borrador

- **Guardar PDF** abre el diálogo de impresión. Selecciona **Guardar como PDF**, papel carta, escala al 100 % y desactiva encabezados y pies del navegador si aparecen. El documento conserva el texto seleccionable.
- **Descargar Word** guarda un archivo `.docx` editable de una columna en formato ATS.
- **Descargar JSON** guarda una copia editable de tus datos. Reábrela con **Importar JSON**.
## Reordenar

Arrastra el asa de puntos para cambiar el orden de las experiencias, la formación, los cursos o las referencias dentro de su lista. Los botones **Subir** y **Bajar** permiten hacer lo mismo con el teclado y anuncian la nueva posición al lector de pantalla.

Abre **Orden de secciones** en el editor para cambiar el orden de los apartados del CV. El orden se guarda en el borrador y en el JSON, y se aplica a Word y a la vista previa. Las plantillas con columnas respetan el orden dentro de cada columna. Harvard lo aplica dentro de cada página y conserva su reparto de secciones y experiencias.
