import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { SKILL_SLOTS } from '../../core/models/cv.model';
import { nonempty } from '../../core/utils/cv-content';

@Component({
  selector: 'app-list-fields',
  imports: [FormField],
  template: `
    <p class="chip" [class.ok]="completed() === slots">{{ completed() }}/{{ slots }} completadas</p>
    <div class="field-grid">
      @for (control of fields(); track control; let index = $index) {
        <label>{{ label() }} {{ index + 1 }}<input [formField]="control"></label>
      }
    </div>
  `,
})
export class ListFields {
  readonly fields = input.required<FieldTree<string[]>>();
  readonly label = input.required<string>();

  protected readonly slots = SKILL_SLOTS;
  protected readonly completed = computed(() => nonempty(this.fields()().value()).length);
}