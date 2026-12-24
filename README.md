# Blueprint — من فكرة مكتوبة لهندسة برمجية

أداة للمطورين بتاخد وصف مشروع بالكلام العادي، وترجّعلك **Blueprint تقني** جاهز للتنفيذ:
Modules، Entities وعلاقاتها، REST API Endpoints، Dependencies بين الـ modules، Architecture Diagram،
Development Roadmap، وتحليل للفجوات في الوصف + تقدير للحجم.

الفكرة: الوصف المكتوب بيتحول لملفات تبدأ بيها فعلاً — SQL schema، OpenAPI spec، وكود Mermaid —
مش مجرد كلام على ورق.

---

## نسختين من نفس الأداة

فيه نسختين شغالين من نفس المحرك، والاتنين مستقلين عن بعض:

| النسخة | فين بتشتغل | إزاي |
| --- | --- | --- |
| **Static — في المتصفح** | <https://hager-ahmed-hassan.github.io/blueprint/> | Angular بس. محرك التوليد والتصدير مكتوبين TypeScript جوه الـ app (`web/src/app/engine/`)، فمفيش أي API ولا سيرفر |
| **.NET API — نسخة السيرفر** | سيرفر | `api/Blueprint.Api` زي ما هو: نفس المحرك في C# + تخزين في database + Swagger |

النسخة الـ static:

- بتشتغل كلها في المتصفح: التوليد، تحليل الفجوات، الـ roadmap، التقدير، والـ diagrams.
- بتصدّر SQL schema و OpenAPI spec و Mermaid و ZIP من غير أي سيرفر (الملفات بتتولد في الـ browser).
- بتحفظ الـ blueprints في `localStorage` بدل الـ database، فآخر 20 blueprint بيفضلوا موجودين على نفس الجهاز.
- مبتكلمش الـ API خالص، ومحتاجة إنها تتقدم من غير `/api` (مفيش أي request خارجي).

### إزاي تبنيها

```bash
cd web
npm install
npm run build          # production، والـ base href متظبط على /blueprint/
npm run build:pages    # نفس الحاجة + 404.html (fallback للـ deep links) + .nojekyll
```

النشر: الـ output اللي في `dist/web/browser` هو اللي بيتنشر على GitHub Pages من branch اسمه `gh-pages`:

```bash
cd web && npm run build:pages
cd .. && git subtree push --prefix web/dist/web/browser origin gh-pages
```

الـ `404.html` نسخة من `index.html`، فالرابط العميق زي `/blueprint/blueprints/<id>` بيفتح الـ app بدل ما يعمل 404.

> ملاحظة: لو حبيتي النشر يبقى أوتوماتيك بـ GitHub Actions، محتاج الـ workflow (بيانات الـ repo: `.github/workflows/pages.yml`)
> و token فيه `workflow` scope. النسخة اللي منشورة دلوقتي اتبنت وانرفعت على `gh-pages` من غير ما تحتاج ده.

## الستاك

| الجزء | التقنية |
| --- | --- |
| API | .NET 8 Web API · EF Core 8 · SQLite · Swagger (Swashbuckle) |
| Frontend | Angular 18 (standalone components, signals) · SCSS · Mermaid للرسومات |
| Tests | xUnit — 10 اختبارات على محرك التوليد والـ exports |
| Deploy | Dockerfile للـ API · Dockerfile للـ frontend على nginx · docker-compose |

---

## المتطلبات

- **.NET SDK 8** ([تحميل](https://dotnet.microsoft.com/download/dotnet/8.0)) — `dotnet --version` لازم يطلع 8.x
- **Node.js 20 أو أحدث** + npm — `node -v`
- (اختياري) **Docker Desktop** لو عايزة تشغلي كل حاجة بأمر واحد

مفيش أي API key مطلوب، ومفيش أي خدمة AI خارجية. المحرك الافتراضي rule-based وبيشتغل أوفلاين.

---

## تشغيل الـ API

```bash
cd api/Blueprint.Api
dotnet restore
dotnet run
```

- الـ API: <http://localhost:5080>
- Swagger: <http://localhost:5080/swagger>
- الـ database: ملف `blueprint.db` بيتعمل أوتوماتيك في نفس المجلد أول تشغيل (SQLite).

اختبار سريع من غير الـ frontend:

```bash
curl -X POST http://localhost:5080/api/blueprints \
  -H "Content-Type: application/json" \
  -d '{"description":"عايزة أبني متجر إلكتروني فيه منتجات وسلة وطلب ودفع أونلاين وتقارير مبيعات","scale":"medium"}'
```

## تشغيل الـ Frontend

في terminal تاني (والـ API شغال):

```bash
cd web
npm install
npm start
```

- الـ UI: <http://localhost:4200>
- الـ dev server بيعمل proxy لـ `/api` و `/swagger` على `http://localhost:5080`
  (الإعداد في `web/proxy.conf.json`)، فمفيش مشاكل CORS في التطوير.

## تشغيل الاختبارات

```bash
cd api
dotnet test
```

الاختبارات بتغطي: اختيار نوع المشروع، إن كل endpoint و dependency بيشاور على module موجود،
إن كل relationship ليها entity، إن الحجم الكبير بيضيف Audit وroadmap أطول، تحليل الفجوات،
وإن الـ SQL والـ OpenAPI exports مظبوطين.

---

## الـ API

| Method | Endpoint | الوظيفة |
| --- | --- | --- |
| `POST` | `/api/blueprints` | يولّد blueprint من الوصف ويحفظه |
| `GET` | `/api/blueprints` | قائمة الـ blueprints المحفوظة (الأحدث الأول) |
| `GET` | `/api/blueprints/{id}` | blueprint واحد |
| `DELETE` | `/api/blueprints/{id}` | حذف blueprint |
| `GET` | `/api/blueprints/{id}/exports/sql` | SQL schema (CREATE TABLE + FKs) |
| `GET` | `/api/blueprints/{id}/exports/openapi.json` | OpenAPI 3.0 spec |
| `GET` | `/api/blueprints/{id}/exports/mermaid` | كود Mermaid للـ architecture |
| `GET` | `/api/blueprints/{id}/exports/bundle` | كل الملفات في zip |
| `GET` | `/api/meta/options` | أنواع المشاريع والأحجام + المحرك الشغال |
| `GET` | `/health` | health check |

**Request body** (`POST /api/blueprints`):

```json
{
  "description": "وصف المشروع بالعربي أو الإنجليزي (15 لـ 4000 حرف)",
  "projectType": "auto | ecommerce | booking | lms | task | cms | generic",
  "scale": "small | medium | large",
  "title": "اسم اختياري للـ blueprint"
}
```

الأخطاء كلها بترجع `ProblemDetails` برسائل عربية، والـ validation errors بترجع 400 بنفس الشكل.

---

## إزاي التوليد بيشتغل

```
POST /api/blueprints
        │
        ▼
IBlueprintGenerator  ←── interface واحد
        │
        ├── RuleBasedBlueprintGenerator  (الافتراضي: كلمات مفتاحية + كتالوج قوالب، بدون تكلفة)
        └── LlmBlueprintGenerator        (seam جاهز: OpenAI-compatible chat completions)
        │
        ▼
BlueprintAssembler  →  RoadmapBuilder + GapAnalyzer + MermaidBuilder + Estimate
        │
        ▼
EF Core (SQLite)  →  GET /api/blueprints/{id} + Exports (SQL / OpenAPI / Mermaid / ZIP)
```

- **الكتالوج** في `api/Blueprint.Api/Generation/ArchetypeCatalog.cs`: كل نوع مشروع (متجر، حجز،
  منصة تعليمية، إدارة مهام، CMS، ونظام عام) له modules و entities و endpoints و dependencies.
  إضافة نوع جديد = إضافة pack، مش تعديل كود.
- **تحليل الفجوات** في `GapAnalyzer.cs`: بيقارن الوصف بالـ blueprint ويطلع ملاحظات محددة
  (مفيش تسجيل دخول، entity مش مربوط بحاجة، module من غير entities، علاقة بين modules من غير dependency…).
- **التقدير** محسوب من عدد الـ entities والـ endpoints والـ modules، ومدة الـ roadmap بتتغير بالحجم.

### تفعيل محرك LLM (اختياري، مش مطلوب في v1)

```bash
export Blueprint__Generator=llm
export BLUEPRINT_LLM_API_KEY=sk-...          # مفتاحك، بره الـ repo
export Blueprint__Llm__Model=gpt-4o-mini     # أو أي موديل متوافق
cd api/Blueprint.Api && dotnet run
```

الـ LLM بيرجّع نفس شكل الـ blueprint، وكل حاجة بعد كده (roadmap، gaps، diagrams، exports) بتتحسب
محلياً. لو المفتاح مش موجود، الـ API بيرجّع رسالة واضحة بتقول ترجع لـ rule-based.
**ممنوع تحطي أي key في الـ repo** — استخدمي environment variables أو secrets في الـ deployment.

---

## Docker

```bash
docker compose up --build
```

الـ API image بيتبني من `Dockerfile` في جذر الـ repo (build context = الجذر)، والـ frontend من `web/Dockerfile`.

- الـ frontend: <http://localhost:8080>
- الـ API: <http://localhost:5080>
- الـ database: volume اسمه `blueprint-data` (البيانات بتفضل بعد `docker compose down`؛
  لو عايزة تمسحيها: `docker compose down -v`).

## النشر (Deployment)

**الخيار الأول — Azure (الأسهل لستاك .NET):**

1. API: `dotnet publish api/Blueprint.Api -c Release -o out` وارفعه على **Azure App Service**
   (Linux, .NET 8).
   - App Settings: `ConnectionStrings__Default` (SQL Server، أو SQLite على `/home/data/blueprint.db`)،
     و`Blueprint__Generator=rule-based`.
2. Frontend: `cd web && npm run build` وارفعي `dist/web/browser` على **Azure Static Web Apps**
   أو أي static host، وحطي rewrite لـ `/api/*` على عنوان الـ API.
3. لو الاتنين على دومين واحد، ضيفي الـ origin بتاع الـ frontend في `Program.cs` → `AddCors`.

**Render (خطوات من الموبايل، الأسرع لنسخة تفتح على أي جهاز):**

1. API كـ **Web Service** → Language: **Docker** → Dockerfile Path: `./Dockerfile` → Plan: Free.
   - Environment variables: `ASPNETCORE_URLS=http://+:10000` (Render بيوجّه الترافيك على 10000 افتراضياً)،
     و`ConnectionStrings__Default=Data Source=/data/blueprint.db`، و`Blueprint__Generator=rule-based`.
2. Frontend كـ **Static Site** → Build Command: `npm install && npm run build -- --configuration production`
   → Publish Directory: `dist/web/browser` → Environment variable: `NODE_VERSION=20`.
3. في الـ Static Site → Redirects/Rewrites، ضيفي قاعدتين بالترتيب:
   - `/api/*` → `https://<api-service>.onrender.com/api/*` — Action: **Rewrite**
   - `/*` → `/index.html` — Action: **Rewrite** (لـ client-side routing)

   الـ rewrite الأول بيخلي الـ frontend يكلم الـ API من نفس الـ origin، فمش محتاجين CORS.

**ملاحظات الـ Free tier على Render:**
- الـ web service بينام بعد 15 دقيقة من غير ترافيك، وأول request بعدها بياخد 30–60 ثانية.
- مفيش persistent disk في الخطة المجانية، والـ filesystem مؤقت: **ملف SQLite بيتمسح مع كل redeploy أو restart**،
  يعني الـ blueprints المحفوظة بتضيع. الحلول: (أ) disk مدفوع على `/data`، (ب) التحويل لـ Render Postgres
  (محتاج تغيير الـ EF provider والـ connection string)، (ج) تسليم الـ demo وعدم الاعتماد على التخزين.

**الخيار التالت — سيرفر واحد بـ Docker (VPS):**

```bash
git clone <repo> && cd blueprint
docker compose up -d --build
```

وحطي nginx أو Caddy قدامه لـ HTTPS.

**ملاحظة مهمة قبل production:** SQLite مناسبة للتجربة والـ demo. لو فيه مستخدمين متزامنين،
حوّلي لـ SQL Server أو PostgreSQL — الـ entities مش هتتغير، بس الـ provider والـ connection string.

---

## CORS و Demo mode (للنشر العام)

**CORS:** الـ origins المسموح لها بقت من الإعدادات بدل ما تكون مكتوبة في الكود:

| المصدر | الأولوية |
| --- | --- |
| environment variable `BLUEPRINT_ALLOWED_ORIGINS` (أكتر من origin مفصولين بفاصلة) | الأعلى |
| `Blueprint:AllowedOrigins` في `appsettings.json` | التاني |
| الافتراضي لو مفيش حاجة متظبطة: `http://localhost:4200`, `http://127.0.0.1:4200`, `http://localhost:8080` | الأخير |

مثال للنشر:

```bash
export BLUEPRINT_ALLOWED_ORIGINS="https://hager-ahmed-hassan.github.io,http://localhost:4200"
```

`appsettings.Production.json` فيها origin الـ GitHub Pages (`https://hager-ahmed-hassan.github.io`) جاهز،
فتشتغل من غير أي environment variable لو الـ frontend على Pages.

**Demo mode:** نسخة عرض عامة من غير تسجيل دخول، فبتتفعّل بـ `Blueprint__DemoMode=true` (مقفولة افتراضياً):

- `DELETE /api/blueprints/{id}` بيرجع **403** برسالة عربية واضحة بدل ما يمسح حاجة.
- عند أول تشغيل، لو الـ database فاضية، بيتضاف **blueprint تجريبي واحد** (متجر إلكتروني) عشان القائمة متبقاش فاضية.
- التوليد (`POST`) والقراءة (`GET`) شغالين عادي في الوضع ده.

```bash
export Blueprint__DemoMode=true
cd api/Blueprint.Api && dotnet run
```

## هيكل المشروع

```
blueprint/
├── api/
│   ├── Blueprint.Api/            # .NET 8 Web API
│   │   ├── Controllers/          # Blueprints, Exports, Meta
│   │   ├── Contracts/            # request DTOs + validation
│   │   ├── Domain/               # BlueprintDocument وكل أجزائه
│   │   ├── Generation/           # المحرك: catalog, rule-based, assembler, gaps, roadmap, mermaid
│   │   │   └── Llm/              # seam الـ LLM
│   │   ├── Export/               # SQL / OpenAPI / Mermaid / ZIP
│   │   ├── Data/                 # EF Core + SQLite + repository
│   │   └── Infrastructure/       # global exception handler
│   └── Blueprint.Api.Tests/      # xUnit
├── web/                          # Angular 18
│   └── src/app/
│       ├── pages/                # home (form + result) و blueprint page
│       ├── components/           # blueprint-view, mermaid
│       ├── services/             # BlueprintService
│       └── models/
├── docs/BLUEPRINT.md             # blueprint المنتج نفسه
├── docker-compose.yml
└── README.md
```

---

## اللي داخل v1 واللي لأ

**داخل:** توليد كامل لكل الأجزاء الستة، 6 أنواع مشاريع + كشف تلقائي، تخزين والرجوع للـ blueprints،
تصدير SQL / OpenAPI / Mermaid / ZIP، تحليل فجوات، تقدير حجم، Swagger، validation و error handling
بالعربي، 10 اختبارات، Docker، README.

**مش داخل v1:** توليد solution .NET جاهز من الـ blueprint، تسجيل مستخدمين على الأداة نفسها،
تصدير PDF، تعديل الـ blueprint يدوياً بعد التوليد، ومحرك LLM متجرب على موديل حقيقي.
