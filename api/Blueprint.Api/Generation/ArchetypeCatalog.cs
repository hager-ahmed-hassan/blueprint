namespace Blueprint.Api.Generation;

/// <summary>
/// الكتالوج اللي المحرك الـ rule-based بيبني منه: كل نوع مشروع له modules و entities
/// و endpoints و dependencies. إضافة نوع جديد = إضافة pack هنا، من غير تغيير أي كود تاني.
/// </summary>
public static class ArchetypeCatalog
{
    public static readonly IReadOnlyList<ArchetypePack> Packs =
    [
        Ecommerce(),
        Booking(),
        Learning(),
        TaskManagement(),
        Cms(),
        Generic()
    ];

    public static ArchetypePack Generic() => new()
    {
        Key = "generic",
        Label = "نظام إدارة عام",
        Keywords = [],
        Modules =
        [
            new ModuleTemplate
            {
                Key = "core",
                Name = "Core Records",
                NameAr = "السجلات الأساسية",
                Purpose = "الكيان الأساسي اللي النظام بيديره",
                Responsibilities = ["CRUD للسجلات", "ربط السجل بالوسوم والملاحظات", "حالات السجل"]
            },
            new ModuleTemplate
            {
                Key = "workflow",
                Name = "Workflow",
                NameAr = "سير العمل",
                Purpose = "انتقال السجل من حالة لحالة وتسجيل كل تغيير",
                Responsibilities = ["تعريف الحالات المسموحة", "التحقق من الانتقالات", "تاريخ التغييرات"]
            },
            new ModuleTemplate
            {
                Key = "search",
                Name = "Search",
                NameAr = "البحث",
                Purpose = "بحث وفلترة عبر السجلات",
                Responsibilities = ["بحث بالكلمة", "فلترة بالحالة والتاريخ", "ترتيب النتائج"]
            }
        ],
        Entities =
        [
            new EntityTemplate
            {
                Name = "Record",
                ModuleKey = "core",
                Description = "السجل الأساسي اللي المستخدم بيديره في النظام",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("Title", "string", "عنوان السجل"),
                    new("Description", "string", "تفاصيل السجل", false, false),
                    new("OwnerId", "Guid", "المستخدم اللي أنشأ السجل"),
                    new("Status", "string", "حالة السجل الحالية"),
                    new("CreatedAt", "DateTimeOffset", "وقت الإنشاء")
                ],
                Relationships =
                [
                    new("one-to-many", "RecordItem", "السجل له بنود تفصيلية"),
                    new("one-to-many", "StatusHistory", "السجل له تاريخ حالات"),
                    new("one-to-many", "RecordTag", "السجل عليه وسوم"),
                    new("one-to-many", "Comment", "السجل عليه تعليقات")
                ]
            },
            new EntityTemplate
            {
                Name = "RecordItem",
                ModuleKey = "core",
                Description = "بند تفصيلي جوه السجل (حقل وقيمة)",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("RecordId", "Guid", "FK للسجل"),
                    new("Name", "string", "اسم البند"),
                    new("Value", "string", "قيمة البند")
                ],
                Relationships = [new("many-to-one", "Record", "كل بند تابع لسجل واحد")]
            },
            new EntityTemplate
            {
                Name = "StatusHistory",
                ModuleKey = "workflow",
                Description = "سجل انتقال الحالة، بيستخدم في الـ audit",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("RecordId", "Guid", "FK للسجل"),
                    new("FromStatus", "string", "الحالة القديمة"),
                    new("ToStatus", "string", "الحالة الجديدة"),
                    new("ChangedBy", "Guid", "مين عمل التغيير"),
                    new("ChangedAt", "DateTimeOffset", "وقت التغيير")
                ],
                Relationships = [new("many-to-one", "Record", "كل تغيير تابع لسجل واحد")]
            },
            new EntityTemplate
            {
                Name = "Tag",
                ModuleKey = "core",
                Description = "وسم لتنظيم السجلات",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("Name", "string", "اسم الوسم")
                ],
                Relationships = [new("one-to-many", "RecordTag", "الوسم مستخدم في أكتر من سجل")]
            },
            new EntityTemplate
            {
                Name = "RecordTag",
                ModuleKey = "core",
                Description = "جدول ربط بين السجل والوسم (many-to-many)",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("RecordId", "Guid", "FK للسجل"),
                    new("TagId", "Guid", "FK للوسم")
                ],
                Relationships =
                [
                    new("many-to-one", "Record", "الربط تابع لسجل"),
                    new("many-to-one", "Tag", "الربط تابع لوسم")
                ]
            },
            new EntityTemplate
            {
                Name = "Comment",
                ModuleKey = "core",
                Description = "تعليق على السجل",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("RecordId", "Guid", "FK للسجل"),
                    new("AuthorId", "Guid", "صاحب التعليق"),
                    new("Body", "string", "نص التعليق"),
                    new("CreatedAt", "DateTimeOffset", "وقت التعليق")
                ],
                Relationships = [new("many-to-one", "Record", "كل تعليق تابع لسجل واحد")]
            }
        ],
        ExtraEndpoints =
        [
            new("workflow", "PATCH", "/api/records/{id}/status", "تغيير حالة السجل وتسجيل التغيير"),
            new("workflow", "GET", "/api/records/{id}/history", "تاريخ تغيّر الحالة"),
            new("search", "GET", "/api/records/search", "بحث في السجلات", false)
        ],
        Dependencies =
        [
            new("workflow", "core", "sync", "سير العمل بيتحكم في حالات السجل نفسه"),
            new("search", "core", "read-model", "البحث بيقرأ من بيانات السجلات")
        ]
    };

    public static ArchetypePack Ecommerce() => new()
    {
        Key = "ecommerce",
        Label = "متجر إلكتروني",
        Keywords =
        [
            "متجر", "تجارة", "بيع", "شراء", "منتجات", "سلة", "طلب", "طلبات", "دفع", "شحن", "مخزون",
            "store", "shop", "ecommerce", "e-commerce", "cart", "checkout", "product", "order", "payment", "inventory"
        ],
        Modules =
        [
            new ModuleTemplate
            {
                Key = "catalog",
                Name = "Catalog",
                NameAr = "الكتالوج",
                Purpose = "إدارة المنتجات والتصنيفات والمراجعات",
                Responsibilities = ["CRUD للمنتجات والتصنيفات", "بحث وفلترة المنتجات", "تتبع المخزون"]
            },
            new ModuleTemplate
            {
                Key = "orders",
                Name = "Orders",
                NameAr = "الطلبات",
                Purpose = "دورة حياة الطلب من السلة لحد التسليم",
                Responsibilities = ["إنشاء الطلب وحساب الإجمالي", "تتبع حالة الطلب", "الإلغاء والاسترجاع"]
            },
            new ModuleTemplate
            {
                Key = "payments",
                Name = "Payments",
                NameAr = "المدفوعات",
                Purpose = "تكامل بوابات الدفع وتسجيل كل معاملة",
                Responsibilities = ["إنشاء عملية دفع وربطها بالطلب", "استقبال webhooks من البوابة", "تسجيل الاسترجاع"]
            },
            new ModuleTemplate
            {
                Key = "customers",
                Name = "Customers",
                NameAr = "العملاء",
                Purpose = "بيانات العملاء وعناوين الشحن",
                Responsibilities = ["إدارة بيانات العميل", "إدارة عناوين الشحن", "سجل طلبات العميل"]
            }
        ],
        Entities =
        [
            new EntityTemplate
            {
                Name = "Product",
                ModuleKey = "catalog",
                Description = "المنتج اللي بيتعرض للبيع",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("Name", "string", "اسم المنتج اللي يظهر للعميل"),
                    new("Slug", "string", "نسخة من الاسم للاستخدام في الـ URL"),
                    new("Description", "string", "وصف تفصيلي للمنتج", false, false),
                    new("Price", "decimal", "السعر قبل الضريبة"),
                    new("StockQuantity", "int", "الكمية المتاحة في المخزون"),
                    new("IsActive", "bool", "هل المنتج ظاهر للبيع"),
                    new("CategoryId", "Guid", "FK للتصنيف")
                ],
                Relationships =
                [
                    new("many-to-one", "Category", "كل منتج تابع لتصنيف واحد"),
                    new("one-to-many", "Review", "المنتج له أكتر من مراجعة"),
                    new("one-to-many", "OrderItem", "المنتج بيتكرر في بنود الطلبات")
                ]
            },
            new EntityTemplate
            {
                Name = "Category",
                ModuleKey = "catalog",
                Description = "تصنيف المنتجات، ممكن يكون متداخل",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("Name", "string", "اسم التصنيف"),
                    new("Slug", "string", "نسخة من الاسم للـ URL"),
                    new("ParentId", "Guid?", "التصنيف الأب لو التصنيفات متداخلة", false, false)
                ],
                Relationships =
                [
                    new("one-to-many", "Product", "التصنيف فيه منتجات كتير"),
                    new("one-to-many", "Category", "التصنيف الأب له تصنيفات أبناء")
                ]
            },
            new EntityTemplate
            {
                Name = "Customer",
                ModuleKey = "customers",
                Description = "العميل اللي بيشتري",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("FullName", "string", "اسم العميل"),
                    new("Email", "string", "البريد الإلكتروني"),
                    new("Phone", "string", "رقم الموبايل"),
                    new("CreatedAt", "DateTimeOffset", "تاريخ التسجيل")
                ],
                Relationships =
                [
                    new("one-to-many", "Address", "العميل له أكتر من عنوان"),
                    new("one-to-many", "Order", "العميل له طلبات")
                ]
            },
            new EntityTemplate
            {
                Name = "Address",
                ModuleKey = "customers",
                Description = "عنوان شحن للعميل",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("CustomerId", "Guid", "FK للعميل"),
                    new("City", "string", "المدينة"),
                    new("Street", "string", "الشارع"),
                    new("Building", "string", "رقم المبنى"),
                    new("IsDefault", "bool", "هل ده العنوان الافتراضي")
                ],
                Relationships = [new("many-to-one", "Customer", "كل عنوان تابع لعميل واحد")]
            },
            new EntityTemplate
            {
                Name = "Order",
                ModuleKey = "orders",
                Description = "طلب الشراء",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("OrderNumber", "string", "رقم الطلب اللي بيتعرض للعميل"),
                    new("CustomerId", "Guid", "FK للعميل"),
                    new("Status", "string", "Pending / Paid / Shipped / Delivered / Cancelled"),
                    new("Subtotal", "decimal", "إجمالي البنود قبل الشحن"),
                    new("ShippingFees", "decimal", "مصاريف الشحن"),
                    new("Total", "decimal", "الإجمالي النهائي"),
                    new("CreatedAt", "DateTimeOffset", "وقت إنشاء الطلب")
                ],
                Relationships =
                [
                    new("many-to-one", "Customer", "كل طلب تابع لعميل"),
                    new("one-to-many", "OrderItem", "الطلب فيه بنود"),
                    new("one-to-one", "Payment", "لكل طلب عملية دفع واحدة")
                ]
            },
            new EntityTemplate
            {
                Name = "OrderItem",
                ModuleKey = "orders",
                Description = "بند جوه الطلب",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("OrderId", "Guid", "FK للطلب"),
                    new("ProductId", "Guid", "FK للمنتج"),
                    new("Quantity", "int", "الكمية"),
                    new("UnitPrice", "decimal", "سعر المنتج وقت الطلب")
                ],
                Relationships =
                [
                    new("many-to-one", "Order", "كل بند تابع لطلب"),
                    new("many-to-one", "Product", "كل بند بيشاور على منتج")
                ]
            },
            new EntityTemplate
            {
                Name = "Payment",
                ModuleKey = "payments",
                Description = "عملية الدفع المرتبطة بالطلب",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("OrderId", "Guid", "FK للطلب"),
                    new("Provider", "string", "اسم بوابة الدفع"),
                    new("Status", "string", "Pending / Succeeded / Failed / Refunded"),
                    new("Amount", "decimal", "المبلغ المدفوع"),
                    new("TransactionRef", "string", "رقم المعاملة عند البوابة"),
                    new("PaidAt", "DateTimeOffset?", "وقت الدفع", false, false)
                ],
                Relationships = [new("one-to-one", "Order", "كل دفعة مرتبطة بطلب واحد")]
            },
            new EntityTemplate
            {
                Name = "Review",
                ModuleKey = "catalog",
                Description = "مراجعة العميل للمنتج",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("ProductId", "Guid", "FK للمنتج"),
                    new("CustomerId", "Guid", "FK للعميل"),
                    new("Rating", "int", "من 1 لـ 5"),
                    new("Comment", "string", "نص المراجعة", false, false),
                    new("CreatedAt", "DateTimeOffset", "وقت المراجعة")
                ],
                Relationships =
                [
                    new("many-to-one", "Product", "كل مراجعة على منتج"),
                    new("many-to-one", "Customer", "كل مراجعة من عميل")
                ]
            }
        ],
        ExtraEndpoints =
        [
            new("orders", "POST", "/api/orders/{id}/checkout", "تحويل السلة لطلب وبدء عملية الدفع"),
            new("orders", "PUT", "/api/orders/{id}/status", "تغيير حالة الطلب (للدعم والأدمن)"),
            new("payments", "POST", "/api/payments/webhook", "استقبال تأكيد الدفع من البوابة (بيتحقق من التوقيع بدل الـ JWT)", false),
            new("payments", "POST", "/api/payments/{id}/refund", "استرجاع مبلغ مدفوع"),
            new("catalog", "GET", "/api/categories/{id}/products", "منتجات تصنيف معين", false)
        ],
        Dependencies =
        [
            new("orders", "catalog", "sync", "الطلب بيقرأ سعر المنتج ويتحقق من المخزون قبل ما يتأكد"),
            new("orders", "customers", "sync", "الطلب محتاج بيانات العميل وعنوان الشحن"),
            new("payments", "orders", "sync", "كل دفعة مربوطة بطلب وبتتأكد من إجماليه"),
            new("catalog", "customers", "event", "المراجعة بتحتاج تتأكد إن العميل اشترى المنتج فعلاً")
        ]
    };

    public static ArchetypePack Booking() => new()
    {
        Key = "booking",
        Label = "نظام حجز ومواعيد",
        Keywords =
        [
            "حجز", "حجوزات", "مواعيد", "ميعاد", "عيادة", "دكتور", "مطعم", "فندق", "صالون", "جلسة", "تقويم",
            "booking", "reservation", "appointment", "schedule", "clinic", "hotel", "salon", "slot"
        ],
        Modules =
        [
            new ModuleTemplate
            {
                Key = "services",
                Name = "Services & Providers",
                NameAr = "الخدمات ومقدميها",
                Purpose = "تعريف الخدمات والأسعار ومقدمي الخدمة",
                Responsibilities = ["CRUD للخدمات والأسعار", "بيانات مقدمي الخدمة", "تفعيل/تعطيل خدمة"]
            },
            new ModuleTemplate
            {
                Key = "scheduling",
                Name = "Scheduling",
                NameAr = "المواعيد المتاحة",
                Purpose = "مواعيد العمل والـ slots المتاحة للحجز",
                Responsibilities = ["تعريف مواعيد العمل", "حساب الـ slots الفاضية", "منع الحجز المزدوج"]
            },
            new ModuleTemplate
            {
                Key = "bookings",
                Name = "Bookings",
                NameAr = "الحجوزات",
                Purpose = "إنشاء الحجز وتأكيده وإلغاؤه",
                Responsibilities = ["إنشاء الحجز", "تأكيد/إلغاء/نقل الحجز", "تذكير قبل الموعد"]
            },
            new ModuleTemplate
            {
                Key = "payments",
                Name = "Payments",
                NameAr = "المدفوعات",
                Purpose = "العربون أو السعر الكامل للحجز",
                Responsibilities = ["دفع عربون", "تأكيد الدفع", "استرجاع عند الإلغاء"]
            },
            new ModuleTemplate
            {
                Key = "customers",
                Name = "Customers",
                NameAr = "العملاء",
                Purpose = "بيانات العملاء وسجل حجوزاتهم",
                Responsibilities = ["بيانات العميل", "سجل الحجوزات", "منع الـ no-show"]
            }
        ],
        Entities =
        [
            new EntityTemplate
            {
                Name = "Service",
                ModuleKey = "services",
                Description = "خدمة قابلة للحجز",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("Name", "string", "اسم الخدمة"),
                    new("DurationMinutes", "int", "مدة الخدمة بالدقايق"),
                    new("Price", "decimal", "سعر الخدمة"),
                    new("IsActive", "bool", "هل الخدمة متاحة للحجز")
                ],
                Relationships = [new("one-to-many", "Booking", "الخدمة لها حجوزات")]
            },
            new EntityTemplate
            {
                Name = "Provider",
                ModuleKey = "services",
                Description = "مقدم الخدمة (دكتور، كابتن، مصفف)",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("FullName", "string", "اسم مقدم الخدمة"),
                    new("Title", "string", "التخصص أو المسمى"),
                    new("Bio", "string", "نبذة قصيرة", false, false),
                    new("IsActive", "bool", "هل بيستقبل حجوزات")
                ],
                Relationships =
                [
                    new("one-to-many", "AvailabilitySlot", "لمقدم الخدمة مواعيد عمل"),
                    new("one-to-many", "Booking", "لمقدم الخدمة حجوزات")
                ]
            },
            new EntityTemplate
            {
                Name = "AvailabilitySlot",
                ModuleKey = "scheduling",
                Description = "فترة عمل أسبوعية قابلة للتقسيم لمواعيد",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("ProviderId", "Guid", "FK لمقدم الخدمة"),
                    new("DayOfWeek", "int", "0 = الأحد ... 6 = السبت"),
                    new("StartTime", "TimeSpan", "بداية الفترة"),
                    new("EndTime", "TimeSpan", "نهاية الفترة"),
                    new("IsActive", "bool", "هل الفترة شغالة")
                ],
                Relationships = [new("many-to-one", "Provider", "كل فترة تابعة لمقدم خدمة")]
            },
            new EntityTemplate
            {
                Name = "Booking",
                ModuleKey = "bookings",
                Description = "الحجز نفسه",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("CustomerId", "Guid", "FK للعميل"),
                    new("ServiceId", "Guid", "FK للخدمة"),
                    new("ProviderId", "Guid", "FK لمقدم الخدمة"),
                    new("StartsAt", "DateTimeOffset", "وقت بداية الحجز"),
                    new("EndsAt", "DateTimeOffset", "وقت نهاية الحجز"),
                    new("Status", "string", "Pending / Confirmed / Cancelled / Completed / NoShow"),
                    new("Notes", "string", "ملاحظات العميل", false, false)
                ],
                Relationships =
                [
                    new("many-to-one", "Customer", "كل حجز لعميل"),
                    new("many-to-one", "Service", "كل حجز على خدمة"),
                    new("many-to-one", "Provider", "كل حجز مع مقدم خدمة"),
                    new("one-to-one", "Payment", "لكل حجز دفعة")
                ]
            },
            new EntityTemplate
            {
                Name = "Customer",
                ModuleKey = "customers",
                Description = "العميل اللي بيحجز",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("FullName", "string", "اسم العميل"),
                    new("Phone", "string", "رقم الموبايل"),
                    new("Email", "string", "البريد الإلكتروني", false, false),
                    new("CreatedAt", "DateTimeOffset", "تاريخ التسجيل")
                ],
                Relationships = [new("one-to-many", "Booking", "العميل له حجوزات")]
            },
            new EntityTemplate
            {
                Name = "Payment",
                ModuleKey = "payments",
                Description = "دفعة أو عربون على حجز",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("BookingId", "Guid", "FK للحجز"),
                    new("Amount", "decimal", "المبلغ"),
                    new("Status", "string", "Pending / Paid / Refunded"),
                    new("Provider", "string", "بوابة الدفع"),
                    new("PaidAt", "DateTimeOffset?", "وقت الدفع", false, false)
                ],
                Relationships = [new("one-to-one", "Booking", "كل دفعة مرتبطة بحجز واحد")]
            },
            new EntityTemplate
            {
                Name = "Review",
                ModuleKey = "bookings",
                Description = "تقييم العميل بعد الحجز",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("BookingId", "Guid", "FK للحجز"),
                    new("Rating", "int", "من 1 لـ 5"),
                    new("Comment", "string", "نص التقييم", false, false)
                ],
                Relationships = [new("one-to-one", "Booking", "كل تقييم لحجز واحد")]
            }
        ],
        ExtraEndpoints =
        [
            new("scheduling", "GET", "/api/availability", "المواعيد الفاضية لمقدم خدمة في يوم معين", false),
            new("bookings", "POST", "/api/bookings/{id}/cancel", "إلغاء حجز"),
            new("bookings", "POST", "/api/bookings/{id}/reschedule", "نقل الحجز لموعد تاني"),
            new("payments", "POST", "/api/payments/webhook", "تأكيد الدفع من البوابة", false)
        ],
        Dependencies =
        [
            new("bookings", "scheduling", "sync", "الحجز بيتأكد إن الـ slot فاضي قبل ما يتثبت"),
            new("bookings", "services", "sync", "الحجز محتاج الخدمة ومقدمها والسعر"),
            new("payments", "bookings", "sync", "الدفع مربوط بالحجز"),
            new("scheduling", "services", "sync", "الـ slots معرّفة على مقدم الخدمة")
        ]
    };

    public static ArchetypePack Learning() => new()
    {
        Key = "lms",
        Label = "منصة تعليمية",
        Keywords =
        [
            "كورس", "كورسات", "تعليم", "طلاب", "طالب", "دروس", "درس", "تعلم", "اختبار", "امتحان", "شهادة",
            "course", "learning", "lms", "student", "lesson", "quiz", "exam", "certificate"
        ],
        Modules =
        [
            new ModuleTemplate
            {
                Key = "courses",
                Name = "Courses",
                NameAr = "الكورسات",
                Purpose = "إنشاء الكورسات ونشرها وإدارتها",
                Responsibilities = ["CRUD للكورسات", "نشر/أرشفة الكورس", "مراجعات الكورس"]
            },
            new ModuleTemplate
            {
                Key = "content",
                Name = "Content",
                NameAr = "المحتوى",
                Purpose = "الدروس وترتيبها جوه الكورس",
                Responsibilities = ["إضافة دروس وترتيبها", "رفع فيديو أو ملف", "تحديث المحتوى"]
            },
            new ModuleTemplate
            {
                Key = "enrollments",
                Name = "Enrollments",
                NameAr = "الاشتراكات والتقدم",
                Purpose = "اشتراك الطالب وتتبع تقدمه",
                Responsibilities = ["اشتراك الطالب في كورس", "تتبع إكمال الدروس", "حساب نسبة التقدم"]
            },
            new ModuleTemplate
            {
                Key = "assessments",
                Name = "Assessments",
                NameAr = "الاختبارات",
                Purpose = "الاختبارات والأسئلة ومحاولات الطلاب",
                Responsibilities = ["إنشاء اختبار وأسئلة", "تسليم محاولة وحساب الدرجة", "حد النجاح"]
            }
        ],
        Entities =
        [
            new EntityTemplate
            {
                Name = "Course",
                ModuleKey = "courses",
                Description = "الكورس اللي بيتعرض للطلاب",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("Title", "string", "عنوان الكورس"),
                    new("Description", "string", "وصف الكورس", false, false),
                    new("InstructorId", "Guid", "المدرب صاحب الكورس"),
                    new("Price", "decimal", "سعر الكورس"),
                    new("Level", "string", "Beginner / Intermediate / Advanced"),
                    new("Status", "string", "Draft / Published / Archived"),
                    new("CreatedAt", "DateTimeOffset", "وقت الإنشاء")
                ],
                Relationships =
                [
                    new("one-to-many", "Lesson", "الكورس فيه دروس"),
                    new("one-to-many", "Enrollment", "الكورس له اشتراكات"),
                    new("one-to-many", "Review", "الكورس له مراجعات")
                ]
            },
            new EntityTemplate
            {
                Name = "Lesson",
                ModuleKey = "content",
                Description = "درس جوه الكورس",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("CourseId", "Guid", "FK للكورس"),
                    new("Title", "string", "عنوان الدرس"),
                    new("ContentUrl", "string", "رابط الفيديو أو الملف"),
                    new("OrderIndex", "int", "ترتيب الدرس"),
                    new("DurationMinutes", "int", "مدة الدرس")
                ],
                Relationships =
                [
                    new("many-to-one", "Course", "كل درس جوه كورس"),
                    new("one-to-many", "Quiz", "الدرس له اختبارات")
                ]
            },
            new EntityTemplate
            {
                Name = "Enrollment",
                ModuleKey = "enrollments",
                Description = "اشتراك طالب في كورس",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("StudentId", "Guid", "FK للطالب"),
                    new("CourseId", "Guid", "FK للكورس"),
                    new("Status", "string", "Active / Completed / Cancelled"),
                    new("EnrolledAt", "DateTimeOffset", "وقت الاشتراك"),
                    new("ProgressPercent", "int", "نسبة التقدم من 0 لـ 100")
                ],
                Relationships =
                [
                    new("many-to-one", "Course", "الاشتراك في كورس"),
                    new("one-to-many", "LessonProgress", "الاشتراك له تقدم لكل درس")
                ]
            },
            new EntityTemplate
            {
                Name = "LessonProgress",
                ModuleKey = "enrollments",
                Description = "حالة إكمال درس لطالب",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("EnrollmentId", "Guid", "FK للاشتراك"),
                    new("LessonId", "Guid", "FK للدرس"),
                    new("IsCompleted", "bool", "هل الدرس اتخلص"),
                    new("CompletedAt", "DateTimeOffset?", "وقت الإكمال", false, false)
                ],
                Relationships =
                [
                    new("many-to-one", "Enrollment", "التقدم تابع لاشتراك"),
                    new("many-to-one", "Lesson", "التقدم لدرس معين")
                ]
            },
            new EntityTemplate
            {
                Name = "Quiz",
                ModuleKey = "assessments",
                Description = "اختبار على درس",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("LessonId", "Guid", "FK للدرس"),
                    new("Title", "string", "عنوان الاختبار"),
                    new("PassScore", "int", "درجة النجاح")
                ],
                Relationships =
                [
                    new("many-to-one", "Lesson", "الاختبار على درس"),
                    new("one-to-many", "Question", "الاختبار فيه أسئلة"),
                    new("one-to-many", "QuizAttempt", "الاختبار له محاولات")
                ]
            },
            new EntityTemplate
            {
                Name = "Question",
                ModuleKey = "assessments",
                Description = "سؤال جوه اختبار",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("QuizId", "Guid", "FK للاختبار"),
                    new("Text", "string", "نص السؤال"),
                    new("Type", "string", "MultipleChoice / TrueFalse"),
                    new("OptionsJson", "string", "الاختيارات في JSON")
                ],
                Relationships = [new("many-to-one", "Quiz", "كل سؤال جوه اختبار")]
            },
            new EntityTemplate
            {
                Name = "QuizAttempt",
                ModuleKey = "assessments",
                Description = "محاولة طالب في اختبار",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("QuizId", "Guid", "FK للاختبار"),
                    new("StudentId", "Guid", "FK للطالب"),
                    new("Score", "decimal", "الدرجة"),
                    new("SubmittedAt", "DateTimeOffset", "وقت التسليم")
                ],
                Relationships = [new("many-to-one", "Quiz", "كل محاولة على اختبار")]
            },
            new EntityTemplate
            {
                Name = "Review",
                ModuleKey = "courses",
                Description = "مراجعة الطالب للكورس",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("CourseId", "Guid", "FK للكورس"),
                    new("StudentId", "Guid", "FK للطالب"),
                    new("Rating", "int", "من 1 لـ 5"),
                    new("Comment", "string", "نص المراجعة", false, false),
                    new("CreatedAt", "DateTimeOffset", "وقت المراجعة")
                ],
                Relationships = [new("many-to-one", "Course", "كل مراجعة على كورس")]
            }
        ],
        ExtraEndpoints =
        [
            new("courses", "POST", "/api/courses/{id}/publish", "نشر الكورس للطلاب"),
            new("enrollments", "POST", "/api/enrollments/{id}/lessons/{lessonId}/complete", "تعليم درس كـ مكتمل"),
            new("enrollments", "GET", "/api/courses/{id}/progress", "تقدم الطالب في كورس معين"),
            new("assessments", "POST", "/api/quizzes/{id}/attempts", "تسليم محاولة اختبار وحساب الدرجة"),
            new("courses", "POST", "/api/courses/{id}/reviews", "إضافة مراجعة للكورس")
        ],
        Dependencies =
        [
            new("content", "courses", "sync", "الدروس جزء من الكورس"),
            new("enrollments", "courses", "sync", "الاشتراك مربوط بكورس موجود"),
            new("assessments", "content", "sync", "الاختبارات مرتبطة بدروس"),
            new("enrollments", "assessments", "event", "لما الطالب يخلص اختبار التقدم بيتحدث")
        ]
    };

    public static ArchetypePack TaskManagement() => new()
    {
        Key = "task",
        Label = "نظام إدارة مهام ومشاريع",
        Keywords =
        [
            "مهام", "مهمة", "مشروع", "مشاريع", "فريق", "تاسك", "كانبان", "لوحة", "تعاون",
            "task", "todo", "project", "kanban", "board", "team", "issue", "sprint"
        ],
        Modules =
        [
            new ModuleTemplate
            {
                Key = "projects",
                Name = "Projects",
                NameAr = "المشاريع",
                Purpose = "إنشاء المشاريع وإدارة إعداداتها",
                Responsibilities = ["CRUD للمشاريع", "أرشفة مشروع", "إعدادات المشروع"]
            },
            new ModuleTemplate
            {
                Key = "tasks",
                Name = "Work Items",
                NameAr = "المهام",
                Purpose = "المهام وحالاتها وأولوياتها",
                Responsibilities = ["CRUD للمهام", "تغيير الحالة", "الترتيب في الـ board"]
            },
            new ModuleTemplate
            {
                Key = "collaboration",
                Name = "Collaboration",
                NameAr = "التعليقات والمرفقات",
                Purpose = "النقاش والمرفقات على المهام",
                Responsibilities = ["تعليقات على المهام", "رفع مرفقات", "إشعار أصحاب المهمة"]
            },
            new ModuleTemplate
            {
                Key = "teams",
                Name = "Teams",
                NameAr = "الفرق",
                Purpose = "أعضاء الفريق وأدوارهم",
                Responsibilities = ["إضافة عضو للمشروع", "تحديد الدور", "إزالة عضو"]
            }
        ],
        Entities =
        [
            new EntityTemplate
            {
                Name = "Project",
                ModuleKey = "projects",
                Description = "المشروع اللي بيتجمع تحته مهام",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("Name", "string", "اسم المشروع"),
                    new("Description", "string", "وصف المشروع", false, false),
                    new("OwnerId", "Guid", "صاحب المشروع"),
                    new("Status", "string", "Active / Archived"),
                    new("StartDate", "DateOnly?", "تاريخ البداية", false, false),
                    new("DueDate", "DateOnly?", "تاريخ التسليم", false, false),
                    new("CreatedAt", "DateTimeOffset", "وقت الإنشاء")
                ],
                Relationships =
                [
                    new("one-to-many", "TaskItem", "المشروع فيه مهام"),
                    new("one-to-many", "ProjectMember", "المشروع له أعضاء"),
                    new("one-to-many", "Label", "المشروع له وسوم")
                ]
            },
            new EntityTemplate
            {
                Name = "ProjectMember",
                ModuleKey = "teams",
                Description = "عضوية مستخدم في مشروع",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("ProjectId", "Guid", "FK للمشروع"),
                    new("UserId", "Guid", "FK للمستخدم"),
                    new("Role", "string", "Owner / Admin / Member"),
                    new("JoinedAt", "DateTimeOffset", "وقت الانضمام")
                ],
                Relationships = [new("many-to-one", "Project", "العضوية جوه مشروع")]
            },
            new EntityTemplate
            {
                Name = "TaskItem",
                ModuleKey = "tasks",
                Description = "المهمة نفسها",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("ProjectId", "Guid", "FK للمشروع"),
                    new("Title", "string", "عنوان المهمة"),
                    new("Description", "string", "تفاصيل المهمة", false, false),
                    new("Status", "string", "Todo / InProgress / Review / Done"),
                    new("Priority", "string", "Low / Medium / High / Urgent"),
                    new("AssigneeId", "Guid?", "المسؤول عن المهمة", false, false),
                    new("DueDate", "DateOnly?", "تاريخ التسليم", false, false),
                    new("EstimateHours", "decimal?", "التقدير بالساعات", false, false),
                    new("CreatedAt", "DateTimeOffset", "وقت الإنشاء")
                ],
                Relationships =
                [
                    new("many-to-one", "Project", "كل مهمة جوه مشروع"),
                    new("one-to-many", "Comment", "المهمة عليها تعليقات"),
                    new("one-to-many", "Attachment", "المهمة عليها مرفقات"),
                    new("one-to-many", "TaskLabel", "المهمة عليها وسوم")
                ]
            },
            new EntityTemplate
            {
                Name = "Label",
                ModuleKey = "projects",
                Description = "وسم جوه مشروع",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("ProjectId", "Guid", "FK للمشروع"),
                    new("Name", "string", "اسم الوسم"),
                    new("Color", "string", "لون الوسم (hex)")
                ],
                Relationships =
                [
                    new("many-to-one", "Project", "الوسم جوه مشروع"),
                    new("one-to-many", "TaskLabel", "الوسم على مهام كتير")
                ]
            },
            new EntityTemplate
            {
                Name = "TaskLabel",
                ModuleKey = "tasks",
                Description = "جدول ربط بين المهمة والوسم",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("TaskItemId", "Guid", "FK للمهمة"),
                    new("LabelId", "Guid", "FK للوسم")
                ],
                Relationships =
                [
                    new("many-to-one", "TaskItem", "الربط تابع لمهمة"),
                    new("many-to-one", "Label", "الربط تابع لوسم")
                ]
            },
            new EntityTemplate
            {
                Name = "Comment",
                ModuleKey = "collaboration",
                Description = "تعليق على مهمة",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("TaskItemId", "Guid", "FK للمهمة"),
                    new("AuthorId", "Guid", "صاحب التعليق"),
                    new("Body", "string", "نص التعليق"),
                    new("CreatedAt", "DateTimeOffset", "وقت التعليق")
                ],
                Relationships = [new("many-to-one", "TaskItem", "كل تعليق على مهمة")]
            },
            new EntityTemplate
            {
                Name = "Attachment",
                ModuleKey = "collaboration",
                Description = "ملف مرفق على مهمة",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("TaskItemId", "Guid", "FK للمهمة"),
                    new("FileName", "string", "اسم الملف"),
                    new("Url", "string", "رابط الملف"),
                    new("SizeBytes", "long", "حجم الملف بالبايت")
                ],
                Relationships = [new("many-to-one", "TaskItem", "كل مرفق على مهمة")]
            }
        ],
        ExtraEndpoints =
        [
            new("tasks", "PATCH", "/api/task-items/{id}/status", "تغيير حالة المهمة (drag & drop في الـ board)"),
            new("projects", "GET", "/api/projects/{id}/board", "كل مهام المشروع مجمعة بالحالة"),
            new("teams", "POST", "/api/projects/{id}/members", "إضافة عضو للفريق"),
            new("collaboration", "POST", "/api/task-items/{id}/comments", "إضافة تعليق على مهمة")
        ],
        Dependencies =
        [
            new("tasks", "projects", "sync", "المهمة بتعيش جوه مشروع"),
            new("collaboration", "tasks", "sync", "التعليقات والمرفقات مربوطة بمهمة"),
            new("teams", "projects", "sync", "عضوية الفريق مربوطة بالمشروع")
        ]
    };

    public static ArchetypePack Cms() => new()
    {
        Key = "cms",
        Label = "مدونة أو نظام إدارة محتوى",
        Keywords =
        [
            "مدونة", "مقال", "مقالات", "محتوى", "نشر", "كاتب", "تصنيفات", "وسوم", "مجلة",
            "blog", "cms", "article", "post", "magazine", "publish", "editor"
        ],
        Modules =
        [
            new ModuleTemplate
            {
                Key = "content",
                Name = "Content",
                NameAr = "المحتوى",
                Purpose = "المقالات والصفحات ونشرها",
                Responsibilities = ["CRUD للمقالات", "نشر/إلغاء نشر", "جدولة النشر"]
            },
            new ModuleTemplate
            {
                Key = "taxonomy",
                Name = "Taxonomy",
                NameAr = "التصنيفات والوسوم",
                Purpose = "تنظيم المحتوى بتصنيفات ووسوم",
                Responsibilities = ["إدارة التصنيفات", "إدارة الوسوم", "ربط المقال بها"]
            },
            new ModuleTemplate
            {
                Key = "comments",
                Name = "Comments",
                NameAr = "التعليقات",
                Purpose = "تعليقات القراء والموافقة عليها",
                Responsibilities = ["استقبال تعليق", "موافقة/رفض", "حماية من الـ spam"]
            },
            new ModuleTemplate
            {
                Key = "media",
                Name = "Media",
                NameAr = "الوسائط",
                Purpose = "رفع الصور والملفات وربطها بالمحتوى",
                Responsibilities = ["رفع ملف", "توليد thumbnails", "حذف ملف مش مستخدم"]
            }
        ],
        Entities =
        [
            new EntityTemplate
            {
                Name = "Post",
                ModuleKey = "content",
                Description = "المقال",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("Title", "string", "عنوان المقال"),
                    new("Slug", "string", "نسخة من العنوان للـ URL"),
                    new("Body", "string", "محتوى المقال"),
                    new("AuthorId", "Guid", "كاتب المقال"),
                    new("CategoryId", "Guid", "FK للتصنيف"),
                    new("Status", "string", "Draft / Published / Archived"),
                    new("PublishedAt", "DateTimeOffset?", "وقت النشر", false, false),
                    new("CoverImageId", "Guid?", "صورة الغلاف", false, false)
                ],
                Relationships =
                [
                    new("many-to-one", "Category", "كل مقال تحت تصنيف"),
                    new("one-to-many", "PostTag", "المقال عليه وسوم"),
                    new("one-to-many", "Comment", "المقال عليه تعليقات")
                ]
            },
            new EntityTemplate
            {
                Name = "Category",
                ModuleKey = "taxonomy",
                Description = "تصنيف المقالات",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("Name", "string", "اسم التصنيف"),
                    new("Slug", "string", "نسخة من الاسم للـ URL"),
                    new("ParentId", "Guid?", "التصنيف الأب", false, false)
                ],
                Relationships =
                [
                    new("one-to-many", "Post", "التصنيف فيه مقالات"),
                    new("one-to-many", "Category", "التصنيف الأب له أبناء")
                ]
            },
            new EntityTemplate
            {
                Name = "Tag",
                ModuleKey = "taxonomy",
                Description = "وسم حر على المقالات",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("Name", "string", "اسم الوسم"),
                    new("Slug", "string", "نسخة من الاسم للـ URL")
                ],
                Relationships = [new("one-to-many", "PostTag", "الوسم على مقالات كتير")]
            },
            new EntityTemplate
            {
                Name = "PostTag",
                ModuleKey = "taxonomy",
                Description = "جدول ربط بين المقال والوسم",
                IsAggregate = false,
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("PostId", "Guid", "FK للمقال"),
                    new("TagId", "Guid", "FK للوسم")
                ],
                Relationships =
                [
                    new("many-to-one", "Post", "الربط تابع لمقال"),
                    new("many-to-one", "Tag", "الربط تابع لوسم")
                ]
            },
            new EntityTemplate
            {
                Name = "Comment",
                ModuleKey = "comments",
                Description = "تعليق قارئ على مقال",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("PostId", "Guid", "FK للمقال"),
                    new("AuthorName", "string", "اسم صاحب التعليق"),
                    new("AuthorEmail", "string", "بريد صاحب التعليق"),
                    new("Body", "string", "نص التعليق"),
                    new("IsApproved", "bool", "هل التعليق معتمد"),
                    new("CreatedAt", "DateTimeOffset", "وقت التعليق")
                ],
                Relationships = [new("many-to-one", "Post", "كل تعليق على مقال")]
            },
            new EntityTemplate
            {
                Name = "MediaAsset",
                ModuleKey = "media",
                Description = "ملف مرفوع (صورة أو مستند)",
                Properties =
                [
                    new("Id", "Guid", "المعرّف الأساسي (PK)", true),
                    new("FileName", "string", "اسم الملف"),
                    new("Url", "string", "رابط الملف"),
                    new("MimeType", "string", "نوع الملف"),
                    new("SizeBytes", "long", "حجم الملف بالبايت")
                ],
                Relationships = []
            }
        ],
        ExtraEndpoints =
        [
            new("content", "POST", "/api/posts/{id}/publish", "نشر مقال"),
            new("content", "POST", "/api/posts/{id}/comments", "إضافة تعليق على مقال", false),
            new("comments", "POST", "/api/comments/{id}/approve", "الموافقة على تعليق"),
            new("taxonomy", "GET", "/api/posts/search", "بحث في المقالات بالكلمة والتصنيف والوسم", false)
        ],
        Dependencies =
        [
            new("content", "taxonomy", "sync", "المقال بيتصنف تحت تصنيف ووسوم"),
            new("comments", "content", "sync", "التعليق مربوط بمقال"),
            new("media", "content", "event", "الصور بتتربط بالمقال كـ cover أو محتوى")
        ]
    };
}
