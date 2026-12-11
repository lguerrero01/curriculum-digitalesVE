export const nonempty = (values: string[]): string[] => values.map(value => value.trim()).filter(Boolean);

export const lines = (text: string): string[] => nonempty(text.split(/\r?\n/));
