# Blueprint — Blueprint المنتج نفسه

> نفس الستة مخرجات اللي الأداة بتطلعها، مطبقة على الأداة نفسها. النسخة دي هي الـ v1 اللي اتبنت
> فعلاً في الـ repo، مش تصور نظري.

## 1) Modules

| Module | المسؤولية | أهم حاجة جواه |
| --- | --- | --- |
| `Generation` | قلب المنتج: تحويل الوصف لـ blueprint | `IBlueprintGenerator`, `RuleBasedBlueprintGenerator`, `ArchetypeCatalog`, `BlueprintAssembler` |
| `Analysis` | اللي بيخلي الـ blueprint مفيد مش مجرد كلام | `GapAnalyzer` (فجوات الوصف), `RoadmapBuilder`, تقدير الحجم |
| `Export` | تحويل الـ blueprint لملفات تبدأ بيها | `SqlSchemaExporter`, `OpenApiExporter`, `MermaidExporter`, `ExportBundleBuilder` |
| `Blueprints API` | استقبال الوصف وتخزين الـ blueprints والرجوع ليها | `BlueprintsController`, `ExportsController`, `MetaController` |
| `Persistence` | تخزين بسيط يشتغل على أي جهاز | `BlueprintDbContext` (EF Core + SQLite), `EfBlueprintRepository` |
| `Web` | الواجهة: كتابة الفكرة وعرض النتيجة | Angular: `HomeComponent`, `BlueprintViewComponent`, `MermaidComponent`, `BlueprintService` |
| `Platform` | حاجات أي API محتاجها | Swagger, ProblemDetails + error handler عربي, CORS, `/health` |

## 2) Entities والعلاقات

| Entity | أهم الخصائص | العلاقات |
| --- | --- | --- |
| `BlueprintDocument` | `Id`, `Title`, `Description`, `ProjectType`, `Scale`, `CreatedAt`, `Assumptions[]` | له `Modules`, `Entities`, `Endpoints`, `Dependencies`, `Roadmap`, `Gaps`, `Estimate`, `Diagrams` |
| `ModuleSpec` | `Key`, `Name`, `NameAr`, `Layer`, `Purpose`, `Responsibilities[]` | مرتبط بـ `EntitySpec` و `EndpointSpec` بالـ `Key` |
| `EntitySpec` | `Name`, `ModuleKey`, `Description` | له `PropertySpec[]` و `RelationshipSpec[]` |
| `EndpointSpec` | `Method`, `Path`, `Summary`, `AuthRequired` | تابع لـ `ModuleSpec` |
| `DependencySpec` | `FromKey`, `ToKey`, `Kind` (sync / event / read-model), `Reason` | بين `ModuleSpec` و`ModuleSpec` |
| `RoadmapPhase` | `Order`, `Title`, `DurationWeeks`, `Goals[]`, `Deliverables[]` | جزء من `BlueprintDocument` |
| `GapFinding` | `Severity`, `Title`, `Detail`, `RelatedTo` | بيشاور على entity أو module |
| `StoredBlueprint` (DB) | `Id`, `Title`, `ProjectTypeLabel`, `ScaleLabel`, `CreatedAt`, `ModuleCount`, `EntityCount`, `EndpointCount`, `EstimatedWeeks`, `Payload` (JSON) | الجدول الوحيد في v1 |

**قرار تصميم:** الـ blueprint بيتخزن كـ document JSON جوه صف فيه الأعمدة اللي بنفلتر ونعرض بيها.
ده بيدي مرونة شكل الـ blueprint (بيتغير كل ما نضيف نوع مشروع) من غير migrations لكل تعديل.

## 3) API Endpoints

| Method | Path | الوظيفة |
| --- | --- | --- |
| POST | `/api/blueprints` | توليد + حفظ blueprint (201 + الموقع في header) |
| GET | `/api/blueprints` | قائمة مختصرة (الأحدث الأول) |
| GET | `/api/blueprints/{id}` | blueprint كامل |
| DELETE | `/api/blueprints/{id}` | حذف |
| GET | `/api/blueprints/{id}/exports/sql` | SQL schema |
| GET | `/api/blueprints/{id}/exports/openapi.json` | OpenAPI 3.0 |
| GET | `/api/blueprints/{id}/exports/mermaid` | كود Mermaid |
| GET | `/api/blueprints/{id}/exports/bundle` | ZIP بكل الملفات |
| GET | `/api/meta/options` | أنواع المشاريع + الأحجام + المحرك |
| GET | `/health` | فحص صحة |

## 4) Dependencies بين الـ modules

```mermaid
flowchart LR
    Web --> BlueprintsAPI
    BlueprintsAPI --> Generation
    BlueprintsAPI --> Persistence
    BlueprintsAPI --> Export
    Generation --> Analysis
    Generation --> ArchetypeCatalog
    Export --> Generation
    Export --> Persistence
    Analysis --> Generation
    BlueprintsAPI --> Platform
```

- `Generation` هو الـ module الوحيد اللي بيعرف أنواع المشاريع؛ `Export` بيستهلك الـ document بس.
- `Analysis` مستقل عن الـ web layer، فبيتختبر لوحده (وده اللي الاختبارات بتعمله).
- الـ LLM seam في `Generation/Llm` ومش بيعتمد على أي module تاني غير `IBlueprintGenerator`.

## 5) Architecture Diagram

```mermaid
flowchart TD
    subgraph Client
        UI["Angular SPA<br/>form + result view"]
    end
    subgraph API[".NET 8 Web API"]
        CTRL["Blueprints / Exports / Meta"]
        GEN["IBlueprintGenerator"]
        RULE["RuleBased (default)"]
        LLM["Llm (seam)"]
        ASM["Assembler: roadmap + gaps + mermaid"]
        EXP["Exporters: SQL / OpenAPI / Mermaid"]
    end
    subgraph Data
        DB[("SQLite + EF Core")]
    end
    UI --> CTRL
    CTRL --> GEN
    GEN --> RULE
    GEN --> LLM
    GEN --> ASM
    CTRL --> EXP
    EXP --> DB
    CTRL --> DB
```

## 6) Development Roadmap (اللي اتنفذ فعلاً)

| المرحلة | المدة | المحتوى |
| --- | --- | --- |
| 1. الأساس | أسبوع | Solution، domain model، EF Core + SQLite، Swagger، error handling |
| 2. محرك التوليد | أسبوعين | الكتالوج (6 أنواع)، rule-based generator، assembler، diagrams، roadmap |
| 3. التحليل والتصدير | أسبوع | GapAnalyzer، التقدير، SQL / OpenAPI / Mermaid / ZIP |
| 4. الواجهة | أسبوع | Angular RTL، فورم، عرض النتائج، Mermaid، سجل الـ blueprints |
| 5. التجهيز للنشر | ٣ أيام | اختبارات، Docker، docker-compose، README |

**الإجمالي المنفذ:** ~5 أسابيع شغل مكافئ لمطور واحد (الـ v1 اتبنى في جلسة واحدة مكثفة).

## 7) تحليل الفجوات (على المنتج نفسه)

| الخطورة | الملاحظة | التفاصيل |
| --- | --- | --- |
| مهم | مفيش authentication على الأداة نفسها | كل الـ blueprints في الـ DB مشتركة بين أي حد يفتح الـ API. مقبول في demo، مش في نشر عام. |
| متوسط | الـ blueprint مش قابل للتعديل بعد التوليد | المستخدم بياخد الناتج زي ما هو. التعديل اليدوي (إضافة module، حذف endpoint) هو أكبر تحسين مطلوب. |
| متوسط | الجودة مربوطة بالكتالوج | نوع مشروع مش موجود في الكتالوج بيرجع "نظام عام" — مفيد بس عام. الـ LLM seam بيحل ده لما يتفعل. |
| بسيط | مفيش pagination على `GET /api/blueprints` | مع عدد كبير من الـ blueprints القائمة هتكبر. |
| بسيط | مفيش rate limiting | endpoint التوليد رخيص محلياً، بس هيبقى مهم لو الـ LLM اتفعل (تكلفة لكل request). |

## 8) تقدير الحجم

- **التعقيد:** متوسط–متقدم (score ~62/100 حسب معادلة الأداة نفسها: 8 كيانات منطقية، ~14 endpoint، 7 modules).
- **الوقت لـ v1 شغال:** ~5 أسابيع لمطور واحد full-time (أو أسبوعين لو الكتالوج جاهز).
- **الوقت لإضافة LLM حقيقي:** 2–4 أيام (الـ seam موجود، فاضل الـ prompt tuning والاختبار على موديل).
- **الوقت لتحويله لمنتج SaaS:** 4–6 أسابيع إضافية (auth، حسابات، حد استخدام، دفع، نشر).

## 9) القرارات اللي محتاجة صاحبة المشروع

1. **LLM ولا لأ:** v1 شغال بـ rules وبدون تكلفة. لو الهدف إن المشروع يبان أقوى في CV، الـ LLM
   بيدي نتائج أدق للنطاقات الغريبة، بس بيدي تكلفة ومفتاح لازم يتخزن في secrets.
2. **الجمهور:** أداة شخصية (زي ما هي) ولا SaaS فيه حسابات؟ ده بيحدد أول حاجة تتبني بعد v1.
3. **النشر:** Azure (أقرب لستاك .NET وأسهل في الـ interviews) ولا VPS بـ Docker (أرخص وأسرع)؟
4. **الـ database:** SQLite كفاية للـ demo؛ SQL Server أقرب لسوق الشغل المصري ومظهر أحسن في الـ CV.
