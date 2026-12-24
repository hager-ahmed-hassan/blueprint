import { ArchetypePack } from './types';

/**
 * Ported 1:1 from api/Blueprint.Api/Generation/ArchetypeCatalog.cs.
 * Data only: the same packs, modules, entities, endpoints and dependencies, with the same Arabic wording.
 */
export const PACKS: ArchetypePack[] = [
  {
    key: 'ecommerce',
    label: 'متجر إلكتروني',
    keywords: [
      'متجر',
      'تجارة',
      'بيع',
      'شراء',
      'منتجات',
      'سلة',
      'طلب',
      'طلبات',
      'دفع',
      'شحن',
      'مخزون',
      'store',
      'shop',
      'ecommerce',
      'e-commerce',
      'cart',
      'checkout',
      'product',
      'order',
      'payment',
      'inventory'
    ],
    modules: [
            {
        key: 'catalog',
        name: 'Catalog',
        nameAr: 'الكتالوج',
        layer: 'domain',
        purpose: 'إدارة المنتجات والتصنيفات والمراجعات',
        responsibilities: [
          'CRUD للمنتجات والتصنيفات',
          'بحث وفلترة المنتجات',
          'تتبع المخزون'
        ]
      },
            {
        key: 'orders',
        name: 'Orders',
        nameAr: 'الطلبات',
        layer: 'domain',
        purpose: 'دورة حياة الطلب من السلة لحد التسليم',
        responsibilities: [
          'إنشاء الطلب وحساب الإجمالي',
          'تتبع حالة الطلب',
          'الإلغاء والاسترجاع'
        ]
      },
            {
        key: 'payments',
        name: 'Payments',
        nameAr: 'المدفوعات',
        layer: 'domain',
        purpose: 'تكامل بوابات الدفع وتسجيل كل معاملة',
        responsibilities: [
          'إنشاء عملية دفع وربطها بالطلب',
          'استقبال webhooks من البوابة',
          'تسجيل الاسترجاع'
        ]
      },
            {
        key: 'customers',
        name: 'Customers',
        nameAr: 'العملاء',
        layer: 'domain',
        purpose: 'بيانات العملاء وعناوين الشحن',
        responsibilities: [
          'إدارة بيانات العميل',
          'إدارة عناوين الشحن',
          'سجل طلبات العميل'
        ]
      }
    ],
    entities: [
            {
        name: 'Product',
        moduleKey: 'catalog',
        description: 'المنتج اللي بيتعرض للبيع',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'Name', type: 'string', note: 'اسم المنتج اللي يظهر للعميل', isKey: false, required: true },
          { name: 'Slug', type: 'string', note: 'نسخة من الاسم للاستخدام في الـ URL', isKey: false, required: true },
          { name: 'Description', type: 'string', note: 'وصف تفصيلي للمنتج', isKey: false, required: false },
          { name: 'Price', type: 'decimal', note: 'السعر قبل الضريبة', isKey: false, required: true },
          { name: 'StockQuantity', type: 'int', note: 'الكمية المتاحة في المخزون', isKey: false, required: true },
          { name: 'IsActive', type: 'bool', note: 'هل المنتج ظاهر للبيع', isKey: false, required: true },
          { name: 'CategoryId', type: 'Guid', note: 'FK للتصنيف', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Category', description: 'كل منتج تابع لتصنيف واحد' },
          { kind: 'one-to-many', target: 'Review', description: 'المنتج له أكتر من مراجعة' },
          { kind: 'one-to-many', target: 'OrderItem', description: 'المنتج بيتكرر في بنود الطلبات' }
        ]
      },
            {
        name: 'Category',
        moduleKey: 'catalog',
        description: 'تصنيف المنتجات، ممكن يكون متداخل',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'Name', type: 'string', note: 'اسم التصنيف', isKey: false, required: true },
          { name: 'Slug', type: 'string', note: 'نسخة من الاسم للـ URL', isKey: false, required: true },
          { name: 'ParentId', type: 'Guid?', note: 'التصنيف الأب لو التصنيفات متداخلة', isKey: false, required: false }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'Product', description: 'التصنيف فيه منتجات كتير' },
          { kind: 'one-to-many', target: 'Category', description: 'التصنيف الأب له تصنيفات أبناء' }
        ]
      },
            {
        name: 'Customer',
        moduleKey: 'customers',
        description: 'العميل اللي بيشتري',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'FullName', type: 'string', note: 'اسم العميل', isKey: false, required: true },
          { name: 'Email', type: 'string', note: 'البريد الإلكتروني', isKey: false, required: true },
          { name: 'Phone', type: 'string', note: 'رقم الموبايل', isKey: false, required: true },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'تاريخ التسجيل', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'Address', description: 'العميل له أكتر من عنوان' },
          { kind: 'one-to-many', target: 'Order', description: 'العميل له طلبات' }
        ]
      },
            {
        name: 'Address',
        moduleKey: 'customers',
        description: 'عنوان شحن للعميل',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'CustomerId', type: 'Guid', note: 'FK للعميل', isKey: false, required: true },
          { name: 'City', type: 'string', note: 'المدينة', isKey: false, required: true },
          { name: 'Street', type: 'string', note: 'الشارع', isKey: false, required: true },
          { name: 'Building', type: 'string', note: 'رقم المبنى', isKey: false, required: true },
          { name: 'IsDefault', type: 'bool', note: 'هل ده العنوان الافتراضي', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Customer', description: 'كل عنوان تابع لعميل واحد' }
        ]
      },
            {
        name: 'Order',
        moduleKey: 'orders',
        description: 'طلب الشراء',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'OrderNumber', type: 'string', note: 'رقم الطلب اللي بيتعرض للعميل', isKey: false, required: true },
          { name: 'CustomerId', type: 'Guid', note: 'FK للعميل', isKey: false, required: true },
          { name: 'Status', type: 'string', note: 'Pending / Paid / Shipped / Delivered / Cancelled', isKey: false, required: true },
          { name: 'Subtotal', type: 'decimal', note: 'إجمالي البنود قبل الشحن', isKey: false, required: true },
          { name: 'ShippingFees', type: 'decimal', note: 'مصاريف الشحن', isKey: false, required: true },
          { name: 'Total', type: 'decimal', note: 'الإجمالي النهائي', isKey: false, required: true },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'وقت إنشاء الطلب', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Customer', description: 'كل طلب تابع لعميل' },
          { kind: 'one-to-many', target: 'OrderItem', description: 'الطلب فيه بنود' },
          { kind: 'one-to-one', target: 'Payment', description: 'لكل طلب عملية دفع واحدة' }
        ]
      },
            {
        name: 'OrderItem',
        moduleKey: 'orders',
        description: 'بند جوه الطلب',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'OrderId', type: 'Guid', note: 'FK للطلب', isKey: false, required: true },
          { name: 'ProductId', type: 'Guid', note: 'FK للمنتج', isKey: false, required: true },
          { name: 'Quantity', type: 'int', note: 'الكمية', isKey: false, required: true },
          { name: 'UnitPrice', type: 'decimal', note: 'سعر المنتج وقت الطلب', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Order', description: 'كل بند تابع لطلب' },
          { kind: 'many-to-one', target: 'Product', description: 'كل بند بيشاور على منتج' }
        ]
      },
            {
        name: 'Payment',
        moduleKey: 'payments',
        description: 'عملية الدفع المرتبطة بالطلب',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'OrderId', type: 'Guid', note: 'FK للطلب', isKey: false, required: true },
          { name: 'Provider', type: 'string', note: 'اسم بوابة الدفع', isKey: false, required: true },
          { name: 'Status', type: 'string', note: 'Pending / Succeeded / Failed / Refunded', isKey: false, required: true },
          { name: 'Amount', type: 'decimal', note: 'المبلغ المدفوع', isKey: false, required: true },
          { name: 'TransactionRef', type: 'string', note: 'رقم المعاملة عند البوابة', isKey: false, required: true },
          { name: 'PaidAt', type: 'DateTimeOffset?', note: 'وقت الدفع', isKey: false, required: false }
        ],
        relationships: [
          { kind: 'one-to-one', target: 'Order', description: 'كل دفعة مرتبطة بطلب واحد' }
        ]
      },
            {
        name: 'Review',
        moduleKey: 'catalog',
        description: 'مراجعة العميل للمنتج',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'ProductId', type: 'Guid', note: 'FK للمنتج', isKey: false, required: true },
          { name: 'CustomerId', type: 'Guid', note: 'FK للعميل', isKey: false, required: true },
          { name: 'Rating', type: 'int', note: 'من 1 لـ 5', isKey: false, required: true },
          { name: 'Comment', type: 'string', note: 'نص المراجعة', isKey: false, required: false },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'وقت المراجعة', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Product', description: 'كل مراجعة على منتج' },
          { kind: 'many-to-one', target: 'Customer', description: 'كل مراجعة من عميل' }
        ]
      }
    ],
    extraEndpoints: [
            { moduleKey: 'orders', method: 'POST', path: '/api/orders/{id}/checkout', summary: 'تحويل السلة لطلب وبدء عملية الدفع', authRequired: true },
            { moduleKey: 'orders', method: 'PUT', path: '/api/orders/{id}/status', summary: 'تغيير حالة الطلب (للدعم والأدمن)', authRequired: true },
            { moduleKey: 'payments', method: 'POST', path: '/api/payments/webhook', summary: 'استقبال تأكيد الدفع من البوابة (بيتحقق من التوقيع بدل الـ JWT)', authRequired: false },
            { moduleKey: 'payments', method: 'POST', path: '/api/payments/{id}/refund', summary: 'استرجاع مبلغ مدفوع', authRequired: true },
            { moduleKey: 'catalog', method: 'GET', path: '/api/categories/{id}/products', summary: 'منتجات تصنيف معين', authRequired: false }
    ],
    dependencies: [
            { from: 'orders', to: 'catalog', kind: 'sync', reason: 'الطلب بيقرأ سعر المنتج ويتحقق من المخزون قبل ما يتأكد' },
            { from: 'orders', to: 'customers', kind: 'sync', reason: 'الطلب محتاج بيانات العميل وعنوان الشحن' },
            { from: 'payments', to: 'orders', kind: 'sync', reason: 'كل دفعة مربوطة بطلب وبتتأكد من إجماليه' },
            { from: 'catalog', to: 'customers', kind: 'event', reason: 'المراجعة بتحتاج تتأكد إن العميل اشترى المنتج فعلاً' }
    ]
  },
  {
    key: 'booking',
    label: 'نظام حجز ومواعيد',
    keywords: [
      'حجز',
      'حجوزات',
      'مواعيد',
      'ميعاد',
      'عيادة',
      'دكتور',
      'مطعم',
      'فندق',
      'صالون',
      'جلسة',
      'تقويم',
      'booking',
      'reservation',
      'appointment',
      'schedule',
      'clinic',
      'hotel',
      'salon',
      'slot'
    ],
    modules: [
            {
        key: 'services',
        name: 'Services & Providers',
        nameAr: 'الخدمات ومقدميها',
        layer: 'domain',
        purpose: 'تعريف الخدمات والأسعار ومقدمي الخدمة',
        responsibilities: [
          'CRUD للخدمات والأسعار',
          'بيانات مقدمي الخدمة',
          'تفعيل/تعطيل خدمة'
        ]
      },
            {
        key: 'scheduling',
        name: 'Scheduling',
        nameAr: 'المواعيد المتاحة',
        layer: 'domain',
        purpose: 'مواعيد العمل والـ slots المتاحة للحجز',
        responsibilities: [
          'تعريف مواعيد العمل',
          'حساب الـ slots الفاضية',
          'منع الحجز المزدوج'
        ]
      },
            {
        key: 'bookings',
        name: 'Bookings',
        nameAr: 'الحجوزات',
        layer: 'domain',
        purpose: 'إنشاء الحجز وتأكيده وإلغاؤه',
        responsibilities: [
          'إنشاء الحجز',
          'تأكيد/إلغاء/نقل الحجز',
          'تذكير قبل الموعد'
        ]
      },
            {
        key: 'payments',
        name: 'Payments',
        nameAr: 'المدفوعات',
        layer: 'domain',
        purpose: 'العربون أو السعر الكامل للحجز',
        responsibilities: [
          'دفع عربون',
          'تأكيد الدفع',
          'استرجاع عند الإلغاء'
        ]
      },
            {
        key: 'customers',
        name: 'Customers',
        nameAr: 'العملاء',
        layer: 'domain',
        purpose: 'بيانات العملاء وسجل حجوزاتهم',
        responsibilities: [
          'بيانات العميل',
          'سجل الحجوزات',
          'منع الـ no-show'
        ]
      }
    ],
    entities: [
            {
        name: 'Service',
        moduleKey: 'services',
        description: 'خدمة قابلة للحجز',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'Name', type: 'string', note: 'اسم الخدمة', isKey: false, required: true },
          { name: 'DurationMinutes', type: 'int', note: 'مدة الخدمة بالدقايق', isKey: false, required: true },
          { name: 'Price', type: 'decimal', note: 'سعر الخدمة', isKey: false, required: true },
          { name: 'IsActive', type: 'bool', note: 'هل الخدمة متاحة للحجز', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'Booking', description: 'الخدمة لها حجوزات' }
        ]
      },
            {
        name: 'Provider',
        moduleKey: 'services',
        description: 'مقدم الخدمة (دكتور، كابتن، مصفف)',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'FullName', type: 'string', note: 'اسم مقدم الخدمة', isKey: false, required: true },
          { name: 'Title', type: 'string', note: 'التخصص أو المسمى', isKey: false, required: true },
          { name: 'Bio', type: 'string', note: 'نبذة قصيرة', isKey: false, required: false },
          { name: 'IsActive', type: 'bool', note: 'هل بيستقبل حجوزات', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'AvailabilitySlot', description: 'لمقدم الخدمة مواعيد عمل' },
          { kind: 'one-to-many', target: 'Booking', description: 'لمقدم الخدمة حجوزات' }
        ]
      },
            {
        name: 'AvailabilitySlot',
        moduleKey: 'scheduling',
        description: 'فترة عمل أسبوعية قابلة للتقسيم لمواعيد',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'ProviderId', type: 'Guid', note: 'FK لمقدم الخدمة', isKey: false, required: true },
          { name: 'DayOfWeek', type: 'int', note: '0 = الأحد ... 6 = السبت', isKey: false, required: true },
          { name: 'StartTime', type: 'TimeSpan', note: 'بداية الفترة', isKey: false, required: true },
          { name: 'EndTime', type: 'TimeSpan', note: 'نهاية الفترة', isKey: false, required: true },
          { name: 'IsActive', type: 'bool', note: 'هل الفترة شغالة', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Provider', description: 'كل فترة تابعة لمقدم خدمة' }
        ]
      },
            {
        name: 'Booking',
        moduleKey: 'bookings',
        description: 'الحجز نفسه',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'CustomerId', type: 'Guid', note: 'FK للعميل', isKey: false, required: true },
          { name: 'ServiceId', type: 'Guid', note: 'FK للخدمة', isKey: false, required: true },
          { name: 'ProviderId', type: 'Guid', note: 'FK لمقدم الخدمة', isKey: false, required: true },
          { name: 'StartsAt', type: 'DateTimeOffset', note: 'وقت بداية الحجز', isKey: false, required: true },
          { name: 'EndsAt', type: 'DateTimeOffset', note: 'وقت نهاية الحجز', isKey: false, required: true },
          { name: 'Status', type: 'string', note: 'Pending / Confirmed / Cancelled / Completed / NoShow', isKey: false, required: true },
          { name: 'Notes', type: 'string', note: 'ملاحظات العميل', isKey: false, required: false }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Customer', description: 'كل حجز لعميل' },
          { kind: 'many-to-one', target: 'Service', description: 'كل حجز على خدمة' },
          { kind: 'many-to-one', target: 'Provider', description: 'كل حجز مع مقدم خدمة' },
          { kind: 'one-to-one', target: 'Payment', description: 'لكل حجز دفعة' }
        ]
      },
            {
        name: 'Customer',
        moduleKey: 'customers',
        description: 'العميل اللي بيحجز',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'FullName', type: 'string', note: 'اسم العميل', isKey: false, required: true },
          { name: 'Phone', type: 'string', note: 'رقم الموبايل', isKey: false, required: true },
          { name: 'Email', type: 'string', note: 'البريد الإلكتروني', isKey: false, required: false },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'تاريخ التسجيل', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'Booking', description: 'العميل له حجوزات' }
        ]
      },
            {
        name: 'Payment',
        moduleKey: 'payments',
        description: 'دفعة أو عربون على حجز',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'BookingId', type: 'Guid', note: 'FK للحجز', isKey: false, required: true },
          { name: 'Amount', type: 'decimal', note: 'المبلغ', isKey: false, required: true },
          { name: 'Status', type: 'string', note: 'Pending / Paid / Refunded', isKey: false, required: true },
          { name: 'Provider', type: 'string', note: 'بوابة الدفع', isKey: false, required: true },
          { name: 'PaidAt', type: 'DateTimeOffset?', note: 'وقت الدفع', isKey: false, required: false }
        ],
        relationships: [
          { kind: 'one-to-one', target: 'Booking', description: 'كل دفعة مرتبطة بحجز واحد' }
        ]
      },
            {
        name: 'Review',
        moduleKey: 'bookings',
        description: 'تقييم العميل بعد الحجز',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'BookingId', type: 'Guid', note: 'FK للحجز', isKey: false, required: true },
          { name: 'Rating', type: 'int', note: 'من 1 لـ 5', isKey: false, required: true },
          { name: 'Comment', type: 'string', note: 'نص التقييم', isKey: false, required: false }
        ],
        relationships: [
          { kind: 'one-to-one', target: 'Booking', description: 'كل تقييم لحجز واحد' }
        ]
      }
    ],
    extraEndpoints: [
            { moduleKey: 'scheduling', method: 'GET', path: '/api/availability', summary: 'المواعيد الفاضية لمقدم خدمة في يوم معين', authRequired: false },
            { moduleKey: 'bookings', method: 'POST', path: '/api/bookings/{id}/cancel', summary: 'إلغاء حجز', authRequired: true },
            { moduleKey: 'bookings', method: 'POST', path: '/api/bookings/{id}/reschedule', summary: 'نقل الحجز لموعد تاني', authRequired: true },
            { moduleKey: 'payments', method: 'POST', path: '/api/payments/webhook', summary: 'تأكيد الدفع من البوابة', authRequired: false }
    ],
    dependencies: [
            { from: 'bookings', to: 'scheduling', kind: 'sync', reason: 'الحجز بيتأكد إن الـ slot فاضي قبل ما يتثبت' },
            { from: 'bookings', to: 'services', kind: 'sync', reason: 'الحجز محتاج الخدمة ومقدمها والسعر' },
            { from: 'payments', to: 'bookings', kind: 'sync', reason: 'الدفع مربوط بالحجز' },
            { from: 'scheduling', to: 'services', kind: 'sync', reason: 'الـ slots معرّفة على مقدم الخدمة' }
    ]
  },
  {
    key: 'lms',
    label: 'منصة تعليمية',
    keywords: [
      'كورس',
      'كورسات',
      'تعليم',
      'طلاب',
      'طالب',
      'دروس',
      'درس',
      'تعلم',
      'اختبار',
      'امتحان',
      'شهادة',
      'course',
      'learning',
      'lms',
      'student',
      'lesson',
      'quiz',
      'exam',
      'certificate'
    ],
    modules: [
            {
        key: 'courses',
        name: 'Courses',
        nameAr: 'الكورسات',
        layer: 'domain',
        purpose: 'إنشاء الكورسات ونشرها وإدارتها',
        responsibilities: [
          'CRUD للكورسات',
          'نشر/أرشفة الكورس',
          'مراجعات الكورس'
        ]
      },
            {
        key: 'content',
        name: 'Content',
        nameAr: 'المحتوى',
        layer: 'domain',
        purpose: 'الدروس وترتيبها جوه الكورس',
        responsibilities: [
          'إضافة دروس وترتيبها',
          'رفع فيديو أو ملف',
          'تحديث المحتوى'
        ]
      },
            {
        key: 'enrollments',
        name: 'Enrollments',
        nameAr: 'الاشتراكات والتقدم',
        layer: 'domain',
        purpose: 'اشتراك الطالب وتتبع تقدمه',
        responsibilities: [
          'اشتراك الطالب في كورس',
          'تتبع إكمال الدروس',
          'حساب نسبة التقدم'
        ]
      },
            {
        key: 'assessments',
        name: 'Assessments',
        nameAr: 'الاختبارات',
        layer: 'domain',
        purpose: 'الاختبارات والأسئلة ومحاولات الطلاب',
        responsibilities: [
          'إنشاء اختبار وأسئلة',
          'تسليم محاولة وحساب الدرجة',
          'حد النجاح'
        ]
      }
    ],
    entities: [
            {
        name: 'Course',
        moduleKey: 'courses',
        description: 'الكورس اللي بيتعرض للطلاب',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'Title', type: 'string', note: 'عنوان الكورس', isKey: false, required: true },
          { name: 'Description', type: 'string', note: 'وصف الكورس', isKey: false, required: false },
          { name: 'InstructorId', type: 'Guid', note: 'المدرب صاحب الكورس', isKey: false, required: true },
          { name: 'Price', type: 'decimal', note: 'سعر الكورس', isKey: false, required: true },
          { name: 'Level', type: 'string', note: 'Beginner / Intermediate / Advanced', isKey: false, required: true },
          { name: 'Status', type: 'string', note: 'Draft / Published / Archived', isKey: false, required: true },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'وقت الإنشاء', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'Lesson', description: 'الكورس فيه دروس' },
          { kind: 'one-to-many', target: 'Enrollment', description: 'الكورس له اشتراكات' },
          { kind: 'one-to-many', target: 'Review', description: 'الكورس له مراجعات' }
        ]
      },
            {
        name: 'Lesson',
        moduleKey: 'content',
        description: 'درس جوه الكورس',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'CourseId', type: 'Guid', note: 'FK للكورس', isKey: false, required: true },
          { name: 'Title', type: 'string', note: 'عنوان الدرس', isKey: false, required: true },
          { name: 'ContentUrl', type: 'string', note: 'رابط الفيديو أو الملف', isKey: false, required: true },
          { name: 'OrderIndex', type: 'int', note: 'ترتيب الدرس', isKey: false, required: true },
          { name: 'DurationMinutes', type: 'int', note: 'مدة الدرس', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Course', description: 'كل درس جوه كورس' },
          { kind: 'one-to-many', target: 'Quiz', description: 'الدرس له اختبارات' }
        ]
      },
            {
        name: 'Enrollment',
        moduleKey: 'enrollments',
        description: 'اشتراك طالب في كورس',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'StudentId', type: 'Guid', note: 'FK للطالب', isKey: false, required: true },
          { name: 'CourseId', type: 'Guid', note: 'FK للكورس', isKey: false, required: true },
          { name: 'Status', type: 'string', note: 'Active / Completed / Cancelled', isKey: false, required: true },
          { name: 'EnrolledAt', type: 'DateTimeOffset', note: 'وقت الاشتراك', isKey: false, required: true },
          { name: 'ProgressPercent', type: 'int', note: 'نسبة التقدم من 0 لـ 100', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Course', description: 'الاشتراك في كورس' },
          { kind: 'one-to-many', target: 'LessonProgress', description: 'الاشتراك له تقدم لكل درس' }
        ]
      },
            {
        name: 'LessonProgress',
        moduleKey: 'enrollments',
        description: 'حالة إكمال درس لطالب',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'EnrollmentId', type: 'Guid', note: 'FK للاشتراك', isKey: false, required: true },
          { name: 'LessonId', type: 'Guid', note: 'FK للدرس', isKey: false, required: true },
          { name: 'IsCompleted', type: 'bool', note: 'هل الدرس اتخلص', isKey: false, required: true },
          { name: 'CompletedAt', type: 'DateTimeOffset?', note: 'وقت الإكمال', isKey: false, required: false }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Enrollment', description: 'التقدم تابع لاشتراك' },
          { kind: 'many-to-one', target: 'Lesson', description: 'التقدم لدرس معين' }
        ]
      },
            {
        name: 'Quiz',
        moduleKey: 'assessments',
        description: 'اختبار على درس',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'LessonId', type: 'Guid', note: 'FK للدرس', isKey: false, required: true },
          { name: 'Title', type: 'string', note: 'عنوان الاختبار', isKey: false, required: true },
          { name: 'PassScore', type: 'int', note: 'درجة النجاح', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Lesson', description: 'الاختبار على درس' },
          { kind: 'one-to-many', target: 'Question', description: 'الاختبار فيه أسئلة' },
          { kind: 'one-to-many', target: 'QuizAttempt', description: 'الاختبار له محاولات' }
        ]
      },
            {
        name: 'Question',
        moduleKey: 'assessments',
        description: 'سؤال جوه اختبار',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'QuizId', type: 'Guid', note: 'FK للاختبار', isKey: false, required: true },
          { name: 'Text', type: 'string', note: 'نص السؤال', isKey: false, required: true },
          { name: 'Type', type: 'string', note: 'MultipleChoice / TrueFalse', isKey: false, required: true },
          { name: 'OptionsJson', type: 'string', note: 'الاختيارات في JSON', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Quiz', description: 'كل سؤال جوه اختبار' }
        ]
      },
            {
        name: 'QuizAttempt',
        moduleKey: 'assessments',
        description: 'محاولة طالب في اختبار',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'QuizId', type: 'Guid', note: 'FK للاختبار', isKey: false, required: true },
          { name: 'StudentId', type: 'Guid', note: 'FK للطالب', isKey: false, required: true },
          { name: 'Score', type: 'decimal', note: 'الدرجة', isKey: false, required: true },
          { name: 'SubmittedAt', type: 'DateTimeOffset', note: 'وقت التسليم', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Quiz', description: 'كل محاولة على اختبار' }
        ]
      },
            {
        name: 'Review',
        moduleKey: 'courses',
        description: 'مراجعة الطالب للكورس',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'CourseId', type: 'Guid', note: 'FK للكورس', isKey: false, required: true },
          { name: 'StudentId', type: 'Guid', note: 'FK للطالب', isKey: false, required: true },
          { name: 'Rating', type: 'int', note: 'من 1 لـ 5', isKey: false, required: true },
          { name: 'Comment', type: 'string', note: 'نص المراجعة', isKey: false, required: false },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'وقت المراجعة', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Course', description: 'كل مراجعة على كورس' }
        ]
      }
    ],
    extraEndpoints: [
            { moduleKey: 'courses', method: 'POST', path: '/api/courses/{id}/publish', summary: 'نشر الكورس للطلاب', authRequired: true },
            { moduleKey: 'enrollments', method: 'POST', path: '/api/enrollments/{id}/lessons/{lessonId}/complete', summary: 'تعليم درس كـ مكتمل', authRequired: true },
            { moduleKey: 'enrollments', method: 'GET', path: '/api/courses/{id}/progress', summary: 'تقدم الطالب في كورس معين', authRequired: true },
            { moduleKey: 'assessments', method: 'POST', path: '/api/quizzes/{id}/attempts', summary: 'تسليم محاولة اختبار وحساب الدرجة', authRequired: true },
            { moduleKey: 'courses', method: 'POST', path: '/api/courses/{id}/reviews', summary: 'إضافة مراجعة للكورس', authRequired: true }
    ],
    dependencies: [
            { from: 'content', to: 'courses', kind: 'sync', reason: 'الدروس جزء من الكورس' },
            { from: 'enrollments', to: 'courses', kind: 'sync', reason: 'الاشتراك مربوط بكورس موجود' },
            { from: 'assessments', to: 'content', kind: 'sync', reason: 'الاختبارات مرتبطة بدروس' },
            { from: 'enrollments', to: 'assessments', kind: 'event', reason: 'لما الطالب يخلص اختبار التقدم بيتحدث' }
    ]
  },
  {
    key: 'task',
    label: 'نظام إدارة مهام ومشاريع',
    keywords: [
      'مهام',
      'مهمة',
      'مشروع',
      'مشاريع',
      'فريق',
      'تاسك',
      'كانبان',
      'لوحة',
      'تعاون',
      'task',
      'todo',
      'project',
      'kanban',
      'board',
      'team',
      'issue',
      'sprint'
    ],
    modules: [
            {
        key: 'projects',
        name: 'Projects',
        nameAr: 'المشاريع',
        layer: 'domain',
        purpose: 'إنشاء المشاريع وإدارة إعداداتها',
        responsibilities: [
          'CRUD للمشاريع',
          'أرشفة مشروع',
          'إعدادات المشروع'
        ]
      },
            {
        key: 'tasks',
        name: 'Work Items',
        nameAr: 'المهام',
        layer: 'domain',
        purpose: 'المهام وحالاتها وأولوياتها',
        responsibilities: [
          'CRUD للمهام',
          'تغيير الحالة',
          'الترتيب في الـ board'
        ]
      },
            {
        key: 'collaboration',
        name: 'Collaboration',
        nameAr: 'التعليقات والمرفقات',
        layer: 'domain',
        purpose: 'النقاش والمرفقات على المهام',
        responsibilities: [
          'تعليقات على المهام',
          'رفع مرفقات',
          'إشعار أصحاب المهمة'
        ]
      },
            {
        key: 'teams',
        name: 'Teams',
        nameAr: 'الفرق',
        layer: 'domain',
        purpose: 'أعضاء الفريق وأدوارهم',
        responsibilities: [
          'إضافة عضو للمشروع',
          'تحديد الدور',
          'إزالة عضو'
        ]
      }
    ],
    entities: [
            {
        name: 'Project',
        moduleKey: 'projects',
        description: 'المشروع اللي بيتجمع تحته مهام',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'Name', type: 'string', note: 'اسم المشروع', isKey: false, required: true },
          { name: 'Description', type: 'string', note: 'وصف المشروع', isKey: false, required: false },
          { name: 'OwnerId', type: 'Guid', note: 'صاحب المشروع', isKey: false, required: true },
          { name: 'Status', type: 'string', note: 'Active / Archived', isKey: false, required: true },
          { name: 'StartDate', type: 'DateOnly?', note: 'تاريخ البداية', isKey: false, required: false },
          { name: 'DueDate', type: 'DateOnly?', note: 'تاريخ التسليم', isKey: false, required: false },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'وقت الإنشاء', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'TaskItem', description: 'المشروع فيه مهام' },
          { kind: 'one-to-many', target: 'ProjectMember', description: 'المشروع له أعضاء' },
          { kind: 'one-to-many', target: 'Label', description: 'المشروع له وسوم' }
        ]
      },
            {
        name: 'ProjectMember',
        moduleKey: 'teams',
        description: 'عضوية مستخدم في مشروع',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'ProjectId', type: 'Guid', note: 'FK للمشروع', isKey: false, required: true },
          { name: 'UserId', type: 'Guid', note: 'FK للمستخدم', isKey: false, required: true },
          { name: 'Role', type: 'string', note: 'Owner / Admin / Member', isKey: false, required: true },
          { name: 'JoinedAt', type: 'DateTimeOffset', note: 'وقت الانضمام', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Project', description: 'العضوية جوه مشروع' }
        ]
      },
            {
        name: 'TaskItem',
        moduleKey: 'tasks',
        description: 'المهمة نفسها',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'ProjectId', type: 'Guid', note: 'FK للمشروع', isKey: false, required: true },
          { name: 'Title', type: 'string', note: 'عنوان المهمة', isKey: false, required: true },
          { name: 'Description', type: 'string', note: 'تفاصيل المهمة', isKey: false, required: false },
          { name: 'Status', type: 'string', note: 'Todo / InProgress / Review / Done', isKey: false, required: true },
          { name: 'Priority', type: 'string', note: 'Low / Medium / High / Urgent', isKey: false, required: true },
          { name: 'AssigneeId', type: 'Guid?', note: 'المسؤول عن المهمة', isKey: false, required: false },
          { name: 'DueDate', type: 'DateOnly?', note: 'تاريخ التسليم', isKey: false, required: false },
          { name: 'EstimateHours', type: 'decimal?', note: 'التقدير بالساعات', isKey: false, required: false },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'وقت الإنشاء', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Project', description: 'كل مهمة جوه مشروع' },
          { kind: 'one-to-many', target: 'Comment', description: 'المهمة عليها تعليقات' },
          { kind: 'one-to-many', target: 'Attachment', description: 'المهمة عليها مرفقات' },
          { kind: 'one-to-many', target: 'TaskLabel', description: 'المهمة عليها وسوم' }
        ]
      },
            {
        name: 'Label',
        moduleKey: 'projects',
        description: 'وسم جوه مشروع',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'ProjectId', type: 'Guid', note: 'FK للمشروع', isKey: false, required: true },
          { name: 'Name', type: 'string', note: 'اسم الوسم', isKey: false, required: true },
          { name: 'Color', type: 'string', note: 'لون الوسم (hex)', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Project', description: 'الوسم جوه مشروع' },
          { kind: 'one-to-many', target: 'TaskLabel', description: 'الوسم على مهام كتير' }
        ]
      },
            {
        name: 'TaskLabel',
        moduleKey: 'tasks',
        description: 'جدول ربط بين المهمة والوسم',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'TaskItemId', type: 'Guid', note: 'FK للمهمة', isKey: false, required: true },
          { name: 'LabelId', type: 'Guid', note: 'FK للوسم', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'TaskItem', description: 'الربط تابع لمهمة' },
          { kind: 'many-to-one', target: 'Label', description: 'الربط تابع لوسم' }
        ]
      },
            {
        name: 'Comment',
        moduleKey: 'collaboration',
        description: 'تعليق على مهمة',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'TaskItemId', type: 'Guid', note: 'FK للمهمة', isKey: false, required: true },
          { name: 'AuthorId', type: 'Guid', note: 'صاحب التعليق', isKey: false, required: true },
          { name: 'Body', type: 'string', note: 'نص التعليق', isKey: false, required: true },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'وقت التعليق', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'TaskItem', description: 'كل تعليق على مهمة' }
        ]
      },
            {
        name: 'Attachment',
        moduleKey: 'collaboration',
        description: 'ملف مرفق على مهمة',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'TaskItemId', type: 'Guid', note: 'FK للمهمة', isKey: false, required: true },
          { name: 'FileName', type: 'string', note: 'اسم الملف', isKey: false, required: true },
          { name: 'Url', type: 'string', note: 'رابط الملف', isKey: false, required: true },
          { name: 'SizeBytes', type: 'long', note: 'حجم الملف بالبايت', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'TaskItem', description: 'كل مرفق على مهمة' }
        ]
      }
    ],
    extraEndpoints: [
            { moduleKey: 'tasks', method: 'PATCH', path: '/api/task-items/{id}/status', summary: 'تغيير حالة المهمة (drag & drop في الـ board)', authRequired: true },
            { moduleKey: 'projects', method: 'GET', path: '/api/projects/{id}/board', summary: 'كل مهام المشروع مجمعة بالحالة', authRequired: true },
            { moduleKey: 'teams', method: 'POST', path: '/api/projects/{id}/members', summary: 'إضافة عضو للفريق', authRequired: true },
            { moduleKey: 'collaboration', method: 'POST', path: '/api/task-items/{id}/comments', summary: 'إضافة تعليق على مهمة', authRequired: true }
    ],
    dependencies: [
            { from: 'tasks', to: 'projects', kind: 'sync', reason: 'المهمة بتعيش جوه مشروع' },
            { from: 'collaboration', to: 'tasks', kind: 'sync', reason: 'التعليقات والمرفقات مربوطة بمهمة' },
            { from: 'teams', to: 'projects', kind: 'sync', reason: 'عضوية الفريق مربوطة بالمشروع' }
    ]
  },
  {
    key: 'cms',
    label: 'مدونة أو نظام إدارة محتوى',
    keywords: [
      'مدونة',
      'مقال',
      'مقالات',
      'محتوى',
      'نشر',
      'كاتب',
      'تصنيفات',
      'وسوم',
      'مجلة',
      'blog',
      'cms',
      'article',
      'post',
      'magazine',
      'publish',
      'editor'
    ],
    modules: [
            {
        key: 'content',
        name: 'Content',
        nameAr: 'المحتوى',
        layer: 'domain',
        purpose: 'المقالات والصفحات ونشرها',
        responsibilities: [
          'CRUD للمقالات',
          'نشر/إلغاء نشر',
          'جدولة النشر'
        ]
      },
            {
        key: 'taxonomy',
        name: 'Taxonomy',
        nameAr: 'التصنيفات والوسوم',
        layer: 'domain',
        purpose: 'تنظيم المحتوى بتصنيفات ووسوم',
        responsibilities: [
          'إدارة التصنيفات',
          'إدارة الوسوم',
          'ربط المقال بها'
        ]
      },
            {
        key: 'comments',
        name: 'Comments',
        nameAr: 'التعليقات',
        layer: 'domain',
        purpose: 'تعليقات القراء والموافقة عليها',
        responsibilities: [
          'استقبال تعليق',
          'موافقة/رفض',
          'حماية من الـ spam'
        ]
      },
            {
        key: 'media',
        name: 'Media',
        nameAr: 'الوسائط',
        layer: 'domain',
        purpose: 'رفع الصور والملفات وربطها بالمحتوى',
        responsibilities: [
          'رفع ملف',
          'توليد thumbnails',
          'حذف ملف مش مستخدم'
        ]
      }
    ],
    entities: [
            {
        name: 'Post',
        moduleKey: 'content',
        description: 'المقال',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'Title', type: 'string', note: 'عنوان المقال', isKey: false, required: true },
          { name: 'Slug', type: 'string', note: 'نسخة من العنوان للـ URL', isKey: false, required: true },
          { name: 'Body', type: 'string', note: 'محتوى المقال', isKey: false, required: true },
          { name: 'AuthorId', type: 'Guid', note: 'كاتب المقال', isKey: false, required: true },
          { name: 'CategoryId', type: 'Guid', note: 'FK للتصنيف', isKey: false, required: true },
          { name: 'Status', type: 'string', note: 'Draft / Published / Archived', isKey: false, required: true },
          { name: 'PublishedAt', type: 'DateTimeOffset?', note: 'وقت النشر', isKey: false, required: false },
          { name: 'CoverImageId', type: 'Guid?', note: 'صورة الغلاف', isKey: false, required: false }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Category', description: 'كل مقال تحت تصنيف' },
          { kind: 'one-to-many', target: 'PostTag', description: 'المقال عليه وسوم' },
          { kind: 'one-to-many', target: 'Comment', description: 'المقال عليه تعليقات' }
        ]
      },
            {
        name: 'Category',
        moduleKey: 'taxonomy',
        description: 'تصنيف المقالات',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'Name', type: 'string', note: 'اسم التصنيف', isKey: false, required: true },
          { name: 'Slug', type: 'string', note: 'نسخة من الاسم للـ URL', isKey: false, required: true },
          { name: 'ParentId', type: 'Guid?', note: 'التصنيف الأب', isKey: false, required: false }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'Post', description: 'التصنيف فيه مقالات' },
          { kind: 'one-to-many', target: 'Category', description: 'التصنيف الأب له أبناء' }
        ]
      },
            {
        name: 'Tag',
        moduleKey: 'taxonomy',
        description: 'وسم حر على المقالات',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'Name', type: 'string', note: 'اسم الوسم', isKey: false, required: true },
          { name: 'Slug', type: 'string', note: 'نسخة من الاسم للـ URL', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'PostTag', description: 'الوسم على مقالات كتير' }
        ]
      },
            {
        name: 'PostTag',
        moduleKey: 'taxonomy',
        description: 'جدول ربط بين المقال والوسم',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'PostId', type: 'Guid', note: 'FK للمقال', isKey: false, required: true },
          { name: 'TagId', type: 'Guid', note: 'FK للوسم', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Post', description: 'الربط تابع لمقال' },
          { kind: 'many-to-one', target: 'Tag', description: 'الربط تابع لوسم' }
        ]
      },
            {
        name: 'Comment',
        moduleKey: 'comments',
        description: 'تعليق قارئ على مقال',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'PostId', type: 'Guid', note: 'FK للمقال', isKey: false, required: true },
          { name: 'AuthorName', type: 'string', note: 'اسم صاحب التعليق', isKey: false, required: true },
          { name: 'AuthorEmail', type: 'string', note: 'بريد صاحب التعليق', isKey: false, required: true },
          { name: 'Body', type: 'string', note: 'نص التعليق', isKey: false, required: true },
          { name: 'IsApproved', type: 'bool', note: 'هل التعليق معتمد', isKey: false, required: true },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'وقت التعليق', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Post', description: 'كل تعليق على مقال' }
        ]
      },
            {
        name: 'MediaAsset',
        moduleKey: 'media',
        description: 'ملف مرفوع (صورة أو مستند)',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'FileName', type: 'string', note: 'اسم الملف', isKey: false, required: true },
          { name: 'Url', type: 'string', note: 'رابط الملف', isKey: false, required: true },
          { name: 'MimeType', type: 'string', note: 'نوع الملف', isKey: false, required: true },
          { name: 'SizeBytes', type: 'long', note: 'حجم الملف بالبايت', isKey: false, required: true }
        ],
        relationships: []
      }
    ],
    extraEndpoints: [
            { moduleKey: 'content', method: 'POST', path: '/api/posts/{id}/publish', summary: 'نشر مقال', authRequired: true },
            { moduleKey: 'content', method: 'POST', path: '/api/posts/{id}/comments', summary: 'إضافة تعليق على مقال', authRequired: false },
            { moduleKey: 'comments', method: 'POST', path: '/api/comments/{id}/approve', summary: 'الموافقة على تعليق', authRequired: true },
            { moduleKey: 'taxonomy', method: 'GET', path: '/api/posts/search', summary: 'بحث في المقالات بالكلمة والتصنيف والوسم', authRequired: false }
    ],
    dependencies: [
            { from: 'content', to: 'taxonomy', kind: 'sync', reason: 'المقال بيتصنف تحت تصنيف ووسوم' },
            { from: 'comments', to: 'content', kind: 'sync', reason: 'التعليق مربوط بمقال' },
            { from: 'media', to: 'content', kind: 'event', reason: 'الصور بتتربط بالمقال كـ cover أو محتوى' }
    ]
  },
  {
    key: 'generic',
    label: 'نظام إدارة عام',
    keywords: [],
    modules: [
            {
        key: 'core',
        name: 'Core Records',
        nameAr: 'السجلات الأساسية',
        layer: 'domain',
        purpose: 'الكيان الأساسي اللي النظام بيديره',
        responsibilities: [
          'CRUD للسجلات',
          'ربط السجل بالوسوم والملاحظات',
          'حالات السجل'
        ]
      },
            {
        key: 'workflow',
        name: 'Workflow',
        nameAr: 'سير العمل',
        layer: 'domain',
        purpose: 'انتقال السجل من حالة لحالة وتسجيل كل تغيير',
        responsibilities: [
          'تعريف الحالات المسموحة',
          'التحقق من الانتقالات',
          'تاريخ التغييرات'
        ]
      },
            {
        key: 'search',
        name: 'Search',
        nameAr: 'البحث',
        layer: 'domain',
        purpose: 'بحث وفلترة عبر السجلات',
        responsibilities: [
          'بحث بالكلمة',
          'فلترة بالحالة والتاريخ',
          'ترتيب النتائج'
        ]
      }
    ],
    entities: [
            {
        name: 'Record',
        moduleKey: 'core',
        description: 'السجل الأساسي اللي المستخدم بيديره في النظام',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'Title', type: 'string', note: 'عنوان السجل', isKey: false, required: true },
          { name: 'Description', type: 'string', note: 'تفاصيل السجل', isKey: false, required: false },
          { name: 'OwnerId', type: 'Guid', note: 'المستخدم اللي أنشأ السجل', isKey: false, required: true },
          { name: 'Status', type: 'string', note: 'حالة السجل الحالية', isKey: false, required: true },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'وقت الإنشاء', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'RecordItem', description: 'السجل له بنود تفصيلية' },
          { kind: 'one-to-many', target: 'StatusHistory', description: 'السجل له تاريخ حالات' },
          { kind: 'one-to-many', target: 'RecordTag', description: 'السجل عليه وسوم' },
          { kind: 'one-to-many', target: 'Comment', description: 'السجل عليه تعليقات' }
        ]
      },
            {
        name: 'RecordItem',
        moduleKey: 'core',
        description: 'بند تفصيلي جوه السجل (حقل وقيمة)',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'RecordId', type: 'Guid', note: 'FK للسجل', isKey: false, required: true },
          { name: 'Name', type: 'string', note: 'اسم البند', isKey: false, required: true },
          { name: 'Value', type: 'string', note: 'قيمة البند', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Record', description: 'كل بند تابع لسجل واحد' }
        ]
      },
            {
        name: 'StatusHistory',
        moduleKey: 'workflow',
        description: 'سجل انتقال الحالة، بيستخدم في الـ audit',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'RecordId', type: 'Guid', note: 'FK للسجل', isKey: false, required: true },
          { name: 'FromStatus', type: 'string', note: 'الحالة القديمة', isKey: false, required: true },
          { name: 'ToStatus', type: 'string', note: 'الحالة الجديدة', isKey: false, required: true },
          { name: 'ChangedBy', type: 'Guid', note: 'مين عمل التغيير', isKey: false, required: true },
          { name: 'ChangedAt', type: 'DateTimeOffset', note: 'وقت التغيير', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Record', description: 'كل تغيير تابع لسجل واحد' }
        ]
      },
            {
        name: 'Tag',
        moduleKey: 'core',
        description: 'وسم لتنظيم السجلات',
        isAggregate: true,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'Name', type: 'string', note: 'اسم الوسم', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'one-to-many', target: 'RecordTag', description: 'الوسم مستخدم في أكتر من سجل' }
        ]
      },
            {
        name: 'RecordTag',
        moduleKey: 'core',
        description: 'جدول ربط بين السجل والوسم (many-to-many)',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'RecordId', type: 'Guid', note: 'FK للسجل', isKey: false, required: true },
          { name: 'TagId', type: 'Guid', note: 'FK للوسم', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Record', description: 'الربط تابع لسجل' },
          { kind: 'many-to-one', target: 'Tag', description: 'الربط تابع لوسم' }
        ]
      },
            {
        name: 'Comment',
        moduleKey: 'core',
        description: 'تعليق على السجل',
        isAggregate: false,
        properties: [
          { name: 'Id', type: 'Guid', note: 'المعرّف الأساسي (PK)', isKey: true, required: true },
          { name: 'RecordId', type: 'Guid', note: 'FK للسجل', isKey: false, required: true },
          { name: 'AuthorId', type: 'Guid', note: 'صاحب التعليق', isKey: false, required: true },
          { name: 'Body', type: 'string', note: 'نص التعليق', isKey: false, required: true },
          { name: 'CreatedAt', type: 'DateTimeOffset', note: 'وقت التعليق', isKey: false, required: true }
        ],
        relationships: [
          { kind: 'many-to-one', target: 'Record', description: 'كل تعليق تابع لسجل واحد' }
        ]
      }
    ],
    extraEndpoints: [
            { moduleKey: 'workflow', method: 'PATCH', path: '/api/records/{id}/status', summary: 'تغيير حالة السجل وتسجيل التغيير', authRequired: true },
            { moduleKey: 'workflow', method: 'GET', path: '/api/records/{id}/history', summary: 'تاريخ تغيّر الحالة', authRequired: true },
            { moduleKey: 'search', method: 'GET', path: '/api/records/search', summary: 'بحث في السجلات', authRequired: false }
    ],
    dependencies: [
            { from: 'workflow', to: 'core', kind: 'sync', reason: 'سير العمل بيتحكم في حالات السجل نفسه' },
            { from: 'search', to: 'core', kind: 'read-model', reason: 'البحث بيقرأ من بيانات السجلات' }
    ]
  }
];
