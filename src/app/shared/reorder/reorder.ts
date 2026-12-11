import { LiveAnnouncer } from '@angular/cdk/a11y';
import { CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { Component, Directive, inject, input, output } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

@Directive({
  selector: '[appReorderList]',
  hostDirectives: [CdkDropList],
  host: { class: 'reorder-list' },
})
export class ReorderList {
  readonly appReorderList = input.required<number>();
  readonly reordered = output<{ from: number; to: number }>();
  private readonly announcer = inject(LiveAnnouncer);

  constructor() {
    inject(CdkDropList).dropped.pipe(takeUntilDestroyed()).subscribe((event: CdkDragDrop<unknown, unknown, string>) => {
      if (event.isPointerOverContainer) this.move(event.previousIndex, event.currentIndex, event.item.data);
    });
  }

  canMove(from: number, to: number): boolean {
    const length = this.appReorderList();
    return from !== to && from >= 0 && from < length && to >= 0 && to < length;
  }

  move(from: number, to: number, label: string): void {
    if (!this.canMove(from, to)) return;
    this.reordered.emit({ from, to });
    void this.announcer.announce(`${label} pasa a la posición ${to + 1} de ${this.appReorderList()}.`);
  }
}

export function reorderedItems<T>(items: readonly T[], from: number, to: number): T[] {
  const result = [...items];
  moveItemInArray(result, from, to);
  return result;
}

@Component({
  selector: 'app-reorder-controls',
  imports: [CdkDragHandle],
  template: `
    <span class="reorder-handle" cdkDragHandle aria-hidden="true">
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor">
        <circle cx="9" cy="5" r="1.8" /><circle cx="15" cy="5" r="1.8" />
        <circle cx="9" cy="12" r="1.8" /><circle cx="15" cy="12" r="1.8" />
        <circle cx="9" cy="19" r="1.8" /><circle cx="15" cy="19" r="1.8" />
      </svg>
    </span>
    @for (action of actions; track action.step) {
      @let to = index() + action.step;
      <button type="button" [attr.aria-label]="action.label + ' ' + label()"
        [attr.aria-disabled]="!list.canMove(index(), to)" (click)="list.move(index(), to, label())">
        {{ action.label }}
      </button>
    }
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .reorder-handle { display: inline-grid; place-items: center; width: 44px; height: 44px;
      color: var(--color-primary); cursor: grab; touch-action: none; }
    .reorder-handle:active { cursor: grabbing; }
    button[aria-disabled='true'] { opacity: .55; cursor: default; }
  `,
})
export class ReorderControls {
  readonly index = input.required<number>();
  readonly label = input.required<string>();
  protected readonly list = inject(ReorderList);
  protected readonly actions = [{ step: -1, label: 'Subir' }, { step: 1, label: 'Bajar' }];
}
