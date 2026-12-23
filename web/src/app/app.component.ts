import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <header class="site-header">
      <div class="wrap">
        <a class="brand" routerLink="/">
          <span class="brand-mark">B</span>
          <span class="brand-text">
            <strong>Blueprint</strong>
            <span>من فكرة مكتوبة لهندسة برمجية</span>
          </span>
        </a>
        <div class="header-actions">
          <span class="badge-soft">v1 · rule-based engine</span>
          <a class="badge-soft" href="/swagger" target="_blank" rel="noopener">API Docs</a>
        </div>
      </div>
    </header>

    <router-outlet />

    <footer class="site-footer">
      <div class="wrap">
        .NET 8 Web API + Angular · محرك التوليد وراء interface واحد، و LLM seam جاهز للتشغيل من الإعدادات
      </div>
    </footer>
  `
})
export class AppComponent {}
