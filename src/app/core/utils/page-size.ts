import { effect, WritableSignal } from '@angular/core';

export const letterWidthPx = 816;
export const LETTER_HEIGHT_PX = 1056;

/** Escala (máx. 1) para que una hoja carta quepa en el ancho del elemento; sigue sus cambios de tamaño. */
export function trackPageScale(target: () => Element | null | undefined, scale: WritableSignal<number>): void {
  effect(cleanup => {
    const element = target();
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry.contentRect.width) scale.set(Math.min(1, entry.contentRect.width / letterWidthPx));
    });
    observer.observe(element);
    cleanup(() => observer.disconnect());
  });
}
