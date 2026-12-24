/**
 * مولّد الموقع: بياخد Blueprint وبيطلّع موقع ستاتيك كامل (HTML/CSS/JS) من غير أي مكتبات.
 * الملفات اللي بتطلع: index.html, styles.css, data.js, app.js, README.md
 */

import { Blueprint, EntitySpec, PropertySpec } from '../models/blueprint.model';

export interface SiteFile {
  name: string;
  content: string;
}

export type FieldKind = 'text' | 'textarea' | 'number' | 'date' | 'datetime' | 'bool' | 'select';

interface SiteField {
  name: string;
  kind: FieldKind;
  required: boolean;
  isKey: boolean;
  options: string[];
}

interface SiteEntity {
  name: string;
  module: string;
  description: string;
  fields: SiteField[];
  relations: { kind: string; target: string }[];
}

export function fieldKind(property: PropertySpec): FieldKind {
  const type = property.type.replace(/\?+$/, '');
  const name = property.name.toLowerCase();
  if (type === 'bool') {
    return 'bool';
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

function fieldOptions(property: PropertySpec): string[] {
  const parts = property.note.split('/').map(part => part.trim()).filter(Boolean);
  return parts.length > 1 && parts.every(part => part.length <= 24) ? parts : [];
}

function toSiteEntity(entity: EntitySpec): SiteEntity {
  return {
    name: entity.name,
    module: entity.moduleName,
    description: entity.description,
    fields: entity.properties.map(property => ({
      name: property.name,
      kind: fieldKind(property),
      required: property.required,
      isKey: property.isKey,
      options: fieldOptions(property)
    })),
    relations: entity.relationships.map(relationship => ({ kind: relationship.kind, target: relationship.target }))
  };
}

export function siteSlug(blueprint: Blueprint): string {
  // أسماء الملفات بالإنجليزي: بعض المتصفحات بترمي الاسم العربي وتسميه "download".
  return 'blueprint-' + blueprint.id.slice(0, 8) + '-site';
}

export function buildSite(blueprint: Blueprint): SiteFile[] {
  const entities = blueprint.entities.map(toSiteEntity);
  const data = {
    project: {
      title: blueprint.title,
      description: blueprint.description,
      scale: blueprint.scaleLabel,
      complexity: blueprint.estimate.complexityLabel,
      weeks: blueprint.estimate.estimatedWeeks,
      modules: blueprint.modules.map(module => ({ key: module.key, name: module.name, purpose: module.purpose })),
      endpoints: blueprint.endpoints.map(endpoint => ({ module: endpoint.moduleName, method: endpoint.method, path: endpoint.path })),
      summary: blueprint.summary
    },
    entities
  };

  return [
    { name: 'index.html', content: buildIndexHtml(blueprint) },
    { name: 'styles.css', content: SITE_CSS },
    { name: 'data.js', content: 'window.BLUEPRINT_SITE = ' + JSON.stringify(data, null, 2) + ';\n' },
    { name: 'app.js', content: SITE_APP_JS },
    { name: 'README.md', content: buildReadme(blueprint, entities) }
  ];
}

/** نسخة صفحة واحدة للمعاينة جوه iframe. */
export function buildPreviewHtml(files: SiteFile[]): string {
  const pick = (name: string): string => files.find(file => file.name === name)?.content ?? '';
  return pick('index.html')
    .replace('<link rel="stylesheet" href="styles.css">', '<style>\n' + pick('styles.css') + '\n</style>')
    .replace('<script src="data.js"></script>', '<script>\n' + pick('data.js') + '\n</script>')
    .replace('<script src="app.js"></script>', '<script>\n' + pick('app.js') + '\n</script>');
}

function buildIndexHtml(blueprint: Blueprint): string {
  const title = escapeHtml(blueprint.title);
  return [
    '<!doctype html>',
    '<html lang="ar" dir="rtl">',
    '<head>',
    '  <meta charset="utf-8">',
    '  <meta name="viewport" content="width=device-width, initial-scale=1">',
    '  <title>' + title + '</title>',
    '  <link rel="stylesheet" href="styles.css">',
    '</head>',
    '<body>',
    '  <header class="top">',
    '    <div class="top-inner">',
    '      <a class="brand" href="#/">',
    '        <span class="mark">B</span>',
    '        <span class="brand-text"><strong>' + title + '</strong><small>نسخة تجريبية مولّدة من Blueprint</small></span>',
    '      </a>',
    '      <nav class="top-nav" id="top-nav"></nav>',
    '    </div>',
    '  </header>',
    '',
    '  <main id="app" class="wrap"></main>',
    '',
    '  <footer class="foot">موقع ستاتيك · كل البيانات بتتحفظ في المتصفح (localStorage) · من غير سيرفر</footer>',
    '',
    '  <script src="data.js"></script>',
    '  <script src="app.js"></script>',
    '</body>',
    '</html>',
    ''
  ].join('\n');
}

function buildReadme(blueprint: Blueprint, entities: SiteEntity[]): string {
  return [
    '# ' + blueprint.title,
    '',
    'موقع ستاتيك مولّد من Blueprint — من غير أي مكتبات خارجية ومن غير build.',
    '',
    '## إزاي تفتحه',
    '1. فك ضغط الـ ZIP.',
    '2. دوس دبل كليك على `index.html` (أو افتحه من المتصفح).',
    '3. خلاص — مفيش npm ولا سيرفر.',
    '',
    '## الملفات',
    '- `index.html` — هيكل الصفحة (header + main + footer).',
    '- `styles.css` — كل التصميم (فاتح، RTL، وبيتظبط على الموبايل).',
    '- `data.js` — بيانات المشروع: المشروع، الوحدات، الـ entities وحقولها، والـ endpoints.',
    '- `app.js` — الراوتر والقراءة والكتابة في localStorage والشاشات الأربعة.',
    '',
    '## الشاشات',
    '- لوحة تحكم: أرقام المشروع وعدد الـ endpoints لكل module وعدد سجلات كل entity.',
    '- قائمة: جدول بأعمدة الـ entity.',
    '- إضافة / تعديل: فورم بأداة إدخال مناسبة لكل نوع حقل.',
    '- تفاصيل: السجل وعلاقاته.',
    '',
    '## إضافة أو تعديل البيانات',
    'كل حاجة بتتحفظ في `localStorage` تحت مفتاح `bpsite:<اسم المشروع>:<اسم الـ entity>`.',
    'لو عايز ترجّع البيانات الأصلية، امسح المفتاح ده من المتصفح (Application → Local Storage) واعمل refresh.',
    '',
    '## الـ entities في النسخة دي',
    ...entities.map(entity => '- ' + entity.name + ' (' + entity.module + ') — ' + entity.fields.length + ' حقل'),
    ''
  ].join('\n');
}

function escapeHtml(value: string): string {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const SITE_CSS = `:root {
  --bg: #f5f7fb;
  --card: #ffffff;
  --border: #e2e8f2;
  --text: #101a2c;
  --muted: #5b6880;
  --accent: #6366f1;
  --accent-soft: #eef0ff;
  --danger: #b91c1c;
  --radius: 14px;
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--bg);
  color: var(--text);
  font-family: "Segoe UI", Tahoma, "Noto Kufi Arabic", system-ui, sans-serif;
  font-size: 14px;
  line-height: 1.6;
}

a { color: inherit; text-decoration: none; }

.top { background: #fff; border-bottom: 1px solid var(--border); }

.top-inner {
  max-width: 1120px; margin: 0 auto; padding: 12px 18px;
  display: flex; align-items: center; justify-content: space-between;
  gap: 12px; flex-wrap: wrap;
}

.brand { display: flex; align-items: center; gap: 10px; }

.mark {
  width: 36px; height: 36px; border-radius: 10px;
  background: linear-gradient(135deg, #6366f1, #22d3ee);
  color: #08101f; font-weight: 900; display: grid; place-items: center;
}

.brand-text strong { display: block; font-size: 15px; }
.brand-text small { display: block; color: var(--muted); font-size: 11.5px; }

.top-nav { display: flex; gap: 6px; flex-wrap: wrap; }

.top-nav a {
  padding: 6px 11px; border-radius: 9px; font-size: 12.5px;
  color: var(--muted); border: 1px solid transparent;
}

.top-nav a:hover { background: var(--accent-soft); color: #4338ca; }
.top-nav a.on { background: var(--accent-soft); color: #4338ca; border-color: #c7d2fe; font-weight: 700; }

.wrap { max-width: 1120px; margin: 0 auto; padding: 22px 18px 60px; }

.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; flex-wrap: wrap; margin-bottom: 16px; }
.page-head h1 { font-size: 20px; margin: 0 0 4px; }
.page-head p { margin: 0; color: var(--muted); font-size: 12.5px; }

.card { background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); padding: 16px; }
.card + .card { margin-top: 14px; }
.card h2 { font-size: 14px; margin: 0 0 10px; }

.grid { display: grid; gap: 12px; }
.grid.kpis { grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); }
.grid.cols { grid-template-columns: 1.4fr 1fr; }

.kpi { background: #fbfcff; border: 1px solid var(--border); border-radius: 12px; padding: 12px 14px; }
.kpi span { display: block; color: var(--muted); font-size: 11.5px; }
.kpi b { display: block; font-size: 24px; letter-spacing: -0.5px; }
.kpi small { color: var(--muted); font-size: 11px; }

.bars { display: grid; gap: 8px; }
.bar { display: grid; grid-template-columns: 130px 1fr 30px; gap: 10px; align-items: center; font-size: 12px; color: var(--muted); }
.bar-track { height: 8px; background: #eef1f7; border-radius: 999px; overflow: hidden; }
.bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #6366f1, #22d3ee); }
.bar b { color: var(--text); }

table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
th { text-align: right; color: var(--muted); font-size: 11px; font-weight: 600; padding: 8px 10px; border-bottom: 1px solid var(--border); background: #fbfcff; }
td { padding: 9px 10px; border-bottom: 1px solid #f2f5fa; }
tr:last-child td { border-bottom: none; }
.table-wrap { overflow-x: auto; }

.btn {
  display: inline-flex; align-items: center; gap: 6px;
  background: var(--accent); color: #fff; border: none; border-radius: 10px;
  padding: 8px 14px; font-size: 12.5px; font-family: inherit; font-weight: 600; cursor: pointer;
}
.btn.ghost { background: #fff; color: #4338ca; border: 1px solid var(--border); }
.btn.danger { background: #fff; color: var(--danger); border: 1px solid #f3d0d0; }
.btn.small { padding: 5px 10px; font-size: 11.5px; }
.btn-row { display: flex; gap: 8px; flex-wrap: wrap; }

.form { display: grid; grid-template-columns: 1fr 1fr; gap: 12px 14px; }
.field { display: grid; gap: 5px; }
.field.wide { grid-column: 1 / -1; }
.field > span { font-size: 11.5px; font-weight: 600; }
.field > span i { color: var(--danger); font-style: normal; }
.field small { color: var(--muted); font-size: 10.5px; }
input, select, textarea {
  width: 100%; border: 1px solid var(--border); border-radius: 9px;
  padding: 8px 10px; font-size: 12.5px; font-family: inherit;
  color: var(--text); background: #fff;
}
textarea { min-height: 84px; resize: vertical; }
.actions { grid-column: 1 / -1; display: flex; gap: 8px; justify-content: flex-start; padding-top: 4px; }

.dl { display: grid; margin: 0; }
.dl > div { display: flex; justify-content: space-between; gap: 12px; padding: 8px 0; border-bottom: 1px solid #f2f5fa; font-size: 12.5px; }
.dl > div:last-child { border-bottom: none; }
.dl dt { color: var(--muted); }
.dl dd { margin: 0; font-weight: 600; }

.rel { display: flex; justify-content: space-between; gap: 10px; padding: 8px 0; border-bottom: 1px solid #f2f5fa; font-size: 12.5px; }
.rel:last-child { border-bottom: none; }
.rel b { color: var(--accent); }

.empty { text-align: center; color: var(--muted); padding: 28px 12px; font-size: 13px; }
.pill { display: inline-block; font-size: 11px; border: 1px solid var(--border); border-radius: 999px; padding: 2px 9px; color: var(--muted); }

.foot { border-top: 1px solid var(--border); background: #fff; color: var(--muted); font-size: 11.5px; text-align: center; padding: 14px; }

@media (max-width: 780px) {
  .grid.cols { grid-template-columns: 1fr; }
  .form { grid-template-columns: 1fr; }
  .bar { grid-template-columns: 92px 1fr 26px; }
  .page-head h1 { font-size: 18px; }
}
`;

const SITE_APP_JS = `(function () {
  'use strict';

  var SITE = window.BLUEPRINT_SITE;
  var PREFIX = 'bpsite:' + (SITE.project.title || 'bp') + ':';
  var app = document.getElementById('app');
  var nav = document.getElementById('top-nav');

  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function storageKey(entity) {
    return PREFIX + entity;
  }

  function readRows(entity) {
    try {
      var raw = localStorage.getItem(storageKey(entity));
      return raw ? JSON.parse(raw) : [];
    } catch (error) {
      return [];
    }
  }

  function writeRows(entity, rows) {
    localStorage.setItem(storageKey(entity), JSON.stringify(rows));
  }

  function newId() {
    return 'r-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
  }

  function findEntity(name) {
    for (var index = 0; index < SITE.entities.length; index++) {
      if (SITE.entities[index].name === name) {
        return SITE.entities[index];
      }
    }
    return null;
  }

  function findRow(entity, id) {
    var rows = readRows(entity.name);
    for (var index = 0; index < rows.length; index++) {
      if (rows[index].id === id) {
        return rows[index];
      }
    }
    return null;
  }

  function sampleValue(field, serial) {
    if (field.kind === 'number') { return serial * 7; }
    if (field.kind === 'bool') { return serial % 2 === 0; }
    if (field.kind === 'date') { return '2026-12-' + (10 + serial); }
    if (field.kind === 'datetime') { return '2026-12-' + (10 + serial) + 'T14:0' + (serial % 6); }
    if (field.kind === 'select') { return field.options.length ? field.options[serial % field.options.length] : 'حالة ' + serial; }
    if (field.kind === 'textarea') { return 'وصف تجريبي رقم ' + serial + ' لـ ' + field.name; }
    var lower = field.name.toLowerCase();
    if (lower.indexOf('email') >= 0) { return 'user' + serial + '@example.com'; }
    if (lower.indexOf('phone') >= 0) { return '+20 100 000 0' + serial + '0'; }
    return field.name + ' ' + serial;
  }

  function seed() {
    for (var e = 0; e < SITE.entities.length; e++) {
      var entity = SITE.entities[e];
      if (localStorage.getItem(storageKey(entity.name))) {
        continue;
      }
      var rows = [];
      for (var index = 1; index <= 6; index++) {
        var row = { id: newId() };
        for (var f = 0; f < entity.fields.length; f++) {
          var field = entity.fields[f];
          if (field.isKey) { continue; }
          row[field.name] = sampleValue(field, index);
        }
        row.createdAt = '2026-12-' + (10 + index) + 'T10:00';
        rows.push(row);
      }
      writeRows(entity.name, rows);
    }
  }

  function displayFields(entity) {
    var list = [];
    for (var index = 0; index < entity.fields.length && list.length < 5; index++) {
      if (!entity.fields[index].isKey) {
        list.push(entity.fields[index]);
      }
    }
    return list;
  }

  function renderNav(active) {
    var html = '<a href="#/" class="' + (active === 'dashboard' ? 'on' : '') + '">لوحة التحكم</a>';
    for (var index = 0; index < SITE.entities.length; index++) {
      var entity = SITE.entities[index];
      html += '<a href="#/' + encodeURIComponent(entity.name) + '" class="' + (active === entity.name ? 'on' : '') + '">' + esc(entity.name) + '</a>';
    }
    nav.innerHTML = html;
  }

  function go(path) {
    location.hash = '#/' + path;
  }

  function parseRoute() {
    var raw = location.hash.replace(/^#\\/?/, '');
    return raw.split('/').filter(function (part) { return part.length > 0; }).map(decodeURIComponent);
  }

  function render() {
    var parts = parseRoute();
    if (parts.length === 0) {
      renderNav('dashboard');
      app.innerHTML = viewDashboard();
      return;
    }
    var entity = findEntity(parts[0]);
    if (!entity) {
      renderNav('');
      app.innerHTML = '<div class="card"><div class="empty">الصفحة مش موجودة. <a href="#/">ارجع للوحة التحكم</a></div></div>';
      return;
    }
    renderNav(entity.name);
    if (parts.length === 1) {
      app.innerHTML = viewList(entity);
      return;
    }
    if (parts[1] === 'new') {
      app.innerHTML = viewForm(entity, null);
      bindForm(entity, null);
      return;
    }
    if (parts[1] === 'edit') {
      var editing = findRow(entity, parts[2]);
      if (!editing) {
        app.innerHTML = '<div class="card"><div class="empty">السجل مش موجود. <a href="#/' + encodeURIComponent(entity.name) + '">ارجع للقائمة</a></div></div>';
        return;
      }
      app.innerHTML = viewForm(entity, editing);
      bindForm(entity, editing);
      return;
    }
    app.innerHTML = viewDetails(entity, parts[1]);
    bindDelete(entity, parts[1]);
  }

  function kpi(label, value, hint) {
    return '<div class="kpi"><span>' + label + '</span><b>' + value + '</b><small>' + hint + '</small></div>';
  }

  function viewDashboard() {
    var totalRecords = 0;
    for (var index = 0; index < SITE.entities.length; index++) {
      totalRecords += readRows(SITE.entities[index].name).length;
    }
    var counts = {};
    for (var e = 0; e < SITE.project.endpoints.length; e++) {
      var moduleName = SITE.project.endpoints[e].module;
      counts[moduleName] = (counts[moduleName] || 0) + 1;
    }
    var max = 1;
    var keys = Object.keys(counts);
    for (var k = 0; k < keys.length; k++) {
      if (counts[keys[k]] > max) { max = counts[keys[k]]; }
    }
    keys.sort(function (a, b) { return counts[b] - counts[a]; });
    var bars = '';
    for (var b = 0; b < keys.length; b++) {
      var width = Math.round((counts[keys[b]] / max) * 100);
      bars += '<div class="bar"><span>' + esc(keys[b]) + '</span><div class="bar-track"><div class="bar-fill" style="width:' + width + '%"></div></div><b>' + counts[keys[b]] + '</b></div>';
    }

    var entityRows = '';
    for (var r = 0; r < SITE.entities.length; r++) {
      var entity = SITE.entities[r];
      entityRows += '<tr><td><a href="#/' + encodeURIComponent(entity.name) + '">' + esc(entity.name) + '</a></td><td>' + esc(entity.module) + '</td><td>' + readRows(entity.name).length + '</td><td>' + entity.fields.length + '</td></tr>';
    }

    return '' +
      '<div class="page-head"><div><h1>لوحة التحكم</h1><p>' + esc(SITE.project.description) + '</p></div>' +
      '<span class="pill">' + esc(SITE.project.scale) + ' · ' + SITE.project.weeks + ' أسابيع</span></div>' +
      '<div class="grid kpis">' +
        kpi('Modules', SITE.project.summary.moduleCount, 'وحدة') +
        kpi('Entities', SITE.project.summary.entityCount, 'جدول') +
        kpi('Endpoints', SITE.project.summary.endpointCount, 'endpoint') +
        kpi('Records', totalRecords, 'سجل في المتصفح') +
      '</div>' +
      '<div class="card"><h2>API Endpoints لكل module</h2><div class="bars">' + bars + '</div></div>' +
      '<div class="card"><h2>الـ entities</h2><div class="table-wrap"><table><thead><tr><th>Entity</th><th>Module</th><th>سجلات</th><th>حقول</th></tr></thead><tbody>' + entityRows + '</tbody></table></div></div>';
  }

  function cellValue(field, row) {
    var value = row[field.name];
    if (field.kind === 'bool') {
      return value ? 'نعم' : 'لا';
    }
    if (value === undefined || value === null || value === '') {
      return '—';
    }
    return esc(String(value).replace('T', ' '));
  }

  function viewList(entity) {
    var fields = displayFields(entity);
    var rows = readRows(entity.name);
    var head = '';
    for (var f = 0; f < fields.length; f++) {
      head += '<th>' + esc(fields[f].name) + '</th>';
    }
    var body = '';
    for (var r = 0; r < rows.length; r++) {
      body += '<tr>';
      for (var c = 0; c < fields.length; c++) {
        body += '<td>' + cellValue(fields[c], rows[r]) + '</td>';
      }
      body += '<td><div class="btn-row"><a class="btn ghost small" href="#/' + encodeURIComponent(entity.name) + '/' + rows[r].id + '">تفاصيل</a>' +
        '<a class="btn ghost small" href="#/' + encodeURIComponent(entity.name) + '/edit/' + rows[r].id + '">تعديل</a></div></td>';
      body += '</tr>';
    }
    if (rows.length === 0) {
      body = '<tr><td colspan="' + (fields.length + 1) + '"><div class="empty">مفيش سجلات لسه. ابدأ بإضافة واحد.</div></td></tr>';
    }

    return '' +
      '<div class="page-head"><div><h1>' + esc(entity.name) + '</h1><p>' + esc(entity.description) + '</p></div>' +
      '<a class="btn" href="#/' + encodeURIComponent(entity.name) + '/new">+ إضافة</a></div>' +
      '<div class="card"><div class="table-wrap"><table><thead><tr>' + head + '<th></th></tr></thead><tbody>' + body + '</tbody></table></div></div>';
  }

  function inputFor(field, value) {
    var id = 'f-' + field.name;
    var common = 'id="' + id + '" name="' + esc(field.name) + '"';
    if (field.kind === 'textarea') {
      return '<textarea ' + common + '>' + esc(value) + '</textarea>';
    }
    if (field.kind === 'bool') {
      return '<select ' + common + '><option value="true"' + (value ? ' selected' : '') + '>نعم</option><option value="false"' + (value ? '' : ' selected') + '>لا</option></select>';
    }
    if (field.kind === 'select') {
      var options = field.options.length ? field.options : ['افتراضي'];
      var html = '<select ' + common + '>';
      for (var index = 0; index < options.length; index++) {
        html += '<option value="' + esc(options[index]) + '"' + (String(value) === options[index] ? ' selected' : '') + '>' + esc(options[index]) + '</option>';
      }
      return html + '</select>';
    }
    if (field.kind === 'date') {
      return '<input type="date" ' + common + ' value="' + esc(String(value || '').slice(0, 10)) + '">';
    }
    if (field.kind === 'datetime') {
      return '<input type="datetime-local" ' + common + ' value="' + esc(String(value || '').slice(0, 16)) + '">';
    }
    if (field.kind === 'number') {
      return '<input type="number" ' + common + ' value="' + esc(value) + '">';
    }
    return '<input type="text" ' + common + ' value="' + esc(value) + '">';
  }

  function viewForm(entity, row) {
    var html = '';
    for (var index = 0; index < entity.fields.length; index++) {
      var field = entity.fields[index];
      if (field.isKey) {
        continue;
      }
      var value = row ? row[field.name] : '';
      html += '<label class="field' + (field.kind === 'textarea' ? ' wide' : '') + '">' +
        '<span>' + esc(field.name) + (field.required ? '<i>*</i>' : '') + '</span>' +
        inputFor(field, value) +
        '<small>' + field.kind + '</small>' +
        '</label>';
    }
    var heading = row ? 'تعديل ' + esc(entity.name) : esc(entity.name) + ' جديد';
    return '' +
      '<div class="page-head"><div><h1>' + heading + '</h1><p>' + esc(entity.description) + '</p></div>' +
      '<a class="btn ghost" href="#/' + encodeURIComponent(entity.name) + '">رجوع</a></div>' +
      '<div class="card"><form class="form" id="entity-form">' + html +
      '<div class="actions"><button type="submit" class="btn">حفظ</button>' +
      '<a class="btn ghost" href="#/' + encodeURIComponent(entity.name) + '">إلغاء</a></div>' +
      '</form></div>';
  }

  function bindForm(entity, row) {
    var form = document.getElementById('entity-form');
    if (!form) {
      return;
    }
    form.addEventListener('submit', function (event) {
      event.preventDefault();
      var rows = readRows(entity.name);
      var target = row;
      if (!target) {
        target = { id: newId(), createdAt: new Date().toISOString() };
        rows.unshift(target);
      }
      for (var index = 0; index < entity.fields.length; index++) {
        var field = entity.fields[index];
        if (field.isKey) { continue; }
        var input = form.querySelector('[name="' + field.name + '"]');
        if (!input) { continue; }
        if (field.kind === 'bool') {
          target[field.name] = input.value === 'true';
        } else if (field.kind === 'number') {
          target[field.name] = input.value === '' ? null : Number(input.value);
        } else {
          target[field.name] = input.value;
        }
      }
      writeRows(entity.name, rows);
      go(encodeURIComponent(entity.name) + '/' + target.id);
    });
  }

  function viewDetails(entity, id) {
    var row = findRow(entity, id);
    if (!row) {
      return '<div class="card"><div class="empty">السجل مش موجود. <a href="#/' + encodeURIComponent(entity.name) + '">ارجع للقائمة</a></div></div>';
    }
    var dl = '';
    for (var f = 0; f < entity.fields.length; f++) {
      dl += '<div><dt>' + esc(entity.fields[f].name) + '</dt><dd>' + cellValue(entity.fields[f], row) + '</dd></div>';
    }
    var relations = '';
    for (var r = 0; r < entity.relations.length; r++) {
      relations += '<div class="rel"><span>' + esc(entity.relations[r].target) + '</span><span><b>' + (r + 1) + '</b> · ' + esc(entity.relations[r].kind) + '</span></div>';
    }
    if (!relations) {
      relations = '<div class="empty">الـ entity دي مش مربوطة بحاجة.</div>';
    }
    return '' +
      '<div class="page-head"><div><h1>' + esc(entity.name) + '</h1><p>' + esc(entity.description) + '</p></div>' +
      '<div class="btn-row"><a class="btn ghost" href="#/' + encodeURIComponent(entity.name) + '">رجوع</a>' +
      '<a class="btn" href="#/' + encodeURIComponent(entity.name) + '/edit/' + row.id + '">تعديل</a>' +
      '<button type="button" class="btn danger" id="delete-row">حذف</button></div></div>' +
      '<div class="grid cols"><div class="card"><h2>البيانات</h2><dl class="dl">' + dl + '</dl></div>' +
      '<div class="card"><h2>العلاقات</h2>' + relations + '</div></div>';
  }

  function bindDelete(entity, id) {
    var button = document.getElementById('delete-row');
    if (!button) {
      return;
    }
    button.addEventListener('click', function () {
      var remaining = readRows(entity.name).filter(function (item) { return item.id !== id; });
      writeRows(entity.name, remaining);
      go(encodeURIComponent(entity.name));
    });
  }

  seed();
  render();
  window.addEventListener('hashchange', render);
})();
`;
