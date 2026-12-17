export const nonempty = (values: string[]): string[] => values.map(value => value.trim()).filter(Boolean);

export const lines = (text: string): string[] => nonempty(text.split(/\r?\n/));

/** Texto en minúsculas y sin acentos, para buscar "gestion" y encontrar "Gestión". */
export const searchable = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Copia el texto de un campo; si el navegador no deja, lo selecciona para copiarlo a mano. Devuelve el aviso a mostrar. */
export async function copyField(box: HTMLTextAreaElement): Promise<string> {
  try {
    await navigator.clipboard.writeText(box.value);
    return 'Prompt copiado.';
  } catch {
    box.focus();
    box.select();
    return 'Texto seleccionado. Usa el comando de copiar de tu dispositivo.';
  }
}
