import { Component, computed, inject, input, signal } from '@angular/core';
import { Blueprint, EndpointSpec, ExportKind } from '../../models/blueprint.model';
import { BlueprintService } from '../../services/blueprint.service';
import { MermaidComponent } from '../mermaid/mermaid.component';

@Component({
  selector: 'app-blueprint-view',
  standalone: true,
  imports: [MermaidComponent],
  templateUrl: './blueprint-view.component.html'
})
export class BlueprintViewComponent {
  readonly blueprint = input.required<Blueprint>();

  private readonly service = inject(BlueprintService);

  readonly diagramTab = signal<'architecture' | 'erd'>('architecture');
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

  severityLabel(severity: string): string {
    return severity === 'high' ? 'مهم' : severity === 'medium' ? 'متوسط' : 'بسيط';
  }

  dependencyKindLabel(kind: string): string {
    return kind === 'event' ? 'event' : kind === 'read-model' ? 'read model' : 'sync';
  }
}
