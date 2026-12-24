import { Component, computed, inject, input, signal } from '@angular/core';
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

  severityLabel(severity: string): string {
    return severity === 'high' ? 'مهم' : severity === 'medium' ? 'متوسط' : 'بسيط';
  }

  dependencyKindLabel(kind: string): string {
    return kind === 'event' ? 'event' : kind === 'read-model' ? 'read model' : 'sync';
  }
}
