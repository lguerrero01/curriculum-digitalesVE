export function countWords(text: string): number {
  return text.match(/[\p{L}\p{N}\p{M}]+(?:[’'\-][\p{L}\p{N}\p{M}]+)*/gu)?.length ?? 0;
}

export function wordCountState(count: number, min: number, max: number): 'corto' | 'ok' | 'largo' {
  if (count < min) return 'corto';
  return count > max ? 'largo' : 'ok';
}