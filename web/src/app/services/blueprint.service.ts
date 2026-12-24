import { Injectable, signal } from '@angular/core';
import { Observable, of, throwError } from 'rxjs';
import {
  Blueprint,
  BlueprintListItem,
  ExportKind,
  GenerateBlueprintRequest,
  MetaOptions
} from '../models/blueprint.model';
import { ExportArtifact, buildExport, generateBlueprint, metaOptions } from '../engine';

const STORAGE_KEY = 'blueprint.history.v1';
const MAX_HISTORY = 20;

/**
 * نفس الـ service اللي الـ components بتستخدمه، بس مفيش HTTP خالص:
 * التوليد والتصدير بيتموا في المتصفح، والتاريخ بيتحفظ في localStorage.
 */
@Injectable({ providedIn: 'root' })
export class BlueprintService {
  readonly downloadError = signal<string | null>(null);

  options(): Observable<MetaOptions> {
    return of(metaOptions());
  }

  generate(request: GenerateBlueprintRequest): Observable<Blueprint> {
    try {
      const blueprint = generateBlueprint(request);
      this.save(blueprint);
      return of(blueprint);
    } catch (error) {
      return throwError(() => error);
    }
  }

  list(): Observable<BlueprintListItem[]> {
    return of(this.read().map(item => toListItem(item)));
  }

  get(id: string): Observable<Blueprint> {
    const blueprint = this.read().find(item => item.id === id);
    return blueprint ? of(blueprint) : throwError(() => new Error('الـ blueprint مش موجود في المتصفح ده.'));
  }

  remove(id: string): Observable<void> {
    this.write(this.read().filter(item => item.id !== id));
    return of(undefined);
  }

  download(id: string, kind: ExportKind): void {
    this.downloadError.set(null);

    const blueprint = this.read().find(item => item.id === id);
    if (!blueprint) {
      this.downloadError.set('مش قادر ألاقي الـ blueprint ده. جرّب تولّده تاني.');
      return;
    }

    try {
      triggerDownload(buildExport(blueprint, kind));
    } catch {
      this.downloadError.set('التحميل فشل. جرّب تاني.');
    }
  }

  static describeError(error: unknown): string {
    if (error instanceof Error && error.message) {
      return error.message;
    }

    return 'حدث خطأ غير متوقع. جرّب تاني.';
  }

  private save(blueprint: Blueprint): void {
    const history = [blueprint, ...this.read().filter(item => item.id !== blueprint.id)];
    this.write(history.slice(0, MAX_HISTORY));
  }

  private read(): Blueprint[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }

      const parsed = JSON.parse(raw) as unknown;
      return Array.isArray(parsed) ? (parsed as Blueprint[]) : [];
    } catch {
      return [];
    }
  }

  private write(items: Blueprint[]): void {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // المتصفح ممكن يمنع الـ storage (private mode) — التوليد نفسه شغال عادي.
    }
  }
}

function toListItem(blueprint: Blueprint): BlueprintListItem {
  return {
    id: blueprint.id,
    title: blueprint.title,
    projectTypeLabel: blueprint.projectTypeLabel,
    scaleLabel: blueprint.scaleLabel,
    createdAt: blueprint.createdAt,
    moduleCount: blueprint.summary.moduleCount,
    entityCount: blueprint.summary.entityCount,
    endpointCount: blueprint.summary.endpointCount,
    estimatedWeeks: blueprint.summary.totalWeeks,
    complexityLabel: blueprint.estimate.complexityLabel
  };
}

/** التحميل من غير سيرفر: blob URL + anchor — بيشتغل على الموبايل واللابتوب. */
function triggerDownload(artifact: ExportArtifact): void {
  const url = URL.createObjectURL(artifact.blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = artifact.filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();

  window.setTimeout(() => {
    anchor.remove();
    URL.revokeObjectURL(url);
  }, 4000);
}
