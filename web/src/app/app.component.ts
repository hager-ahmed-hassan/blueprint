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
          <a class="nav-link" routerLink="/generator">Generator</a>
          <span class="badge-soft badge-engine">v1 · rule-based engine</span>
        </div>
      </div>
    </header>

    <router-outlet />

    <footer class="site-footer">
      <div class="wrap">
        Angular · محرك التوليد شغال بالكامل في المتصفح، من غير سيرفر — نفس محرك الـ .NET 8 API
      </div>
    </footer>
  `
})
export class AppComponent {}
