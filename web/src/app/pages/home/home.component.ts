import { Component, OnInit, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { BlueprintViewComponent } from '../../components/blueprint-view/blueprint-view.component';
import { Blueprint, BlueprintListItem, MetaOptions } from '../../models/blueprint.model';
import { BlueprintService } from '../../services/blueprint.service';

interface Example {
  label: string;
  description: string;
}

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, BlueprintViewComponent],
  templateUrl: './home.component.html'
})
export class HomeComponent implements OnInit {
  private readonly formBuilder = inject(NonNullableFormBuilder);
  private readonly service = inject(BlueprintService);

  readonly form = this.formBuilder.group({
    description: ['', [Validators.required, Validators.minLength(15), Validators.maxLength(4000)]],
    projectType: ['auto'],
    scale: ['medium']
  });

  readonly options = signal<MetaOptions | null>(null);
  readonly history = signal<BlueprintListItem[]>([]);
  readonly blueprint = signal<Blueprint | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);

  readonly examples: Example[] = [
    {
      label: 'متجر إلكتروني',
      description:
        'عايزة أبني متجر إلكتروني لبيع الملابس، العميل يشوف المنتجات ويضيف للسلة ويعمل طلب ويدفع أونلاين بالفيزا، وأنا أدير المنتجات والمخزون والتصنيفات والشحن، ومحتاج تقارير مبيعات وتقييمات من العملاء.'
    },
    {
      label: 'حجز عيادة',
      description:
        'نظام حجز لعيادة أسنان فيه دكاترة وخدمات ومواعيد متاحة، المريض يحجز ميعاد ويدفع عربون، والاستقبال يقدر يأجل أو يلغي الحجز، ومحتاج تقارير بالحجوزات والإيرادات.'
    },
    {
      label: 'منصة كورسات',
      description:
        'منصة كورسات أونلاين، المدرب ينشر كورس فيه دروس فيديو واختبارات، والطالب يشترك ويتابع تقدمه وياخد شهادة، مع مراجعات وتقييمات للكورسات.'
    },
    {
      label: 'إدارة مهام',
      description:
        'أداة إدارة مهام للفرق فيها مشاريع ومهام بحالات وأولويات وتعليقات ومرفقات، ولوحة board لكل مشروع، وأعضاء فريق بأدوار.'
    }
  ];

  ngOnInit(): void {
    this.service.options().subscribe({
      next: options => this.options.set(options),
      error: () => this.options.set(null)
    });
    this.loadHistory();
  }

  useExample(example: Example): void {
    this.form.patchValue({ description: example.description });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.error.set('الوصف لازم يكون 15 حرف على الأقل.');
      return;
    }

    this.loading.set(true);
    this.error.set(null);

    this.service.generate(this.form.getRawValue()).subscribe({
      next: blueprint => {
        this.blueprint.set(blueprint);
        this.loading.set(false);
        this.loadHistory();
        setTimeout(() => window.scrollTo({ top: 320, behavior: 'smooth' }), 60);
      },
      error: error => {
        this.error.set(BlueprintService.describeError(error));
        this.loading.set(false);
      }
    });
  }

  private loadHistory(): void {
    this.service.list().subscribe({
      next: items => this.history.set(items),
      error: () => this.history.set([])
    });
  }
}
