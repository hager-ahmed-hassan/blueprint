import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { BlueprintViewComponent } from '../../components/blueprint-view/blueprint-view.component';
import { Blueprint } from '../../models/blueprint.model';
import { BlueprintService } from '../../services/blueprint.service';

@Component({
  selector: 'app-blueprint-page',
  standalone: true,
  imports: [RouterLink, BlueprintViewComponent],
  template: `
    <main class="wrap" style="padding-top: 28px">
      <a routerLink="/" class="muted" style="font-size: 13px">→ رجوع للفكرة</a>

      @if (loading()) {
        <div class="card skeleton" style="margin-top: 20px">
          <div></div>
          <div></div>
          <div></div>
        </div>
      } @else if (error()) {
        <div class="card" style="margin-top: 20px">
          <p class="error">{{ error() }}</p>
        </div>
      } @else {
        @if (blueprint(); as loaded) {
          <app-blueprint-view [blueprint]="loaded" />
        }
      }
    </main>
  `
})
export class BlueprintPageComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly service = inject(BlueprintService);

  readonly blueprint = signal<Blueprint | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (!id) {
      this.error.set('الـ id مش موجود في الرابط.');
      this.loading.set(false);
      return;
    }

    this.service.get(id).subscribe({
      next: blueprint => {
        this.blueprint.set(blueprint);
        this.loading.set(false);
      },
      error: error => {
        this.error.set(BlueprintService.describeError(error));
        this.loading.set(false);
      }
    });
  }
}
