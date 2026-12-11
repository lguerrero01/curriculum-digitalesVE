import { Component, input } from '@angular/core';
import type { Contacto } from '../../core/utils/cv-content';
import { contactIcons } from '../icons/contact-icons';

@Component({
  selector: 'app-contact-list',
  host: { '[class.column]': 'layout() === "column"' },
  template: `
    @for (item of items(); track item.tipo) {
      <span class="item">
        @if (!$first && layout() === 'inline' && separator()) {
          <span class="separator">{{ separator() }}</span>
        }
        @if (showIcons()) {
          @let icon = icons[item.tipo];
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"
            [attr.fill]="icon.outline ? 'none' : 'currentColor'"
            [attr.stroke]="icon.outline ? 'currentColor' : null"
            stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path [attr.d]="icon.path" />
          </svg>
        }
        @if (item.href) {
          <a [href]="item.href">{{ item.texto }}</a>
        } @else {
          {{ item.texto }}
        }
      </span>
    }
  `,
  styles: `
    :host { display: block; min-width: 0; }
    :host(.column) { display: grid; gap: var(--contact-gap, 0); }
    .item { display: inline-block; max-width: 100%; overflow-wrap: break-word; }
    .separator { white-space: pre; }
    a { color: var(--contact-link-color, inherit); text-decoration: none; }
    a:hover, a:focus-visible { text-decoration: underline; }
    svg { width: 1em; height: 1em; vertical-align: -.125em; margin-inline-end: .3em; }
  `,
})
export class ContactList {
  readonly items = input.required<readonly Contacto[]>();
  readonly showIcons = input(true);
  readonly layout = input<'inline' | 'column'>('inline');
  readonly separator = input('');
  protected readonly icons = contactIcons;
}
