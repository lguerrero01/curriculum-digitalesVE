import {
  Component, DestroyRef, effect, ElementRef, inject, input, model, output,
  signal, ViewEncapsulation, viewChild,
} from '@angular/core';
import { FormValueControl } from '@angular/forms/signals';
import type Quill from 'quill';
import { sanitizeRich, singleLine } from '../../core/utils/rich-text';

const inlineFormats = ['bold', 'italic', 'underline'];

@Component({
  selector: 'app-rich-text',
  encapsulation: ViewEncapsulation.None,
  styleUrl: './rich-text.scss',
  template: `
    <span class="rich-label">{{ label() }}</span>
    <div class="rich-control" [class.rich-inline]="inline()" (focusout)="onFocusOut($event)">
      @if (!quill()) {
        <div #preview class="ql-editor" role="textbox" aria-readonly="true"
          [attr.tabindex]="disabled() ? -1 : 0" [attr.aria-disabled]="disabled()"
          [attr.aria-label]="label()" [attr.aria-multiline]="!inline()"
          [style.--rich-rows]="rows()" [innerHTML]="value()"
          (focus)="activate()" (pointerdown)="onPointerDown($event)"></div>
      }
      <div #editor [hidden]="!quill()" [style.--rich-rows]="rows()"></div>
      <div #toolbar class="rich-toolbar" role="group" aria-label="Formato de texto" (click)="onToolbarClick($event)">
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
  private readonly preview = viewChild<ElementRef<HTMLElement>>('preview');
  private initializing?: Promise<void>;
  private pointer?: { x: number; y: number };
  private readonly editor = viewChild.required<ElementRef<HTMLElement>>('editor');
  private readonly toolbar = viewChild.required<ElementRef<HTMLElement>>('toolbar');
  private readonly destroyRef = inject(DestroyRef);
  private editorValue: string | undefined;

  constructor() {
    effect(() => {
      const editor = this.quill();
      if (editor) this.updateAccessibility(editor);
    });
    effect(() => {
      const editor = this.quill();
      if (editor) this.updateValue(editor);
    });
  }

  focus(options?: FocusOptions): void {
    if (!this.disabled()) {
      (this.quill()?.root ?? this.preview()?.nativeElement)?.focus(options);
    }
  }

  protected activate(): Promise<void> | undefined {
    if (this.disabled() || this.quill()) return;
    return this.initializing ??= this.initialize().finally(() => {
      this.initializing = undefined;
      this.pointer = undefined;
    });
  }

  protected onPointerDown(event: PointerEvent): void {
    if (this.disabled() || event.button !== 0) return;
    event.preventDefault();
    this.pointer = { x: event.clientX, y: event.clientY };
    this.focus({ preventScroll: true });
    void this.activate();
  }

  protected async onToolbarClick(event: MouseEvent): Promise<void> {
    const button = (event.target as Element).closest('button');
    if (!button || this.quill() || this.disabled()) return;
    this.focus({ preventScroll: true });
    await this.activate();
    if (this.quill()?.hasFocus()) button.click();
  }

  private updateAccessibility(editor: Quill): void {
    const disabled = this.disabled();
    editor.root.setAttribute('aria-label', this.label());
    editor.root.setAttribute('aria-disabled', String(disabled));
    editor.root.tabIndex = disabled ? -1 : 0;
    editor.enable(!disabled);
  }

  private updateValue(editor: Quill): void {
    const value = this.value();
    if (value === this.editorValue) return;
    editor.setContents(editor.clipboard.convert({ html: value }), 'silent');
    editor.history.clear();
    this.editorValue = value;
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!(event.currentTarget as HTMLElement).contains(event.relatedTarget as Node | null)) this.touch.emit();
  }

  private restoreCaret(editor: Quill, preview: HTMLElement): void {
    const scrollLeft = preview.scrollLeft;
    this.editor().nativeElement.hidden = false;
    editor.setSelection(0, 0, 'silent');
    preview.hidden = true;
    editor.root.scrollLeft = scrollLeft;
    if (!this.pointer) return;
    const { x, y } = this.pointer;
    const caret = document.caretPositionFromPoint?.(x, y);
    const range = caret ? null : document.caretRangeFromPoint?.(x, y);
    const node = caret?.offsetNode ?? range?.startContainer;
    if (!node || !editor.root.contains(node)) {
      editor.setSelection(editor.getLength() - 1, 0, 'silent');
      return;
    }
    document.getSelection()?.collapse(node, caret?.offset ?? range?.startOffset ?? 0);
    editor.getSelection();
  }

  private async initialize(): Promise<void> {
    try {
      const { default: Quill } = await import('quill');
      if (this.destroyRef.destroyed) return;
      const inline = this.inline();
      const formats = inline ? inlineFormats : [...inlineFormats, 'list'];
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
                for (const format of inlineFormats) editor.format(format, false, 'user');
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
        editor.clipboard.convert = ({ html, text }, formats) => {
          const delta = convert({ html, text: text && singleLine(text) }, formats);
          for (const op of delta.ops) {
            if (typeof op.insert === 'string') op.insert = singleLine(op.insert);
          }
          return delta;
        };
        editor.root.addEventListener('beforeinput', event => {
          if (event.inputType === 'insertParagraph' || event.inputType === 'insertLineBreak') event.preventDefault();
        });
        editor.root.addEventListener('drop', event => event.preventDefault());
      }
      editor.on('text-change', (_delta, _previous, source) => {
        if (source !== 'user') return;
        this.editorValue = editor.getLength() <= 1 ? '' : sanitizeRich(editor.getSemanticHTML(), inline);
        this.value.set(this.editorValue);
      });
      this.updateAccessibility(editor);
      this.updateValue(editor);
      const preview = this.preview()?.nativeElement;
      const restoreFocus = !this.disabled() && document.activeElement === preview;
      this.quill.set(editor);
      if (restoreFocus && preview) this.restoreCaret(editor, preview);
    } catch {
      if (!this.destroyRef.destroyed) this.loadError.set(true);
    }
  }
}
