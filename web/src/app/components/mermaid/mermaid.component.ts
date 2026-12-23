import { Component, Input, OnChanges, inject, signal } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';

type MermaidApi = {
  initialize: (config: Record<string, unknown>) => void;
  render: (id: string, code: string) => Promise<{ svg: string }>;
};

@Component({
  selector: 'app-mermaid',
  standalone: true,
  template: `
    <div class="mermaid-host" [innerHTML]="svg()"></div>
    @if (failed()) {
      <pre class="code-block">{{ code }}</pre>
    }
  `
})
export class MermaidComponent implements OnChanges {
  @Input({ required: true }) code = '';

  readonly svg = signal<SafeHtml>('');
  readonly failed = signal(false);

  private readonly sanitizer = inject(DomSanitizer);
  private api: MermaidApi | null = null;
  private counter = 0;

  async ngOnChanges(): Promise<void> {
    await this.render();
  }

  private async loadApi(): Promise<MermaidApi> {
    if (!this.api) {
      const module = await import('mermaid');
      const api = module.default as unknown as MermaidApi;
      api.initialize({
        startOnLoad: false,
        flowchart: { nodeSpacing: 40, rankSpacing: 55, curve: 'basis', htmlLabels: true },
        theme: 'base',
        securityLevel: 'strict',
        fontFamily: 'Cairo, Segoe UI, Tahoma, sans-serif',
        themeVariables: {
          background: '#0a1226',
          primaryColor: '#1e2a4d',
          primaryTextColor: '#e9edf9',
          primaryBorderColor: '#3b4d7a',
          lineColor: '#64748b',
          secondaryColor: '#16203d',
          tertiaryColor: '#101a33',
          fontSize: '14px'
        }
      });
      this.api = api;
    }

    return this.api;
  }

  private async render(): Promise<void> {
    if (!this.code) {
      this.svg.set('');
      return;
    }

    try {
      const api = await this.loadApi();
      this.counter += 1;
      const { svg } = await api.render(`mermaid-${this.counter}-${Date.now()}`, this.code);
      this.svg.set(this.sanitizer.bypassSecurityTrustHtml(svg));
      this.failed.set(false);
    } catch {
      this.failed.set(true);
    }
  }
}
