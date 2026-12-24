/** ستايلات معاينة الواجهة — بتتستخدم في الصفحة وفي تصدير الـ PNG. */
export const UI_PREVIEW_CSS = `
.ui-preview { display: grid; gap: 14px; padding: 14px 16px 18px; scroll-margin-top: 78px; box-sizing: border-box; max-width: 100%; }
.ui-toolbar { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; width: 100%; max-width: 100%; box-sizing: border-box; scroll-margin-top: 78px; }
.ui-toolbar-group { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; min-width: 0; max-width: 100%; }
.ui-toolbar-label { font-size: 12px; color: #5b6880; white-space: nowrap; flex: 0 0 auto; }
.ui-toolbar select, .ui-toolbar button { font-family: inherit; }
.ui-frame { border: 1px solid #dde3ee; border-radius: 14px; overflow: hidden; background: #ffffff; box-shadow: 0 10px 30px rgba(16, 26, 44, 0.08); margin: 0 auto; }
.ui-frame.laptop { width: 100%; max-width: 980px; }
.ui-frame.mobile { width: 375px; max-width: 100%; }
.ui-chrome { display: flex; align-items: center; gap: 6px; padding: 9px 12px; background: #f2f5fa; border-bottom: 1px solid #e6ebf4; }
.ui-chrome .dot { width: 9px; height: 9px; border-radius: 50%; background: #d6dce8; }
.ui-chrome .dot.red { background: #f6b3b3; }
.ui-chrome .dot.amber { background: #f6d99b; }
.ui-chrome .dot.green { background: #a9dfc4; }
.ui-url { margin-inline-start: 10px; font-size: 11px; color: #5b6880; direction: ltr; font-family: ui-monospace, monospace; background: #ffffff; border: 1px solid #e6ebf4; border-radius: 999px; padding: 2px 10px; }
.ui-body { display: flex; min-height: 420px; }
.ui-nav { width: 190px; flex: 0 0 190px; background: #f8fafd; border-inline-end: 1px solid #e9eef6; padding: 12px 10px; display: grid; gap: 3px; align-content: start; }
.ui-brand { display: flex; align-items: center; gap: 8px; font-weight: 700; font-size: 12.5px; color: #101a2c; margin-bottom: 10px; }
.ui-brand > span:last-child { overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
.ui-mark { width: 24px; height: 24px; border-radius: 7px; background: linear-gradient(135deg, #6366f1, #22d3ee); color: #08101f; display: grid; place-items: center; font-weight: 900; font-size: 12px; }
.ui-nav-item { display: flex; align-items: center; gap: 8px; padding: 7px 9px; border-radius: 8px; font-size: 12px; color: #5b6880; }
.ui-nav-item.on { background: #eef0ff; color: #4338ca; font-weight: 600; }
.ui-nav-item .ico { width: 7px; height: 7px; border-radius: 2px; background: #c7d2fe; }
.ui-nav-item.on .ico { background: #6366f1; }
.ui-main { flex: 1; min-width: 0; padding: 14px 16px; display: grid; gap: 12px; align-content: start; background: #ffffff; }
.ui-topbar { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.ui-topbar h3 { font-size: 15px; color: #101a2c; margin: 0; }
.ui-topbar p { font-size: 11px; color: #5b6880; margin: 2px 0 0; }
.ui-btn { background: #6366f1; color: #fff; border: none; border-radius: 9px; padding: 7px 13px; font-size: 11.5px; font-family: inherit; font-weight: 600; }
.ui-btn.ghost { background: #fff; color: #4338ca; border: 1px solid #dde3ee; }
.ui-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(110px, 1fr)); gap: 8px; }
.ui-kpi { border: 1px solid #e9eef6; border-radius: 11px; padding: 9px 11px; background: #fbfcff; }
.ui-kpi span { font-size: 10.5px; color: #5b6880; display: block; }
.ui-kpi b { font-size: 19px; color: #101a2c; letter-spacing: -0.5px; }
.ui-kpi i { font-size: 10px; color: #8a97ad; font-style: normal; display: block; }
.ui-card { border: 1px solid #e9eef6; border-radius: 11px; padding: 11px 12px; background: #ffffff; }
.ui-card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }
.ui-card-head h4 { font-size: 12px; color: #101a2c; margin: 0; }
.ui-pill { font-size: 10px; color: #5b6880; border: 1px solid #e9eef6; border-radius: 999px; padding: 1px 8px; }
.ui-bars { display: grid; gap: 7px; }
.ui-bar { display: grid; grid-template-columns: 92px 1fr 28px; gap: 8px; align-items: center; font-size: 10.5px; color: #5b6880; }
.ui-bar-label { text-align: end; direction: ltr; font-family: ui-monospace, monospace; }
.ui-bar-track { height: 7px; background: #eef1f7; border-radius: 999px; overflow: hidden; }
.ui-bar-fill { height: 100%; border-radius: 999px; background: linear-gradient(90deg, #6366f1, #22d3ee); }
.ui-bar b { font-size: 10.5px; color: #101a2c; }
.ui-table { width: 100%; border-collapse: collapse; font-size: 11px; }
.ui-table th { text-align: start; color: #5b6880; font-weight: 600; font-size: 10px; padding: 6px 8px; border-bottom: 1px solid #eef1f7; background: #fbfcff; }
.ui-table td { padding: 6px 8px; border-bottom: 1px solid #f2f5fa; color: #24304a; }
.ui-table tr:last-child td { border-bottom: none; }
.ui-link { color: #4f46e5; font-weight: 600; }
.ui-pager { display: flex; gap: 6px; justify-content: flex-end; margin-top: 8px; font-size: 10.5px; color: #5b6880; }
.ui-pager span { border: 1px solid #e9eef6; border-radius: 6px; padding: 2px 7px; }
.ui-pager span.on { background: #eef0ff; color: #4338ca; border-color: #c7d2fe; }
.ui-tools { display: flex; gap: 6px; align-items: center; }
.ui-search { border: 1px solid #e9eef6; border-radius: 8px; padding: 6px 10px; font-size: 11px; color: #8a97ad; background: #fbfcff; min-width: 140px; }
.ui-form { display: grid; grid-template-columns: 1fr 1fr; gap: 10px 12px; }
.ui-field { display: grid; gap: 4px; font-size: 11px; color: #24304a; }
.ui-field.wide { grid-column: 1 / -1; }
.ui-field > span { font-weight: 600; font-size: 10.5px; color: #101a2c; display: flex; gap: 4px; }
.ui-field > span i { color: #b91c1c; font-style: normal; }
.ui-field input, .ui-field select, .ui-field textarea { border: 1px solid #dde3ee; border-radius: 8px; padding: 7px 9px; font-size: 11px; font-family: inherit; color: #24304a; background: #ffffff; width: 100%; }
.ui-field small { color: #8a97ad; font-size: 9.5px; }
.ui-switch { width: 34px; height: 19px; border-radius: 999px; background: #e2e8f2; position: relative; display: inline-block; }
.ui-switch::after { content: ''; position: absolute; top: 2px; left: 2px; width: 15px; height: 15px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(0,0,0,.2); }
.ui-switch.on { background: #6366f1; }
.ui-switch.on::after { left: 17px; }
.ui-actions { grid-column: 1 / -1; display: flex; gap: 8px; justify-content: flex-end; padding-top: 4px; }
.ui-cols { display: grid; grid-template-columns: 1.3fr 1fr; gap: 10px; }
.ui-dl { display: grid; gap: 0; margin: 0; }
.ui-dl div { display: flex; justify-content: space-between; gap: 10px; padding: 6px 0; border-bottom: 1px solid #f2f5fa; font-size: 11px; }
.ui-dl div:last-child { border-bottom: none; }
.ui-dl dt { color: #5b6880; font-family: ui-monospace, monospace; font-size: 10.5px; }
.ui-dl dd { margin: 0; color: #101a2c; text-align: end; }
.ui-rel { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 7px 0; border-bottom: 1px solid #f2f5fa; font-size: 11px; }
.ui-rel:last-child { border-bottom: none; }
.ui-rel span { font-family: ui-monospace, monospace; color: #24304a; }
.ui-rel b { color: #4f46e5; }
.ui-rel small { color: #8a97ad; font-size: 9.5px; }
.ui-note { font-size: 10px; color: #8a97ad; }
.ui-screen-tabs { display: flex; flex-wrap: wrap; gap: 6px; border-bottom: 1px solid #e9eef6; padding-bottom: 8px; }
.ui-screen-tabs button { background: #fff; border: 1px solid #dde3ee; border-radius: 8px; padding: 6px 11px; font-size: 11.5px; font-family: inherit; color: #5b6880; cursor: pointer; }
.ui-screen-tabs button.active { background: #eef0ff; border-color: #c7d2fe; color: #4338ca; font-weight: 700; }
.ui-frame-toggle { display: flex; border: 1px solid #dde3ee; border-radius: 9px; overflow: hidden; }
.ui-frame-toggle button { border: none; border-radius: 0; background: #fff; color: #5b6880; padding: 6px 11px; font-size: 11px; font-family: inherit; cursor: pointer; }
.ui-frame-toggle button.on { background: #eef0ff; color: #4338ca; font-weight: 700; }
.ui-toolbar select { width: auto; min-width: 110px; max-width: 200px; flex: 0 1 auto; border: 1px solid #dde3ee; border-radius: 8px; padding: 5px 8px; font-size: 11.5px; background: #fff; color: #24304a; font-family: inherit; }
.ui-toolbar button.ghost { background: #fff; color: #4338ca; border: 1px solid #dde3ee; border-radius: 9px; padding: 6px 11px; font-size: 11.5px; font-family: inherit; font-weight: 600; cursor: pointer; }
.ui-screen { display: none; }
.ui-screen.active { display: block; }
.ui-tabbar { display: none; }
.ui-frame.mobile .ui-nav { display: none; }
.ui-frame.mobile .ui-main { padding: 12px; }
.ui-frame.mobile .ui-form { grid-template-columns: 1fr; }
.ui-frame.mobile .ui-cols { grid-template-columns: 1fr; }
.ui-frame.mobile .ui-tabbar { display: flex; justify-content: space-around; border-top: 1px solid #e9eef6; background: #f8fafd; padding: 7px 0; font-size: 10px; color: #5b6880; }
.ui-frame.mobile .ui-tabbar b { display: block; text-align: center; color: #4f46e5; }
@media print {
  .ui-screen { display: block !important; }
  .ui-toolbar { display: none !important; }
  .ui-screen-tabs { display: none !important; }
  .ui-frame { box-shadow: none; break-inside: avoid; page-break-inside: avoid; }
  .ui-frame { width: 100% !important; max-width: 100% !important; }
  .ui-frame.laptop { width: 100% !important; max-width: 100% !important; }
  .ui-frame.mobile { width: 300px !important; }
  .ui-screen { break-inside: avoid; page-break-inside: avoid; margin-bottom: 6px; zoom: 0.7; }
}
`;
