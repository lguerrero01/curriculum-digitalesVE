import { Component, computed, input } from '@angular/core';
import { richToPlain } from '../../core/utils/rich-text';
import { countWords, wordCountState } from '../../core/utils/word-count';

@Component({
  selector: 'app-word-counter',
  template: `<span class="chip" [class.ok]="state() === 'ok'">{{ count() }} palabras · Meta {{ min() }}–{{ max() }} · {{ state() === 'ok' ? 'En rango' : state() === 'corto' ? 'Corto' : 'Largo' }}</span>`,
})
export class WordCounter {
  readonly text = input.required<string>();
  readonly min = input.required<number>();
  readonly max = input.required<number>();
  protected readonly count = computed(() => countWords(richToPlain(this.text())));
  protected readonly state = computed(() => wordCountState(this.count(), this.min(), this.max()));
}
