import { Component, computed, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { richFields, RichListKey, SKILL_SLOTS } from '../../core/models/cv.model';
import { richList } from '../../core/utils/rich-text';
import { RichText } from '../rich-text/rich-text';

@Component({
  selector: 'app-list-fields',
  imports: [FormField, RichText],
  template: `
    <p class="chip" [class.ok]="completed() === slots">{{ completed() }}/{{ slots }} completadas</p>
    <div class="field-grid">
      @for (control of fields(); track control; let index = $index) {
        <app-rich-text [label]="label() + ' ' + (index + 1)" [inline]="inline()" [formField]="control" />
      }
    </div>
  `,
})
export class ListFields {
  readonly fields = input.required<FieldTree<string[]>>();
  readonly label = input.required<string>();
  readonly field = input.required<RichListKey>();

  protected readonly slots = SKILL_SLOTS;
  protected readonly inline = computed(() => richFields[`${this.field()}[]`]);
  protected readonly completed = computed(() => richList(this.fields()().value()).length);
}
