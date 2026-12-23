import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Observable } from 'rxjs';
import {
  Blueprint,
  BlueprintListItem,
  ExportKind,
  GenerateBlueprintRequest,
  MetaOptions
} from '../models/blueprint.model';

@Injectable({ providedIn: 'root' })
export class BlueprintService {
  private readonly http = inject(HttpClient);
  private readonly base = '/api';

  readonly downloadError = signal<string | null>(null);

  options(): Observable<MetaOptions> {
    return this.http.get<MetaOptions>(`${this.base}/meta/options`);
  }

  generate(request: GenerateBlueprintRequest): Observable<Blueprint> {
    return this.http.post<Blueprint>(`${this.base}/blueprints`, request);
  }

  list(): Observable<BlueprintListItem[]> {
    return this.http.get<BlueprintListItem[]>(`${this.base}/blueprints`);
  }

  get(id: string): Observable<Blueprint> {
    return this.http.get<Blueprint>(`${this.base}/blueprints/${id}`);
  }

  remove(id: string): Observable<void> {
    return this.http.delete<void>(`${this.base}/blueprints/${id}`);
  }

  download(id: string, kind: ExportKind): void {
    this.downloadError.set(null);
    this.http
      .get(`${this.base}/blueprints/${id}/exports/${kind}`, { observe: 'response', responseType: 'blob' })
      .subscribe({
        next: (response) => {
          const blob = response.body;
          if (!blob) {
            return;
          }

          const filename = this.filenameFrom(response.headers.get('content-disposition')) ?? `blueprint-${kind}`;
          const url = URL.createObjectURL(blob);
          const anchor = document.createElement('a');
          anchor.href = url;
          anchor.download = filename;
          anchor.click();
          URL.revokeObjectURL(url);
        },
        error: () => this.downloadError.set('التحميل فشل. جرّب تاني.')
      });
  }

  static describeError(error: unknown): string {
    const httpError = error as HttpErrorResponse;
    if (httpError?.status === 0) {
      return 'مش قادر أوصل للـ API. تأكد إن الـ API شغال (dotnet run) على المنفذ 5080.';
    }

    const body = httpError?.error;
    if (body?.errors && typeof body.errors === 'object') {
      const first = Object.values(body.errors)[0];
      if (Array.isArray(first) && first.length > 0) {
        return String(first[0]);
      }
    }

    return body?.detail ?? body?.title ?? 'حدث خطأ غير متوقع. جرّب تاني.';
  }

  private filenameFrom(header: string | null): string | null {
    if (!header) {
      return null;
    }

    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(header);
    return match ? decodeURIComponent(match[1]) : null;
  }
}
