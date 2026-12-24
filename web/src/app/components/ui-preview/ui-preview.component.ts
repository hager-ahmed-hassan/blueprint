import { Component, ElementRef, computed, inject, input, signal } from '@angular/core';
import { Blueprint, EntitySpec, PropertySpec } from '../../models/blueprint.model';
import { UI_PREVIEW_CSS } from './ui-preview.styles';

type ScreenKind = 'dashboard' | 'list' | 'form' | 'details';
type FrameKind = 'laptop' | 'mobile';

interface FieldView {
  name: string;
  hint: string;
  kind: 'text' | 'number' | 'date' | 'datetime' | 'select' | 'toggle' | 'textarea';
  value: string;
  required: boolean;
  wide: boolean;
}

/**
 * معاينة شكل الواجهة: أربع شاشات (Dashboard / List / Form / Details)
 * مرسومة من بيانات الـ blueprint نفسها — الحقول والعلاقات والأرقام كلها حقيقية.
 */
@Component({
  selector: 'app-ui-preview',
  standalone: true,
  template: `
    <div class="ui-preview">
      <div class="ui-toolbar">
        <div class="ui-toolbar-group">
          <label class="ui-toolbar-label" for="ui-entity">الـ Entity</label>
          <select id="ui-entity" (change)="entityName.set($any($event.target).value)">
            @for (item of blueprint().entities; track item.name) {
              <option [value]="item.name" [selected]="item.name === entity().name">{{ item.name }}</option>
            }
          </select>
        </div>

        <div class="ui-toolbar-group">
          <div class="ui-frame-toggle">
            <button type="button" class="ghost" [class.on]="frame() === 'laptop'" (click)="frame.set('laptop')">لاب</button>
            <button type="button" class="ghost" [class.on]="frame() === 'mobile'" (click)="frame.set('mobile')">موبايل</button>
          </div>

          <button type="button" class="ghost" (click)="downloadPng()">تحميل الشاشة PNG</button>
        </div>
      </div>

      <div class="ui-screen-tabs">
        @for (item of screens; track item.key) {
          <button type="button" [class.active]="screen() === item.key" (click)="screen.set(item.key)">{{ item.label }}</button>
        }
      </div>

      <div class="ui-screen" [class.active]="screen() === 'dashboard'">
        <div class="ui-frame" [class.laptop]="frame() === 'laptop'" [class.mobile]="frame() === 'mobile'">
          <div class="ui-chrome">
            <span class="dot red"></span><span class="dot amber"></span><span class="dot green"></span>
            <span class="ui-url">{{ appHost() }}/dashboard</span>
          </div>
          <div class="ui-body">
            <aside class="ui-nav">
              <div class="ui-brand"><span class="ui-mark">B</span><span>{{ shortTitle() }}</span></div>
              @for (module of blueprint().modules; track module.key; let first = $first) {
                <div class="ui-nav-item" [class.on]="first"><span class="ico"></span>{{ module.name }}</div>
              }
            </aside>
            <main class="ui-main">
              <div class="ui-topbar">
                <div>
                  <h3>لوحة التحكم</h3>
                  <p>{{ blueprint().scaleLabel }} · {{ blueprint().summary.entityCount }} entities</p>
                </div>
                <button type="button" class="ui-btn">إضافة {{ entity().name }}</button>
              </div>

              <div class="ui-kpis">
                @for (kpi of kpis(); track kpi.label) {
                  <div class="ui-kpi"><span>{{ kpi.label }}</span><b>{{ kpi.value }}</b><i>{{ kpi.hint }}</i></div>
                }
              </div>

              <div class="ui-card">
                <div class="ui-card-head">
                  <h4>API Endpoints لكل module</h4>
                  <span class="ui-pill">{{ blueprint().summary.endpointCount }} endpoint</span>
                </div>
                <div class="ui-bars">
                  @for (bar of moduleBars(); track bar.name) {
                    <div class="ui-bar">
                      <span class="ui-bar-label">{{ bar.name }}</span>
                      <div class="ui-bar-track"><div class="ui-bar-fill" [style.width.%]="bar.percent"></div></div>
                      <b>{{ bar.count }}</b>
                    </div>
                  }
                </div>
              </div>

              <div class="ui-card">
                <div class="ui-card-head"><h4>أحدث {{ entity().name }}</h4><span class="ui-pill">آخر 4</span></div>
                <table class="ui-table">
                  <thead>
                    <tr>
                      @for (column of listColumns(); track column) { <th>{{ column }}</th> }
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of dashboardRows(); track $index) {
                      <tr>
                        @for (column of listColumns(); track column) { <td>{{ row[column] }}</td> }
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </main>
          </div>
          <div class="ui-tabbar"><b>لوحة</b><span>{{ entity().name }}</span><span>تقارير</span><span>حسابي</span></div>
        </div>
      </div>

      <div class="ui-screen" [class.active]="screen() === 'list'">
        <div class="ui-frame" [class.laptop]="frame() === 'laptop'" [class.mobile]="frame() === 'mobile'">
          <div class="ui-chrome">
            <span class="dot red"></span><span class="dot amber"></span><span class="dot green"></span>
            <span class="ui-url">{{ appHost() }}/{{ resourcePath() }}</span>
          </div>
          <div class="ui-body">
            <aside class="ui-nav">
              <div class="ui-brand"><span class="ui-mark">B</span><span>{{ shortTitle() }}</span></div>
              @for (module of blueprint().modules; track module.key) {
                <div class="ui-nav-item" [class.on]="module.key === entity().moduleKey"><span class="ico"></span>{{ module.name }}</div>
              }
            </aside>
            <main class="ui-main">
              <div class="ui-topbar">
                <div>
                  <h3>{{ entity().name }}</h3>
                  <p>{{ entity().description }}</p>
                </div>
                <div class="ui-tools">
                  <span class="ui-search">بحث…</span>
                  <button type="button" class="ui-btn">+ إضافة</button>
                </div>
              </div>

              <div class="ui-card">
                <table class="ui-table">
                  <thead>
                    <tr>
                      @for (column of listColumns(); track column) { <th>{{ column }}</th> }
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (row of listRows(); track $index) {
                      <tr>
                        @for (column of listColumns(); track column) { <td>{{ row[column] }}</td> }
                        <td><span class="ui-link">تفاصيل</span></td>
                      </tr>
                    }
                  </tbody>
                </table>
                <div class="ui-pager"><span class="on">1</span><span>2</span><span>3</span><span>التالي ›</span></div>
              </div>
              <p class="ui-note">الأعمدة طالعة من properties الـ {{ entity().name }}، والصفوف بيانات تجريبية بشكل الحقول.</p>
            </main>
          </div>
          <div class="ui-tabbar"><span>لوحة</span><b>{{ entity().name }}</b><span>تقارير</span><span>حسابي</span></div>
        </div>
      </div>

      <div class="ui-screen" [class.active]="screen() === 'form'">
        <div class="ui-frame" [class.laptop]="frame() === 'laptop'" [class.mobile]="frame() === 'mobile'">
          <div class="ui-chrome">
            <span class="dot red"></span><span class="dot amber"></span><span class="dot green"></span>
            <span class="ui-url">{{ appHost() }}/{{ resourcePath() }}/new</span>
          </div>
          <div class="ui-body">
            <aside class="ui-nav">
              <div class="ui-brand"><span class="ui-mark">B</span><span>{{ shortTitle() }}</span></div>
              @for (module of blueprint().modules; track module.key) {
                <div class="ui-nav-item" [class.on]="module.key === entity().moduleKey"><span class="ico"></span>{{ module.name }}</div>
              }
            </aside>
            <main class="ui-main">
              <div class="ui-topbar">
                <div>
                  <h3>{{ entity().name }} جديد</h3>
                  <p>الحقول وأدوات الإدخال مبنية على نوع كل property</p>
                </div>
                <button type="button" class="ui-btn ghost">إلغاء</button>
              </div>

              <div class="ui-card ui-form">
                @for (field of formFields(); track field.name) {
                  <label class="ui-field" [class.wide]="field.wide">
                    <span>{{ field.name }}@if (field.required) {<i>*</i>}</span>
                    @if (field.kind === 'textarea') {
                      <textarea rows="2" readonly>{{ field.value }}</textarea>
                    } @else if (field.kind === 'select') {
                      <select><option>{{ field.value }}</option></select>
                    } @else if (field.kind === 'toggle') {
                      <span class="ui-switch" [class.on]="field.value === 'نعم'"></span>
                    } @else if (field.kind === 'date') {
                      <input type="date" [value]="field.value" readonly />
                    } @else if (field.kind === 'datetime') {
                      <input type="datetime-local" [value]="field.value" readonly />
                    } @else {
                      <input [type]="field.kind" [value]="field.value" readonly />
                    }
                    <small>{{ field.hint }}</small>
                  </label>
                }
                <div class="ui-actions">
                  <button type="button" class="ui-btn">حفظ</button>
                  <button type="button" class="ui-btn ghost">إلغاء</button>
                </div>
              </div>
            </main>
          </div>
          <div class="ui-tabbar"><span>لوحة</span><span>{{ entity().name }}</span><span>تقارير</span><span>حسابي</span></div>
        </div>
      </div>

      <div class="ui-screen" [class.active]="screen() === 'details'">
        <div class="ui-frame" [class.laptop]="frame() === 'laptop'" [class.mobile]="frame() === 'mobile'">
          <div class="ui-chrome">
            <span class="dot red"></span><span class="dot amber"></span><span class="dot green"></span>
            <span class="ui-url">{{ appHost() }}/{{ resourcePath() }}/1</span>
          </div>
          <div class="ui-body">
            <aside class="ui-nav">
              <div class="ui-brand"><span class="ui-mark">B</span><span>{{ shortTitle() }}</span></div>
              @for (module of blueprint().modules; track module.key) {
                <div class="ui-nav-item" [class.on]="module.key === entity().moduleKey"><span class="ico"></span>{{ module.name }}</div>
              }
            </aside>
            <main class="ui-main">
              <div class="ui-topbar">
                <div>
                  <h3>{{ entity().name }} · {{ detailTitle() }}</h3>
                  <p>{{ entity().description }}</p>
                </div>
                <div class="ui-tools">
                  <button type="button" class="ui-btn ghost">تعديل</button>
                  <button type="button" class="ui-btn">حفظ</button>
                </div>
              </div>

              <div class="ui-cols">
                <div class="ui-card">
                  <div class="ui-card-head"><h4>البيانات</h4><span class="ui-pill">{{ entity().properties.length }} حقل</span></div>
                  <dl class="ui-dl">
                    @for (item of detailProps(); track item.label) {
                      <div><dt>{{ item.label }}</dt><dd>{{ item.value }}</dd></div>
                    }
                  </dl>
                </div>
                <div class="ui-card">
                  <div class="ui-card-head"><h4>العلاقات</h4><span class="ui-pill">{{ entity().relationships.length }}</span></div>
                  @for (rel of detailRelations(); track rel.target + rel.kind) {
                    <div class="ui-rel"><span>{{ rel.target }}</span><b>{{ rel.count }}</b><small>{{ rel.kind }}</small></div>
                  }
                  @if (entity().relationships.length === 0) {
                    <p class="ui-note">الـ entity دي مش مربوطة بحاجة.</p>
                  }
                </div>
              </div>
            </main>
          </div>
          <div class="ui-tabbar"><span>لوحة</span><span>{{ entity().name }}</span><span>تقارير</span><span>حسابي</span></div>
        </div>
      </div>

      <p class="ui-note">
        الشاشات دي مقترح لشكل الواجهة مبني على {{ blueprint().summary.moduleCount }} modules و
        {{ blueprint().summary.entityCount }} entities و {{ blueprint().summary.endpointCount }} endpoints من الـ blueprint.
      </p>
    </div>
  `,
  styles: [UI_PREVIEW_CSS]
})
export class UiPreviewComponent {
  readonly blueprint = input.required<Blueprint>();

  readonly screen = signal<ScreenKind>('dashboard');
  readonly frame = signal<FrameKind>('laptop');
  readonly entityName = signal<string>('');

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  readonly screens: { key: ScreenKind; label: string }[] = [
    { key: 'dashboard', label: 'لوحة التحكم' },
    { key: 'list', label: 'قائمة / جدول' },
    { key: 'form', label: 'إضافة / تعديل' },
    { key: 'details', label: 'تفاصيل' }
  ];

  readonly entity = computed<EntitySpec>(() => {
    const list = this.blueprint().entities;
    const chosen = list.find(item => item.name === this.entityName());
    return chosen ?? list[0];
  });

  readonly shortTitle = computed(() => this.blueprint().title || 'Blueprint');

  readonly appHost = computed(() => {
    const slug = (this.blueprint().projectTypeKey || 'app').replace(/[^a-z0-9-]/gi, '');
    return `app.${slug}.local`;
  });

  readonly resourcePath = computed(() => pluralize(this.entity().name));

  readonly kpis = computed(() => {
    const summary = this.blueprint().summary;
    return [
      { label: 'Modules', value: summary.moduleCount, hint: 'وحدة في النظام' },
      { label: 'Entities', value: summary.entityCount, hint: 'جدول في الـ database' },
      { label: 'Endpoints', value: summary.endpointCount, hint: 'REST endpoint' },
      { label: 'أسابيع', value: summary.totalWeeks, hint: 'مدة التنفيذ' }
    ];
  });

  readonly moduleBars = computed(() => {
    const counts = new Map<string, number>();
    for (const endpoint of this.blueprint().endpoints) {
      counts.set(endpoint.moduleName, (counts.get(endpoint.moduleName) ?? 0) + 1);
    }

    const entries = [...counts.entries()].sort((left, right) => right[1] - left[1]).slice(0, 6);
    const max = entries.length > 0 ? entries[0][1] : 1;
    return entries.map(([name, count]) => ({ name, count, percent: Math.round((count / max) * 100) }));
  });

  readonly listColumns = computed(() => {
    const props = this.entity().properties;
    const named = props.find(property => /name|title/i.test(property.name));
    const columns = [named?.name ?? props[0]?.name, ...props.filter(property => property !== named).map(p => p.name)];
    return columns.filter((column): column is string => !!column).slice(0, 5);
  });

  readonly listRows = computed(() => {
    const props = this.entity().properties;
    const rows: Record<string, string>[] = [];
    for (let index = 0; index < 5; index++) {
      const row: Record<string, string> = {};
      for (const property of props) {
        row[property.name] = sampleValue(property, index);
      }
      rows.push(row);
    }
    return rows;
  });

  readonly dashboardRows = computed(() => this.listRows().slice(0, 4));

  readonly formFields = computed<FieldView[]>(() =>
    this.entity()
      .properties.filter(property => !property.isKey)
      .slice(0, 8)
      .map(property => ({
        name: property.name,
        hint: property.note,
        kind: fieldKind(property),
        value: fieldValue(property),
        required: property.required,
        wide: fieldKind(property) === 'textarea'
      }))
  );

  readonly detailProps = computed(() =>
    this.entity()
      .properties.slice(0, 7)
      .map(property => ({ label: property.name, value: sampleValue(property, 0) }))
  );

  readonly detailRelations = computed(() =>
    this.entity().relationships.map(relationship => ({
      target: relationship.target,
      kind: relationship.kind,
      count: 1 + (relationship.target.length % 4)
    }))
  );

  readonly detailTitle = computed(() => {
    const props = this.entity().properties;
    const named = props.find(property => /name|title/i.test(property.name)) ?? props[0];
    return named ? sampleValue(named, 0) : 'سجل';
  });

  /**
   * تحميل الشاشة الحالية PNG. بنرسم الشاشة على canvas بنفسنا (مستطيلات ونصوص)
   * لأن Chrome بيعتبر أي SVG فيه foreignObject "tainted" ويرفض تصديره كـ PNG.
   */
  downloadPng(): void {
    const root = this.host.nativeElement as HTMLElement;
    const frameEl = root.querySelector('.ui-screen.active .ui-frame') as HTMLElement | null;
    if (!frameEl) {
      return;
    }

    const box = frameEl.getBoundingClientRect();
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(box.width * scale);
    canvas.height = Math.round(box.height * scale);

    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }

    context.scale(scale, scale);
    context.fillStyle = '#ffffff';
    context.fillRect(0, 0, box.width, box.height);
    context.textBaseline = 'middle';
    this.paint(context, frameEl, box);

    canvas.toBlob(blob => {
      if (!blob) {
        return;
      }
      const fileName = `ui-${this.entity().name.toLowerCase()}-${this.screen()}.png`;
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = fileName;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      window.setTimeout(() => {
        anchor.remove();
        URL.revokeObjectURL(url);
      }, 5000);
    }, 'image/png');
  }

  private paint(context: CanvasRenderingContext2D, element: Element, root: DOMRect): void {
    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return;
    }

    const box = element.getBoundingClientRect();
    if (box.width < 1 || box.height < 1) {
      return;
    }

    const x = box.left - root.left;
    const y = box.top - root.top;
    const radius = Math.min(parseFloat(style.borderTopLeftRadius) || 0, box.height / 2);
    const background = style.backgroundColor;
    const gradient = style.backgroundImage !== 'none';

    if (gradient) {
      context.fillStyle = '#6366f1';
      trace(context, x, y, box.width, box.height, radius);
      context.fill();
    } else if (background && background !== 'rgba(0, 0, 0, 0)' && background !== 'transparent') {
      context.fillStyle = background;
      trace(context, x, y, box.width, box.height, radius);
      context.fill();
    }

    const borderWidth = parseFloat(style.borderTopWidth) || 0;
    if (borderWidth > 0 && style.borderTopStyle !== 'none') {
      context.strokeStyle = style.borderTopColor;
      context.lineWidth = borderWidth;
      trace(context, x + borderWidth / 2, y + borderWidth / 2, box.width - borderWidth, box.height - borderWidth, radius);
      context.stroke();
    }

    const own = Array.from(element.childNodes)
      .filter(node => node.nodeType === 3)
      .map(node => (node.textContent ?? '').trim())
      .filter(Boolean)
      .join(' ');

    if (own) {
      const fontSize = parseFloat(style.fontSize) || 12;
      const weight = style.fontWeight || '400';
      const family = style.fontFamily || 'sans-serif';
      context.font = `${weight} ${fontSize}px ${family}`;
      context.fillStyle = style.color || '#101a2c';
      const padStart = (parseFloat(style.paddingInlineStart) || parseFloat(style.paddingLeft) || 0);
      const padEnd = (parseFloat(style.paddingInlineEnd) || parseFloat(style.paddingRight) || 0);
      const maxWidth = Math.max(10, box.width - padStart - padEnd);
      const align = style.textAlign;

      if (align === 'center') {
        context.textAlign = 'center';
        context.fillText(own, x + box.width / 2, y + box.height / 2, maxWidth);
      } else if (align === 'right' || align === 'end') {
        context.textAlign = 'right';
        context.fillText(own, x + box.width - padEnd, y + box.height / 2, maxWidth);
      } else {
        context.textAlign = 'left';
        context.fillText(own, x + padStart, y + box.height / 2, maxWidth);
      }
    }

    for (const child of Array.from(element.children)) {
      this.paint(context, child, root);
    }
  }
}

function trace(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, radius: number): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}

function pluralize(name: string): string {
  const lower = name.toLowerCase();
  if (lower.endsWith('y') && !'aeiou'.includes(lower[lower.length - 2])) {
    return lower.slice(0, -1) + 'ies';
  }
  if (/(s|x|ch|sh)$/.test(lower)) {
    return lower + 'es';
  }
  return lower + 's';
}

function fieldKind(property: PropertySpec): FieldView['kind'] {
  const type = property.type.replace(/\?+$/, '');
  const name = property.name.toLowerCase();
  if (type === 'bool') {
    return 'toggle';
  }
  if (type === 'int' || type === 'long' || type === 'decimal' || type === 'double' || type === 'float') {
    return 'number';
  }
  if (type === 'DateOnly') {
    return 'date';
  }
  if (type === 'DateTime' || type === 'DateTimeOffset') {
    return 'datetime';
  }
  if (/status|state|role|priority|type|kind/.test(name)) {
    return 'select';
  }
  if (/description|body|note|content|comment|summary|address/.test(name)) {
    return 'textarea';
  }
  return 'text';
}

function fieldValue(property: PropertySpec): string {
  const kind = fieldKind(property);
  if (kind === 'select') {
    const options = property.note.split('/').map(part => part.trim()).filter(Boolean);
    return options.length > 1 ? options[0] : 'افتراضي';
  }
  if (kind === 'date') {
    return '2026-12-15';
  }
  if (kind === 'datetime') {
    return '2026-12-15T10:30';
  }
  if (kind === 'toggle') {
    return 'نعم';
  }
  return sampleValue(property, 0);
}

function sampleValue(property: PropertySpec, index: number): string {
  const type = property.type.replace(/\?+$/, '');
  const name = property.name.toLowerCase();
  const serial = index + 1;

  if (type === 'Guid') {
    return `${name.slice(0, 2)}-${(1041 + index * 37).toString(16)}`;
  }
  if (type === 'int' || type === 'long') {
    return String(serial * 7);
  }
  if (type === 'decimal' || type === 'double' || type === 'float') {
    return (serial * 149.5).toFixed(2);
  }
  if (type === 'bool') {
    return index % 2 === 0 ? 'نعم' : 'لا';
  }
  if (type === 'DateOnly') {
    return `2026-12-${String(10 + index).padStart(2, '0')}`;
  }
  if (type === 'DateTime' || type === 'DateTimeOffset') {
    return `2026-12-${String(10 + index).padStart(2, '0')} 14:0${index}`;
  }
  if (/status|state/.test(name)) {
    const options = property.note.split('/').map(part => part.trim()).filter(Boolean);
    return options.length > 0 ? options[index % options.length] : `حالة ${serial}`;
  }
  if (/email/.test(name)) {
    return `user${serial}@example.com`;
  }
  if (/phone|mobile/.test(name)) {
    return `+20 100 000 0${serial}0`;
  }
  if (/slug|url/.test(name)) {
    return `item-${serial}`;
  }
  if (/number|code/.test(name)) {
    return `INV-10${serial}`;
  }
  return `${property.name} ${serial}`;
}
