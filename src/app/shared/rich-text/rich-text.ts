import {
  afterNextRender, Component, DestroyRef, effect, ElementRef, inject, input, model, output,
  signal, ViewEncapsulation, viewChild,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import type Quill from 'quill';
import { isRichEmpty, sanitizeRich } from '../../core/utils/rich-text';

@Component({
  selector: 'app-rich-text',
  encapsulation: ViewEncapsulation.None,
  styleUrl: './rich-text.scss',
  template: `
    <span class="rich-label">{{ label() }}</span>
    <div class="rich-control" [class.rich-inline]="inline()" (focusout)="onFocusOut($event)">
      <div #editor [style.--rich-rows]="rows()"></div>
      <div #toolbar class="rich-toolbar" role="group" aria-label="Formato de texto" [hidden]="!quill()">
        <button type="button" class="ql-bold" aria-label="Negrita" title="Negrita"><strong aria-hidden="true">N</strong></button>
        <button type="button" class="ql-italic" aria-label="Cursiva" title="Cursiva"><em aria-hidden="true">C</em></button>
        <button type="button" class="ql-underline" aria-label="Subrayado" title="Subrayado"><u aria-hidden="true">S</u></button>
        @if (!inline()) {
          <button type="button" class="ql-list" value="bullet" aria-label="Lista con viñetas" title="Lista con viñetas">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/></svg>
          </button>
        }
        <button type="button" class="ql-clean" aria-label="Quitar formato" title="Quitar formato">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 13 9-9a2 2 0 0 1 3 0l4 4a2 2 0 0 1 0 3l-9 9H8l-4-4a2 2 0 0 1 0-3ZM9 8l7 7m-5 5h10"/></svg>
        </button>
      </div>
      @if (loadError()) { <span role="alert">No se pudo cargar el editor de texto.</span> }
    </div>
  `,
})
export class RichText implements FormValueControl<string> {
  readonly value = model.required<string>();
  readonly label = input.required<string>();
  readonly inline = input(false);
  readonly rows = input(3);
  readonly disabled = input(false);
  readonly touch = output<void>();

  protected readonly quill = signal<Quill | null>(null);
  protected readonly loadError = signal(false);
  private readonly editor = viewChild.required<ElementRef<HTMLElement>>('editor');
  private readonly toolbar = viewChild.required<ElementRef<HTMLElement>>('toolbar');
  private readonly destroyRef = inject(DestroyRef);
  private editorValue: string | undefined;

  constructor() {
    afterNextRender(() => void this.initialize());
    effect(() => {
      const editor = this.quill();
      const value = this.value();
      if (!editor) return;
      editor.root.setAttribute('aria-label', this.label());
      editor.enable(!this.disabled());
      if (value === this.editorValue) return;
      const html = sanitizeRich(value, this.inline());
      editor.setContents(editor.clipboard.convert({ html }), 'silent');
      editor.history.clear();
      this.editorValue = value;
    });
  }

  focus(options?: FocusOptions): void {
    this.quill()?.root.focus(options);
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) this.touch.emit();
  }

  private async initialize(): Promise<void> {
    try {
      const { default: Quill } = await import('quill');
      if (this.destroyRef.destroyed) return;
      const inline = this.inline();
      const formats = ['bold', 'italic', 'underline'];
      if (!inline) formats.push('list');
      const editor = new Quill(this.editor().nativeElement, {
        formats,
        modules: {
          toolbar: {
            container: this.toolbar().nativeElement,
            handlers: {
              clean() {
                const range = editor.getSelection();
                if (!range) return;
                if (range.length || !inline) editor.removeFormat(range.index, range.length, 'user');
                for (const format of formats.slice(0, 3)) editor.format(format, false, 'user');
              },
            },
          },
          keyboard: inline ? { bindings: { singleLine: { key: 'Enter', shiftKey: null, handler: () => false } } } : true,
          uploader: { mimetypes: [] },
          history: { userOnly: true },
        },
      });
      editor.root.setAttribute('role', 'textbox');
      editor.root.setAttribute('aria-multiline', String(!inline));
      if (inline) {
        const convert = editor.clipboard.convert.bind(editor.clipboard);
        editor.clipboard.convert = ({ html, text }, formats) =>
          convert({ html: html ? sanitizeRich(html, true) : undefined, text: text?.replace(/[\r\n]+/g, ' ') }, formats);
        editor.root.addEventListener('beforeinput', event => {
          if (event.inputType === 'insertParagraph' || event.inputType === 'insertLineBreak') event.preventDefault();
        });
        editor.root.addEventListener('drop', event => event.preventDefault());
      }
      editor.on('text-change', (_delta, _previous, source) => {
        if (source !== 'user') return;
        const html = sanitizeRich(editor.getSemanticHTML(), inline);
        this.editorValue = isRichEmpty(html) ? '' : html;
        this.value.set(this.editorValue);
      });
      this.quill.set(editor);
    } catch {
      if (!this.destroyRef.destroyed) this.loadError.set(true);
    }
  }
}
