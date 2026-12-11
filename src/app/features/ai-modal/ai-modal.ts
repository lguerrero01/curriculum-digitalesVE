import { Component, ElementRef, inject, signal, viewChild } from '@angular/core';
import { AtsPromptService } from '../../core/services/ats-prompt.service';
import { CvStore } from '../../core/services/cv-store.service';

@Component({
  selector: 'app-ai-modal',
  template: `
    <dialog #dialog aria-labelledby="ai-title">
      <div class="dialog-heading">
        <h2 id="ai-title">Copiar Prompt + Datos listos para IA</h2>
        <button type="button" aria-label="Cerrar" (click)="dialog.close()">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>
        </button>
      </div>
      <div class="stack">
        <p>Copia el prompt y pégalo en tu herramienta de IA. Luego pega aquí el JSON que recibas. Al aplicarlo, se actualizarán los datos del editor.</p>
        <label>Prompt y datos<textarea #preview rows="5" readonly [value]="prompt()"></textarea></label>
        <div class="actions">
          <button type="button" class="primary" (click)="copy(preview)">Copiar prompt para IA</button>
          <span role="status">{{ status() }}</span>
        </div>
        <label>Respuesta JSON<textarea #reply rows="6" placeholder="Pega aquí la respuesta de la IA"></textarea></label>
        @if (error()) { <p class="error" role="alert">{{ error() }}</p> }
        <button type="button" (click)="apply(reply)">Aplicar respuesta</button>
      </div>
    </dialog>
  `,
})
export class AiModal {
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly service = inject(AtsPromptService);
  private readonly store = inject(CvStore);
  protected readonly prompt = signal('');
  protected readonly status = signal('');
  protected readonly error = signal('');

  open(): void {
    this.prompt.set(this.service.buildPrompt(this.store.cv()));
    this.status.set('');
    this.error.set('');
    this.dialog().nativeElement.showModal();
  }

  protected async copy(preview: HTMLTextAreaElement): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.prompt());
      this.status.set('Prompt copiado.');
    } catch {
      preview.focus();
      preview.select();
      this.status.set('Texto seleccionado. Usa el comando de copiar de tu dispositivo.');
    }
  }

  protected apply(reply: HTMLTextAreaElement): void {
    try {
      const cv = this.service.parseAiResponse(reply.value, this.store.cv());
      this.store.replace(cv);
      reply.value = '';
      this.dialog().nativeElement.close();
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'No se pudo aplicar la respuesta.');
    }
  }
}