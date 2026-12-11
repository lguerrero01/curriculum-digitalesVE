import { afterNextRender, Component, DestroyRef, ElementRef, inject, input, output, signal, viewChild, ViewEncapsulation } from '@angular/core';
import type Cropper from 'cropperjs';
import { FotoForma, imageDataUrl } from '../../core/models/cv.model';

@Component({
  selector: 'app-photo-cropper',
  encapsulation: ViewEncapsulation.None,
  styleUrls: ['../../../../node_modules/cropperjs/dist/cropper.min.css', './photo-cropper.scss'],
  template: `
    <dialog #dialog class="photo-cropper" aria-labelledby="photo-cropper-title" (cancel)="$event.preventDefault(); cancel()">
      <h2 class="dialog-heading" id="photo-cropper-title">Recortar fotografía</h2>
      <div class="crop-surface" [class.circular]="shape() === 'circulo'" [attr.aria-busy]="!ready()">
        <img #image alt="Fotografía para recortar">
      </div>
      <fieldset [disabled]="!ready()">
        <legend>Forma</legend>
        <label><input type="radio" name="photo-shape" [checked]="shape() === 'circulo'" (change)="setShape('circulo')"> Circular</label>
        <label><input type="radio" name="photo-shape" [checked]="shape() === 'rectangulo'" (change)="setShape('rectangulo')"> Rectangular</label>
      </fieldset>
      <div class="actions">
        <button type="button" [disabled]="!ready()" aria-label="Acercar" (click)="cropper?.zoom(.1)">+</button>
        <button type="button" [disabled]="!ready()" aria-label="Alejar" (click)="cropper?.zoom(-.1)">−</button>
        <button type="button" [disabled]="!ready()" (click)="cropper?.rotate(90)">Rotar 90°</button>
        <button type="button" [disabled]="!ready()" (click)="reset()">Restablecer</button>
      </div>
      <div class="actions">
        <button type="button" class="solid" [disabled]="!ready()" (click)="apply()">Aplicar</button>
        <button type="button" autofocus (click)="cancel()">Cancelar</button>
      </div>
    </dialog>
  `,
})
export class PhotoCropper {
  readonly source = input.required<File | string>();
  readonly initialShape = input.required<FotoForma>();
  readonly applied = output<{ foto: string; fotoForma: FotoForma }>();
  readonly cancelled = output<void>();
  readonly failed = output<string>();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly image = viewChild.required<ElementRef<HTMLImageElement>>('image');
  private readonly destroyRef = inject(DestroyRef);
  protected readonly ready = signal(false);
  protected readonly shape = signal<FotoForma>('rectangulo');
  protected cropper?: Cropper;

  constructor() {
    afterNextRender(() => void this.open());
  }

  private async open(): Promise<void> {
    const source = this.source();
    const objectUrl = typeof source === 'string' ? null : URL.createObjectURL(source);
    const dialog = this.dialog().nativeElement;
    this.destroyRef.onDestroy(() => {
      dialog.close();
      this.cropper?.destroy();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    });
    this.shape.set(this.initialShape());
    dialog.showModal();
    const image = this.image().nativeElement;
    image.src = objectUrl ?? String(source);
    try {
      await image.decode();
      if (this.destroyRef.destroyed) return;
      const { naturalWidth, naturalHeight } = image;
      const scale = 2000 / Math.max(naturalWidth, naturalHeight);
      if (scale < 1) {
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(naturalWidth * scale));
        canvas.height = Math.max(1, Math.round(naturalHeight * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Canvas is unavailable');
        context.imageSmoothingQuality = 'high';
        context.drawImage(image, 0, 0, canvas.width, canvas.height);
        image.src = canvas.toDataURL();
        await image.decode();
      }
    } catch {
      this.fail('Este formato no es compatible; exporta la foto como JPG o PNG');
      return;
    }
    if (this.destroyRef.destroyed) return;
    try {
      const { default: Cropper } = await import('cropperjs');
      if (this.destroyRef.destroyed) return;
      this.cropper = new Cropper(image, {
        aspectRatio: this.aspectRatio(),
        viewMode: 1,
        checkOrientation: false,
        dragMode: 'move',
        ready: () => this.ready.set(true),
      });
    } catch {
      this.fail('No se pudo abrir el recortador de fotografías.');
    }
  }

  private aspectRatio(): number {
    return this.shape() === 'circulo' ? 1 : 3 / 4;
  }

  protected setShape(shape: FotoForma): void {
    this.shape.set(shape);
    this.cropper?.setAspectRatio(this.aspectRatio());
  }

  protected reset(): void {
    this.cropper?.reset();
    this.cropper?.setAspectRatio(this.aspectRatio());
  }

  protected cancel(): void {
    this.dialog().nativeElement.close();
    this.cancelled.emit();
  }

  protected apply(): void {
    try {
      const foto = this.cropper?.getCroppedCanvas({
        maxHeight: 600, maxWidth: 600, fillColor: '#fff', imageSmoothingQuality: 'high',
      })?.toDataURL('image/jpeg', .85);
      if (foto && imageDataUrl.test(foto)) {
        this.dialog().nativeElement.close();
        this.applied.emit({ foto, fotoForma: this.shape() });
        return;
      }
    } catch {
      // An image that cannot be encoded leaves the saved photo intact.
    }
    this.fail('No se pudo guardar el recorte de la fotografía.');
  }

  private fail(message: string): void {
    if (this.destroyRef.destroyed) return;
    this.dialog().nativeElement.close();
    this.failed.emit(message);
  }
}
