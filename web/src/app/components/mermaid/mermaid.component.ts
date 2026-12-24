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
          background: '#ffffff',
          primaryColor: '#eef2ff',
          primaryTextColor: '#101a2c',
          primaryBorderColor: '#c7d2fe',
          lineColor: '#64748b',
          secondaryColor: '#f8fafc',
          tertiaryColor: '#f1f5f9',
          mainBkg: '#eef2ff',
          nodeBorder: '#c7d2fe',
          clusterBkg: '#f8fafc',
          clusterBorder: '#dbe3f0',
          titleColor: '#101a2c',
          edgeLabelBackground: '#ffffff',
          textColor: '#101a2c',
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
