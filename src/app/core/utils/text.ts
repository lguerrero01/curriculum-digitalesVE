export const nonempty = (values: string[]): string[] => values.map(value => value.trim()).filter(Boolean);

export const lines = (text: string): string[] => nonempty(text.split(/\r?\n/));

/** Texto en minúsculas y sin acentos, para buscar "gestion" y encontrar "Gestión". */
export const searchable = (text: string): string => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
