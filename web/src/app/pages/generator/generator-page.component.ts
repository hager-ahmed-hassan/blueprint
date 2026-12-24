import { Component, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';
import { Blueprint } from '../../models/blueprint.model';
import { buildPreviewHtml, buildSite, SiteFile, siteSlug } from '../../engine/site';
import { createZip } from '../../engine/zip';

/**
 * صفحة Generator: بتاخد ملف الـ blueprint (JSON، أو PDF ومعه JSON) وبتطلّع موقع ستاتيك كامل.
 */
@Component({
  selector: 'app-generator-page',
  standalone: true,
  imports: [RouterLink],
  template: `
    <div class="wrap">
      <div class="gen-head">
        <h1>Generator</h1>
        <p>
          ارفعي ملف الـ blueprint اللي طالع من Blueprint، والأداة تولّد موقع ستاتيك شغال للفكرة:
          لوحة تحكم، وشاشة لكل entity (قائمة / إضافة / تعديل / تفاصيل) ببياناتها وحقولها.
        </p>
      </div>

      <section class="card drop" [class.over]="dragging()"
        (dragover)="onDragOver($event)" (dragleave)="dragging.set(false)" (drop)="onDrop($event)">
        <input #fileInput type="file" accept=".json,.pdf,application/json,application/pdf" multiple hidden
          (change)="onPick($event)" />
        <div class="drop-inner">
          <span class="drop-mark">⬆</span>
          <strong>اسحبي الملف هنا أو اختاري من الجهاز</strong>
          <span class="muted">JSON من Blueprint · أو PDF + ملف الـ JSON اللي بينزل معاه</span>
          <button type="button" class="btn" (click)="fileInput.click()">اختيار ملف</button>
        </div>
      </section>

      @if (error()) {
        <p class="notice bad">{{ error() }}</p>
      }
      @if (notice()) {
        <p class="notice">{{ notice() }}</p>
      }

      @if (blueprint(); as document) {
        <section class="card summary">
          <div class="summary-head">
            <div>
              <span class="kicker">تم قراءة الملف</span>
              <h2>{{ document.title }}</h2>
              <p class="muted">{{ document.description }}</p>
            </div>
            <div class="summary-actions">
              <button type="button" class="btn ghost" (click)="clear()">ملف تاني</button>
              <button type="button" class="btn" (click)="downloadZip()">تنزيل الموقع (ZIP)</button>
            </div>
          </div>

          <div class="stats">
            <div><b>{{ document.summary.moduleCount }}</b><span>Modules</span></div>
            <div><b>{{ document.summary.entityCount }}</b><span>Entities</span></div>
            <div><b>{{ document.summary.endpointCount }}</b><span>Endpoints</span></div>
            <div><b>{{ files().length }}</b><span>Files</span></div>
          </div>

          <div class="cols">
            <div>
              <h3>الـ entities اللي هتتولّد</h3>
              <ul class="chips">
                @for (entity of document.entities; track entity.name) {
                  <li><span>{{ entity.name }}</span><small>{{ entity.properties.length }} حقل</small></li>
                }
              </ul>
            </div>
            <div>
              <h3>الملفات جوه الـ ZIP</h3>
              <ul class="files">
                @for (file of files(); track file.name) {
                  <li><b>{{ file.name }}</b><span>{{ sizeOf(file) }}</span></li>
                }
              </ul>
            </div>
          </div>
        </section>

        <section class="card preview">
          <div class="preview-head">
            <h3>معاينة الموقع</h3>
            <span class="muted">دي نفس الملفات اللي هتنزل — بتفتح بالدبل كليك من غير سيرفر</span>
          </div>
          @if (previewUrl(); as url) {
            <iframe class="preview-frame" title="معاينة الموقع المولّد" [src]="url"></iframe>
          }
        </section>
      } @else if (!error()) {
        <section class="card hint">
          <h3>إزاي تطلعي الملفين من Blueprint؟</h3>
          <ol>
            <li>افتحي الـ blueprint اللي عايزة تحوّليها لموقع.</li>
            <li>من زراير التصدير اختاري <b>بيانات JSON</b> — ده اللي الأداة بتقراه.</li>
            <li>لو حابة تحتفظي بالـ PDF للعرض، نزّليه كمان؛ الأداة تقبل الاتنين مع بعض.</li>
          </ol>
          <p class="muted">سبب وجود ملف JSON منفصل: الـ PDF بيتعمل من طباعة المتصفح، وChrome مش بيسمح لنا نضيف بيانات جواه.</p>
        </section>
      }
    </div>
  `,
  styles: [`
    .wrap { max-width: 1120px; margin: 0 auto; padding: 26px 18px 70px; }
    .gen-head h1 { font-size: 22px; margin: 0 0 6px; }
    .gen-head p { margin: 0 0 18px; color: var(--muted); max-width: 720px; font-size: 13.5px; }
    .card { background: #fff; border: 1px solid var(--border); border-radius: 16px; padding: 18px; }
    .card + .card { margin-top: 14px; }
    .drop { border-style: dashed; border-width: 1.5px; transition: border-color .15s, background .15s; }
    .drop.over { border-color: var(--accent); background: #f7f8ff; }
    .drop-inner { display: grid; justify-items: center; gap: 8px; padding: 22px 12px; text-align: center; }
    .drop-mark { width: 38px; height: 38px; border-radius: 12px; display: grid; place-items: center; background: #eef0ff; color: #4338ca; font-size: 18px; }
    .muted { color: var(--muted); font-size: 12.5px; }
    .btn { background: var(--accent); color: #fff; border: none; border-radius: 10px; padding: 8px 14px; font-family: inherit; font-size: 12.5px; font-weight: 600; cursor: pointer; }
    .btn.ghost { background: #fff; color: #4338ca; border: 1px solid var(--border); }
    .notice { margin: 12px 0 0; padding: 10px 12px; border-radius: 10px; background: #eef0ff; color: #3730a3; font-size: 12.5px; }
    .notice.bad { background: #fdeaea; color: #991b1b; }
    .summary-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; flex-wrap: wrap; }
    .kicker { font-size: 11px; color: #0f9d58; font-weight: 700; }
    .summary h2 { margin: 2px 0 4px; font-size: 18px; }
    .summary-actions { display: flex; gap: 8px; flex-wrap: wrap; }
    .stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; margin: 14px 0; }
    .stats div { background: #fbfcff; border: 1px solid var(--border); border-radius: 12px; padding: 10px 12px; }
    .stats b { display: block; font-size: 20px; }
    .stats span { font-size: 11px; color: var(--muted); }
    .cols { display: grid; grid-template-columns: 1.2fr 1fr; gap: 16px; }
    h3 { font-size: 13px; margin: 0 0 8px; }
    .chips { list-style: none; padding: 0; margin: 0; display: grid; gap: 6px; }
    .chips li { display: flex; justify-content: space-between; gap: 8px; border: 1px solid var(--border); border-radius: 10px; padding: 6px 10px; font-size: 12px; }
    .chips small { color: var(--muted); }
    .files { list-style: none; padding: 0; margin: 0; display: grid; gap: 4px; font-size: 12px; }
    .files li { display: flex; justify-content: space-between; border-bottom: 1px solid #f2f5fa; padding: 5px 0; }
    .files span { color: var(--muted); }
    .preview-head { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
    .preview-frame { width: 100%; height: 620px; border: 1px solid var(--border); border-radius: 12px; background: #f5f7fb; }
    .hint ol { margin: 8px 0; padding-inline-start: 20px; font-size: 13px; }
    .hint li { margin-bottom: 4px; }
    @media (max-width: 780px) { .cols { grid-template-columns: 1fr; } .preview-frame { height: 480px; } }
  `]
})
export class GeneratorPageComponent {
  readonly blueprint = signal<Blueprint | null>(null);
  readonly files = signal<SiteFile[]>([]);
  readonly previewUrl = signal<SafeResourceUrl | null>(null);
  readonly error = signal<string | null>(null);
  readonly notice = signal<string | null>(null);
  readonly dragging = signal(false);

  private readonly sanitizer = inject(DomSanitizer);
  private previewBlobUrl: string | null = null;

  readonly zipName = computed(() => {
    const document = this.blueprint();
    return document ? siteSlug(document) + '.zip' : 'blueprint-site.zip';
  });

  sizeOf(file: SiteFile): string {
    const bytes = new TextEncoder().encode(file.content).length;
    return bytes > 1024 ? `${Math.round(bytes / 1024)} KB` : `${bytes} B`;
  }

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(true);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    const list = event.dataTransfer?.files;
    if (list && list.length > 0) {
      void this.handleFiles(Array.from(list));
    }
  }

  onPick(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      void this.handleFiles(Array.from(input.files));
      input.value = '';
    }
  }

  clear(): void {
    this.disposePreview();
    this.blueprint.set(null);
    this.files.set([]);
    this.error.set(null);
    this.notice.set(null);
  }

  downloadZip(): void {
    if (!this.blueprint()) {
      return;
    }

    const bytes = createZip(this.files().map(file => ({ name: file.name, content: file.content })));
    const blob = new Blob([bytes], { type: 'application/zip' });
    const url = URL.createObjectURL(blob);
    const anchor = window.document.createElement('a');
    anchor.href = url;
    anchor.download = this.zipName();
    anchor.style.display = 'none';
    window.document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => {
      anchor.remove();
      URL.revokeObjectURL(url);
    }, 4000);
  }

  /** المعاينة بتتحط في blob URL عشان Angular بيشيل الـ scripts من srcdoc. */
  private setPreview(files: SiteFile[]): void {
    this.disposePreview();
    const blob = new Blob([buildPreviewHtml(files)], { type: 'text/html;charset=utf-8' });
    this.previewBlobUrl = URL.createObjectURL(blob);
    this.previewUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.previewBlobUrl));
  }

  private disposePreview(): void {
    this.previewUrl.set(null);
    if (this.previewBlobUrl) {
      URL.revokeObjectURL(this.previewBlobUrl);
      this.previewBlobUrl = null;
    }
  }

  private async handleFiles(list: File[]): Promise<void> {
    this.error.set(null);
    this.notice.set(null);

    const jsonFile = list.find(file => file.name.toLowerCase().endsWith('.json'));
    const pdfFile = list.find(file => file.name.toLowerCase().endsWith('.pdf'));

    if (!jsonFile && !pdfFile) {
      this.error.set('الملف لازم يكون JSON من Blueprint، أو PDF ومعه JSON.');
      return;
    }

    if (!jsonFile && pdfFile) {
      this.error.set(
        'الـ PDF لوحده مش فيه بيانات مقروءة (الـ PDF بيتعمل من طباعة المتصفح، مش بنقدر نضيف بيانات جواه). ' +
          'نزّلي "بيانات JSON" من صفحة الـ blueprint وارفعيها — ولو حابة ارفعي الاتنين مع بعض.'
      );
      return;
    }

    try {
      const text = await jsonFile!.text();
      const parsed = JSON.parse(text) as Blueprint | { blueprint: Blueprint };
      const document = 'blueprint' in parsed ? parsed.blueprint : (parsed as Blueprint);

      if (!document || !Array.isArray(document.entities) || document.entities.length === 0) {
        this.error.set('الملف ده مش blueprint كامل — مفيش entities جواه.');
        return;
      }

      const files = buildSite(document);
      this.blueprint.set(document);
      this.files.set(files);
      this.setPreview(files);
      this.notice.set(`اتقرأ ${document.entities.length} entities و${document.summary.endpointCount} endpoints — والموقع جاهز للمعاينة والتنزيل.`);
    } catch {
      this.error.set('مش قادر أقرأ الملف. اتأكدي إنه JSON صالح طالع من Blueprint.');
    }
  }
}
