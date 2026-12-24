import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Blueprint, EndpointSpec, ExportKind } from '../../models/blueprint.model';
import { BlueprintService } from '../../services/blueprint.service';
import { MermaidComponent } from '../mermaid/mermaid.component';
import { UiPreviewComponent } from '../ui-preview/ui-preview.component';

@Component({
  selector: 'app-blueprint-view',
  standalone: true,
  imports: [MermaidComponent, UiPreviewComponent],
  templateUrl: './blueprint-view.component.html'
})
export class BlueprintViewComponent {
  readonly blueprint = input.required<Blueprint>();

  private readonly service = inject(BlueprintService);

  readonly diagramTab = signal<'architecture' | 'erd' | 'ui'>('architecture');
  /**
   * JSON مضغوط ومشفّر base64، مقسّم شرائح قصيرة كل واحدة سطر:
   * BPGEN:0001:<200 حرف> — عشان استخراج النص من الـ PDF يفضل سليم.
   */
  readonly payloadLines = signal<string[]>([]);

  constructor() {
    effect(() => {
      void this.buildPayload(this.blueprint());
    });
  }

  private async buildPayload(blueprint: Blueprint): Promise<void> {
    try {
      const bytes = new TextEncoder().encode(JSON.stringify(blueprint));
      const compressed = new Blob([bytes]).stream().pipeThrough(new CompressionStream('gzip'));
      const buffer = new Uint8Array(await new Response(compressed).arrayBuffer());
      let binary = '';
      for (let index = 0; index < buffer.length; index++) {
        binary += String.fromCharCode(buffer[index]);
      }
      const base64 = btoa(binary);
      const lines: string[] = [];
      for (let offset = 0, index = 1; offset < base64.length; offset += 150, index++) {
        lines.push(`BPGEN:${String(index).padStart(4, '0')}:${base64.slice(offset, offset + 150)}`);
      }
      // عدد الشرائح الكلي، عشان اللي بيقرأ الملف يعرف لو شريحة ضاعت.
      lines.push(`BPGEN:TOTAL:${String(lines.length).padStart(4, '0')}`);
      this.payloadLines.set(lines);
    } catch {
      this.payloadLines.set([]);
    }
  }
  readonly downloadError = this.service.downloadError;

  readonly activeDiagram = computed(() =>
    this.diagramTab() === 'architecture'
      ? this.blueprint().diagrams.architecture
      : this.blueprint().diagrams.entityRelationship
  );

  readonly endpointGroups = computed(() => {
    const groups = new Map<string, EndpointSpec[]>();
    for (const endpoint of this.blueprint().endpoints) {
      const list = groups.get(endpoint.moduleName) ?? [];
      list.push(endpoint);
      groups.set(endpoint.moduleName, list);
    }

    return [...groups.entries()].map(([module, items]) => ({ module, items }));
  });

  download(kind: ExportKind): void {
    this.service.download(this.blueprint().id, kind);
  }

  /**
   * تحميل الـ blueprint كـ PDF: بنستخدم طباعة المتصفح مع print stylesheet مخصص،
   * فالنص العربي والـ SVG بيطلعوا حادين (نص حقيقي، مش صورة).
   */
  printPdf(): void {
    const previousTitle = document.title;
    const projectTitle = (this.blueprint().title ?? '').trim();
    document.title = projectTitle ? `Blueprint - ${projectTitle}` : 'Blueprint';

    const restore = (): void => {
      document.title = previousTitle;
      window.removeEventListener('afterprint', restore);
    };

    window.addEventListener('afterprint', restore);
    window.print();
    window.setTimeout(restore, 120000);
  }

  /**
   * تصدير بيانات الـ blueprint كـ JSON — ده اللي صفحة Generator بتقراه
   * (الـ PDF بيتعمل من طباعة المتصفح، فمش بنقدر ندمج جواه بيانات).
   */
  downloadJson(): void {
    const blueprint = this.blueprint();
    // اسم الملف بالإنجليزي عن قصد: Chrome بيرمي اسم ملف عربي وبيحطه "download".
    const slug = `blueprint-${blueprint.id.slice(0, 8)}`;
    const blob = new Blob([JSON.stringify(blueprint, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = slug + '.json';
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    window.setTimeout(() => {
      anchor.remove();
      URL.revokeObjectURL(url);
    }, 4000);
  }

  severityLabel(severity: string): string {
    return severity === 'high' ? 'مهم' : severity === 'medium' ? 'متوسط' : 'بسيط';
  }

  dependencyKindLabel(kind: string): string {
    return kind === 'event' ? 'event' : kind === 'read-model' ? 'read model' : 'sync';
  }
}
