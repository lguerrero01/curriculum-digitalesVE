export function initials(nombre: string): string {
  const [firstWord, ...otherWords] = nombre.match(/\p{L}[\p{L}\p{M}]*/gu) ?? [];
  if (!firstWord) return '';

  const first = firstWord.match(/\p{L}\p{M}*/gu) ?? [];
  const last = otherWords.at(-1)?.match(/\p{L}\p{M}*/u)?.[0];
  return (last ? [first[0], last] : first.slice(0, 2)).join('').toUpperCase();
}
