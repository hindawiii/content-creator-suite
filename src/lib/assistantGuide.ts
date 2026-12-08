export interface TourStep {
  selector: string;
  title: string;
  description: string;
}

export interface SectionGuide {
  name: string;
  summary: string;
  capabilities: readonly string[];
  saveHint: string;
  suggestions: readonly string[];
  steps: readonly TourStep[];
}

export interface AssistantAction {
  label: string;
  selector: string;
}

const intro = (name: string, summary: string): TourStep => ({
  selector: "main h1",
  title: name,
  description: summary,
});

const commonSuggestions = ["اشرح لي هذا القسم", "ما أول خطوة هنا؟", "كيف أحفظ عملي؟"] as const;

const guides: Record<string, SectionGuide> = {
  "/": {
    name: "الرئيسية",
    summary: "نظرة مجمعة على منشوراتك وصورك ومواعيدك، مع اختصارات لبدء العمل بسرعة.",
    capabilities: [
      "متابعة أرقام نشاطك داخل التطبيق",
      "فتح الكتابة والتصميم والنشر",
      "مراجعة المواعيد القادمة وآخر النشاط",
    ],
    saveHint:
      "تُحفظ بياناتك محليًا تلقائيًا، ويمكنك تصدير نسخة احتياطية من الإعدادات. الحساب الاختياري يتيح المزامنة.",
    suggestions: commonSuggestions,
    steps: [
      intro("الرئيسية", "هنا تتابع عملك كله وتنتقل إلى أي أداة."),
      {
        selector: '[data-tour="home-stats"]',
        title: "ملخص نشاطك",
        description: "الأرقام محسوبة من بياناتك داخل Post On، وليست إحصاءات مستوردة من المنصات.",
      },
      {
        selector: '[data-tour="home-actions"]',
        title: "ابدأ من هنا",
        description: "اكتب منشورًا جديدًا أو انتقل مباشرة إلى التصميم والمكتبة والنشر.",
      },
      {
        selector: '[data-tour="home-activity"]',
        title: "آخر النشاط",
        description: "راجع أحدث المنشورات المحفوظة وافتح المكتبة لعرضها جميعًا.",
      },
    ],
  },
  "/write": {
    name: "الكتابة",
    summary: "أنشئ منشورًا عربيًا حسب المنصة والنبرة واللهجة، ثم حسّنه وحوّله إلى كاروسيل.",
    capabilities: [
      "توليد المنشورات والهاشتاقات",
      "تعديل النص وتقصيره أو تطويله",
      "فحص بداية المنشور إرشاديًا",
      "إنشاء شرائح كاروسيل قابلة للتعديل",
    ],
    saveHint:
      "استخدم زر الحفظ داخل نتيجة المنشور لإضافته إلى المكتبة. مسودة الكاروسيل تُحفظ على الجهاز تلقائيًا.",
    suggestions: ["كيف أكتب منشورًا؟", "ما فائدة مدقق البداية؟", "كيف أصنع كاروسيل؟"],
    steps: [
      intro("الكتابة", "ابدأ بموضوع واضح، ثم اضبط الأسلوب المناسب لجمهورك."),
      {
        selector: '[data-tour="write-generator"]',
        title: "إعداد المنشور",
        description: "اختر المنصة والنبرة واللهجة، واكتب الموضوع والجمهور ثم اضغط «توليد المنشور».",
      },
      {
        selector: '[data-tour="write-result"]',
        title: "النتيجة والتعديل",
        description: "عدّل النص يدويًا، احفظه في المكتبة، أنشئ صورة له أو انتقل به إلى النشر.",
      },
      {
        selector: '[data-tour="writing-studio"]',
        title: "تطوير المنشور",
        description:
          "افحص البداية بمؤشر صياغة إرشادي، أو قسّم النص إلى شرائح كاروسيل دون اختلاق معلومات.",
      },
    ],
  },
  "/image": {
    name: "توليد الصور",
    summary: "حوّل وصفك إلى صور، واختر المزود والمقاس والأسلوب أو أضف مرجعًا بصريًا.",
    capabilities: [
      "توليد صور من وصف نصي",
      "اختيار الأسلوب والمقاس",
      "استخدام صورة مرجعية",
      "تنزيل الصور أو إرسالها للنشر",
    ],
    saveHint:
      "الصور المولّدة تظهر في مكتبة الصور على هذا الجهاز، ويمكنك تنزيل أي نتيجة أو استخدامها في منشور.",
    suggestions: [
      "كيف أكتب وصف صورة جيدًا؟",
      "ما فائدة الصورة المرجعية؟",
      "كيف أستخدم الصورة في منشور؟",
    ],
    steps: [
      intro("توليد الصور", "صِف الموضوع والمشهد والإضاءة والأسلوب للحصول على نتيجة أقرب لما تريد."),
      {
        selector: '[data-tour="image-settings"]',
        title: "وصف وإعدادات الصورة",
        description: "اكتب الوصف، اختر المزود والمقاس، وأضف أسلوبًا أو صورة مرجعية عند الحاجة.",
      },
      {
        selector: '[data-tour="image-results"]',
        title: "النتائج",
        description: "راجع الصور ثم نزّلها أو انسخ رابطها أو أرسلها إلى شاشة النشر.",
      },
    ],
  },
  "/tools": {
    name: "أدوات الصور",
    summary: "معالجة صورك محليًا: تفريغ الخلفية، تحويلها إلى SVG، أو تغيير الصيغة والحجم والجودة.",
    capabilities: [
      "إنتاج PNG شفاف",
      "تحويل الرسوم والشعارات إلى SVG",
      "التحويل بين PNG وJPG وWebP",
      "ضغط الصور وتغيير أبعادها",
    ],
    saveHint: "لا تُرفع الصور إلى خادم؛ اضغط زر التنزيل في النتيجة لحفظ الملف النهائي على جهازك.",
    suggestions: ["كيف أفرّغ خلفية صورة؟", "هل SVG مناسب لكل الصور؟", "كيف أقلل حجم الصورة؟"],
    steps: [
      intro("أدوات الصور", "كل المعالجة هنا تتم داخل جهازك ولا ترفع صورتك إلى خادم."),
      {
        selector: '[data-tour="tools-switcher"]',
        title: "اختر الأداة",
        description: "اختر تفريغ الخلفية أو SVG أو تحويل الصيغة بحسب النتيجة التي تحتاجها.",
      },
      {
        selector: '[data-tour="tools-settings"]',
        title: "الصورة والخيارات",
        description:
          "ارفع صورة، اضبط الخيارات الظاهرة ثم شغّل المعالجة. أول تفريغ قد ينزّل نموذجًا محليًا.",
      },
      {
        selector: '[data-tour="tools-result"]',
        title: "تنزيل النتيجة",
        description: "عاين الملف النهائي وقارن حجمه، ثم نزّله بصيغته الجديدة.",
      },
    ],
  },
  "/editor": {
    name: "محرر التصميم",
    summary: "أضف نصوصًا عربية وشارات قابلة للتحرير فوق صورتك، ثم صدّر التصميم بصيغة PNG.",
    capabilities: [
      "إضافة النصوص والشارات وتحريكها",
      "تغيير الخط والحجم واللون والدوران",
      "استخدام قوالب شارات جاهزة",
      "تصدير PNG بدقة التصميم",
    ],
    saveHint:
      "زر «تنزيل PNG» يحفظ النتيجة النهائية. افتح التصميم من معرض الإعلانات أو الملابس لنقل الصورة والنصوص إلى المحرر.",
    suggestions: ["كيف أعدّل نصًا؟", "كيف أضيف شارة عرض؟", "كيف أصدّر التصميم؟"],
    steps: [
      intro(
        "محرر التصميم",
        "صمّم النص كطبقة مستقلة بدل الاعتماد على نص مشوه داخل الصورة المولّدة.",
      ),
      {
        selector: '[data-tour="editor-stage"]',
        title: "مساحة التصميم",
        description: "اضغط أي نص لتحديده، واسحبه إلى الموضع المناسب فوق الخلفية.",
      },
      {
        selector: '[data-tour="editor-controls"]',
        title: "العناصر والتنسيق",
        description:
          "ارفع صورة، أضف نصًا أو شارة، ثم عدّل المحتوى والخط والألوان والحجم للعنصر المحدد.",
      },
      {
        selector: '[data-tour="editor-export"]',
        title: "الملف النهائي",
        description: "بعد مراجعة التصميم اضغط «تنزيل PNG» لحفظه بالنصوص والشارات.",
      },
    ],
  },
  "/ads": {
    name: "إعلانات المنتجات",
    summary:
      "ارفع صورة منتج، افصلها عن خلفيتها عند الحاجة، وأنشئ تصميمًا أو اثنين أو أربعة تصاميم.",
    capabilities: [
      "قوالب خلفية محلية بلا تكلفة",
      "خلفيات Gemini اختيارية بمفتاحك",
      "مقاسات للمنشور والستوري",
      "نقل العنوان والشارة إلى المحرر",
    ],
    saveHint:
      "التصاميم تُحفظ على الجهاز تلقائيًا. افتحها في المحرر لإضافة النصوص وتصدير النسخة النهائية.",
    suggestions: ["كيف أنشئ إعلان منتج؟", "هل تُرفع صورة المنتج؟", "كيف أضيف نصًا للإعلان؟"],
    steps: [
      intro(
        "إعلانات المنتجات",
        "ابدأ بصورة واضحة للمنتج؛ يبقى المنتج نفسه دون تغيير عند التركيب المحلي.",
      ),
      {
        selector: '[data-tour="ads-product"]',
        title: "صورة المنتج",
        description: "ارفع المنتج ثم استخدم «تفريغ الخلفية» إذا لم تكن الصورة PNG شفافة.",
      },
      {
        selector: '[data-tour="ads-settings"]',
        title: "إعداد الإعلان",
        description: "اختر نوع الخلفية والمقاس وعدد النتائج، وأضف عنوانًا وشارة عرض اختياريين.",
      },
      {
        selector: '[data-tour="ads-results"]',
        title: "التصاميم المحفوظة",
        description: "نزّل الصورة أو افتحها في المحرر لتظهر النصوص كعناصر قابلة للتعديل.",
      },
    ],
  },
  "/clothing": {
    name: "استوديو الملابس",
    summary: "حوّل صورة قطعة ملابس إلى تصوير متجر بأسلوب المانيكان الخفي عبر Gemini بمفتاحك.",
    capabilities: [
      "اختيار خلفية وإضاءة الاستوديو",
      "مقاسات وعدد نتائج متعدد",
      "توجيهات للحفاظ على تفاصيل القطعة",
      "حفظ النتائج وإرسالها للمحرر",
    ],
    saveHint:
      "تُحفظ النتائج على الجهاز. راجع تفاصيل القماش والشعار قبل الاستخدام لأن الذكاء الاصطناعي قد يغيّرها.",
    suggestions: ["ما المانيكان الخفي؟", "ما أفضل صورة للقطعة؟", "هل تبقى تفاصيل الملابس مضمونة؟"],
    steps: [
      intro("استوديو الملابس", "صوّر قطعة واحدة واضحة بتفاصيل ظاهرة وإضاءة جيدة."),
      {
        selector: '[data-tour="clothing-product"]',
        title: "صورة القطعة",
        description: "ارفع صورة الملابس. عند التوليد تُرسل الصورة والوصف مباشرة إلى Gemini.",
      },
      {
        selector: '[data-tour="clothing-settings"]',
        title: "إعداد التصوير",
        description: "اختر الخلفية والإضاءة والمقاس والعدد، وأضف توجيهًا مثل إبراز نسيج القماش.",
      },
      {
        selector: '[data-tour="clothing-results"]',
        title: "مراجعة النتائج",
        description: "قارن القطعة بالأصل، ثم نزّل النتيجة أو أضف عليها نصوصًا في المحرر.",
      },
    ],
  },
  "/video": {
    name: "الفيديو",
    summary: "أنشئ وصف إعلان منظم، ثم ولّد فيديو من نص أو صورة بداية بالمحرك المتاح لديك.",
    capabilities: [
      "أربعة قوالب لوصف إعلانات الفيديو",
      "توليد من نص أو صورة بداية",
      "حفظ الفيديوهات محليًا أو في الحساب",
      "تنزيل النتائج وتشغيلها",
    ],
    saveHint:
      "كل فيديو ناجح يُحفظ تلقائيًا في معرض الفيديوهات. التوليد يحتاج مفتاحًا ورصيدًا لدى المزود المختار.",
    suggestions: ["كيف أنشئ إعلان فيديو؟", "ما مدة الفيديو الحالية؟", "أين يُحفظ الفيديو؟"],
    steps: [
      intro(
        "الفيديو",
        "جهّز فكرة المشهد أولًا؛ مدة Pollinations الحالية أربع ثوانٍ وPuter يحدد مدته مزوده.",
      ),
      {
        selector: '[data-tour="video-presets"]',
        title: "قوالب الإعلان",
        description:
          "اختر عرض المنتج أو مشكلة وحل أو ترند أو دليلًا اجتماعيًا، ثم راجع الوصف قبل استخدامه.",
      },
      {
        selector: '[data-tour="video-settings"]',
        title: "إعداد التوليد",
        description:
          "أدخل الوصف وصورة البداية الاختيارية، واختر المحرك والأبعاد ثم اضغط «توليد الفيديو».",
      },
      {
        selector: '[data-tour="video-result"]',
        title: "المعاينة والتنزيل",
        description: "شغّل الفيديو الناتج ونزّله. تظهر النتائج الناجحة أيضًا في المعرض المحفوظ.",
      },
    ],
  },
  "/library": {
    name: "المكتبة",
    summary: "ابحث في منشوراتك المحفوظة، رشّحها حسب المنصة، وانسخها أو انشرها أو احذفها.",
    capabilities: [
      "البحث في النص والهاشتاقات",
      "التصفية حسب المنصة",
      "نسخ المنشور وفتحه للنشر",
      "حذف العناصر غير المطلوبة",
    ],
    saveHint:
      "العناصر هنا محفوظة محليًا. استخدم النسخ الاحتياطي من الإعدادات أو سجّل الدخول للمزامنة الاختيارية.",
    suggestions: commonSuggestions,
    steps: [
      intro("المكتبة", "كل منشور تحفظه من صفحة الكتابة يصبح متاحًا هنا."),
      {
        selector: '[data-tour="library-filters"]',
        title: "البحث والتصفية",
        description: "اكتب كلمة أو هاشتاقًا، أو اختر منصة لعرض منشوراتها فقط.",
      },
      {
        selector: '[data-tour="library-items"]',
        title: "إدارة المنشورات",
        description: "راجع المحتوى ثم انسخه أو أرسله لشاشة النشر أو احذفه.",
      },
    ],
  },
  "/publish": {
    name: "النشر",
    summary: "راجع النص والصورة، انسخ المحتوى وافتح المنصة لتنشر بنفسك، أو احفظ موعدًا للتذكير.",
    capabilities: [
      "معاينة وتعديل المنشور",
      "نسخ النص والصورة ومشاركتها",
      "فتح ثماني منصات",
      "تسجيل النشر يدويًا والجدولة",
    ],
    saveHint:
      "علّم «تم النشر» بعد إتمامه في المنصة لتسجيل العملية في التحليلات. الجدولة تذكّرك ولا تنشر تلقائيًا.",
    suggestions: ["كيف أنشر على منصة؟", "هل النشر تلقائي؟", "كيف أجدول المنشور؟"],
    steps: [
      intro("النشر", "Post On يسهّل النسخ وفتح المنصة؛ أنت من يراجع ويضغط النشر داخل حسابك."),
      {
        selector: '[data-tour="publish-preview"]',
        title: "مراجعة المحتوى",
        description: "عدّل النص والصورة، راجع حدود المنصات، ثم انسخ ما تحتاجه أو اختر الجدولة.",
      },
      {
        selector: '[data-tour="publish-platforms"]',
        title: "فتح المنصات",
        description:
          "اضغط المنصة لنسخ المنشور وفتحها، ثم الصق وراجع وانشر. سجّل الإتمام يدويًا بعد ذلك.",
      },
      {
        selector: '[data-tour="publish-empty"]',
        title: "جهّز محتواك أولًا",
        description:
          "أنشئ منشورًا أو صورة أولًا، ثم استخدم زر النشر لينتقل المحتوى إلى هذه الشاشة.",
      },
    ],
  },
  "/schedule": {
    name: "الجدولة",
    summary: "أضف مواعيد منشوراتك، راجعها في التقويم، وفعّل تذكيرات الجهاز عند الحاجة.",
    capabilities: [
      "إضافة منشور وموعد ومنصة",
      "عرض شهري وقائمة بالمواعيد",
      "تنبيه للمواعيد الفائتة",
      "تذكيرات خلفية للمستخدمين المسجلين",
    ],
    saveHint:
      "المواعيد محفوظة محليًا وتتزامن مع شاشة النشر. فعّل التذكيرات وسجّل الدخول لاستلامها والتطبيق مغلق.",
    suggestions: ["كيف أضيف موعدًا؟", "هل ينشر التطبيق تلقائيًا؟", "كيف تصلني التذكيرات؟"],
    steps: [
      intro("الجدولة", "الجدولة هنا للتنظيم والتذكير، وليست نشرًا آليًا إلى المنصات."),
      {
        selector: '[data-tour="schedule-add"]',
        title: "موعد جديد",
        description: "اضغط «منشور مجدول» وأدخل المنصة والمحتوى والتاريخ والوقت.",
      },
      {
        selector: '[data-tour="schedule-reminders"]',
        title: "التذكيرات",
        description: "فعّل إشعارات الجهاز. التذكير في الخلفية يحتاج تسجيل الدخول ودعم المتصفح.",
      },
      {
        selector: '[data-tour="schedule-calendar"]',
        title: "التقويم",
        description: "تنقّل بين الأشهر لترى توزيع المنشورات ومواعيدها.",
      },
      {
        selector: '[data-tour="schedule-list"]',
        title: "قائمة المواعيد",
        description: "راجع المواعيد الفائتة والقادمة، وعلّم ما نشرته أو احذف الموعد.",
      },
    ],
  },
  "/analytics": {
    name: "التحليلات",
    summary: "إحصاءات محسوبة من نشاطك داخل Post On: المحتوى والصور والنشر المسجل والمواعيد.",
    capabilities: [
      "ملخص المحتوى والنشر",
      "نشاط آخر سبعة أيام",
      "التوزيع حسب المنصة",
      "الهاشتاقات الأكثر استخدامًا",
    ],
    saveHint:
      "تتحدث الأرقام كلما حفظت محتوى أو سجلت نشرًا. لا تعرض الصفحة مشاهدات أو إعجابات المنصات الحقيقية.",
    suggestions: ["من أين تأتي هذه الأرقام؟", "هل تعرض مشاهدات المنصات؟", "كيف أسجل عملية نشر؟"],
    steps: [
      intro("التحليلات", "هذه لوحة نشاط داخلية، وليست اتصالًا بإحصاءات حساباتك الاجتماعية."),
      {
        selector: '[data-tour="analytics-summary"]',
        title: "ملخص النشاط",
        description: "تظهر الأرقام بعد حفظ المحتوى وتسجيل النشر من شاشة النشر.",
      },
      {
        selector: '[data-tour="analytics-charts"]',
        title: "الرسوم والاتجاهات",
        description: "قارن النشر حسب المنصة ونشاطك خلال آخر سبعة أيام.",
      },
    ],
  },
  "/settings": {
    name: "الإعدادات",
    summary: "إدارة الحساب الاختياري ومفاتيح المزودين والموديل المفضل والنسخ الاحتياطي.",
    capabilities: [
      "تسجيل الدخول والمزامنة الاختيارية",
      "إضافة مفاتيح النصوص والوسائط",
      "اختيار موديل النصوص",
      "تصدير واستيراد البيانات",
    ],
    saveHint:
      "المفاتيح مشوشة محليًا وليست مشفرة بالكامل. النسخة الاحتياطية تحتوي المفاتيح، فلا تشاركها.",
    suggestions: ["أين أضيف مفتاح Groq؟", "كيف أزامن بياناتي؟", "كيف آخذ نسخة احتياطية؟"],
    steps: [
      intro(
        "الإعدادات",
        "يمكنك استخدام التطبيق دون حساب؛ الحساب مطلوب فقط للمزامنة وبعض التذكيرات السحابية.",
      ),
      {
        selector: '[data-tour="settings-account"]',
        title: "الحساب والمزامنة",
        description: "سجّل الدخول اختياريًا لحفظ نسخة سحابية من بياناتك دون مفاتيح API.",
      },
      {
        selector: '[data-tour="settings-api"]',
        title: "مفاتيح النصوص",
        description:
          "أضف Groq أو Together، ثم احفظ واختبر الاتصال. تُرسل الطلبات من متصفحك إلى المزود.",
      },
      {
        selector: '[data-tour="settings-model"]',
        title: "الموديل المفضل",
        description: "اختر نموذج النصوص، وينتقل التطبيق إلى بديل عند تعذر الموديل المختار.",
      },
      {
        selector: '[data-tour="settings-media"]',
        title: "مفاتيح الوسائط",
        description: "Gemini للصور وإعلانات الملابس، وPollinations للفيديو بحسب رصيد مزودك.",
      },
      {
        selector: '[data-tour="settings-backup"]',
        title: "النسخ الاحتياطي",
        description: "صدّر ملفًا دوريًا واستورده عند الحاجة. الملف يحتوي مفاتيحك فاحفظه بأمان.",
      },
    ],
  },
  "/privacy": {
    name: "الخصوصية",
    summary: "شرح البيانات المحلية والحساب الاختياري والمفاتيح والخدمات الخارجية والإشعارات.",
    capabilities: ["فهم تخزين البيانات", "معرفة ما يُرسل للمزودين", "إدارة النسخ والحساب"],
    saveHint: "يمكنك استخدام التطبيق دون حساب، وتصدير بياناتك أو مسحها من الإعدادات.",
    suggestions: commonSuggestions,
    steps: [
      intro("الخصوصية", "اقرأ أقسام الصفحة لمعرفة أين تبقى بياناتك ومتى تُرسل إلى مزود خارجي."),
    ],
  },
  "/terms": {
    name: "الشروط",
    summary: "قواعد استخدام Post On ومسؤولية مراجعة المحتوى والنشر عبر حساباتك.",
    capabilities: ["فهم حدود الخدمة", "مسؤولية مراجعة المحتوى", "طريقة النشر اليدوي"],
    saveHint: "راجع الشروط والخصوصية من قائمة «المزيد» في أي وقت.",
    suggestions: commonSuggestions,
    steps: [
      intro("الشروط", "تشرح هذه الصفحة الاستخدام المقبول ومسؤولياتك عند إنشاء المحتوى ونشره."),
    ],
  },
};

const fallbackGuide: SectionGuide = {
  name: "Post On",
  summary: "مساعدك لكتابة المحتوى وتصميم الصور وإعلانات المنتجات وتنظيم النشر.",
  capabilities: [
    "الكتابة والهاشتاقات",
    "الصور والتصميم",
    "الفيديو والمكتبة",
    "الجدولة والنشر اليدوي",
  ],
  saveHint: "تُحفظ بياناتك محليًا، وتوجد أدوات النسخ الاحتياطي في الإعدادات.",
  suggestions: commonSuggestions,
  steps: [intro("Post On", "استخدم القائمة للانتقال إلى القسم الذي تريد العمل فيه.")],
};

export function getSectionGuide(pathname: string): SectionGuide {
  return guides[pathname] ?? fallbackGuide;
}

const normalizeArabic = (value: string) =>
  value
    .toLowerCase()
    .replace(/[أإآ]/g, "ا")
    .replace(/[ً-ٟ]/g, "")
    .replace(/[؟?.,!،:؛«»"']/g, " ");

const ignoredWords = new Set([
  "الي",
  "الى",
  "هذا",
  "هذه",
  "هنا",
  "كيف",
  "ماذا",
  "هل",
  "ما",
  "من",
  "عن",
  "في",
  "على",
  "فائدة",
  "اريد",
  "أريد",
]);

function relevantGuideStep(question: string, guide: SectionGuide): TourStep | undefined {
  const words = normalizeArabic(question)
    .split(/\s+/)
    .filter((word) => word.length > 2 && !ignoredWords.has(word));
  if (!words.length) return undefined;

  let best: { step: TourStep; score: number } | undefined;
  for (const step of guide.steps) {
    const haystack = normalizeArabic(`${step.title} ${step.description}`);
    const score = words.reduce((total, word) => total + (haystack.includes(word) ? 1 : 0), 0);
    if (score > 0 && (!best || score > best.score)) best = { step, score };
  }
  return best?.step;
}

export function getAssistantNextAction(question: string, pathname: string): AssistantAction | null {
  const guide = getSectionGuide(pathname);
  const step =
    relevantGuideStep(question, guide) ??
    guide.steps.find((item) => item.selector !== "main h1") ??
    guide.steps[0];
  return step ? { label: `انتقل إلى ${step.title}`, selector: step.selector } : null;
}

export function answerAssistantLocally(question: string, guide: SectionGuide): string {
  const q = question.trim();
  if (/حفظ|احفظ|أحفظ|نسخة|تخزين|بياناتي/.test(q)) return guide.saveHint;
  if (/أول|ابدأ|ابدا|كيف أبدأ|كيف ابدا/.test(q)) {
    const first = guide.steps.find((step) => step.selector !== "main h1") ?? guide.steps[0];
    return first ? `**${first.title}**\n${first.description}\n\n${guide.saveHint}` : guide.summary;
  }
  if (
    /تلقائي|آلي|الي/.test(q) &&
    ["/publish", "/schedule"].some((path) => guides[path] === guide)
  ) {
    return guide.saveHint;
  }
  const relevant = relevantGuideStep(q, guide);
  if (relevant) return `**${relevant.title}**\n${relevant.description}`;
  return `${guide.summary}\n\n**يمكنك هنا**\n${guide.capabilities.map((item) => `• ${item}`).join("\n")}`;
}

export function buildAssistantPrompt(
  question: string,
  guide: SectionGuide,
): { system: string; userPrompt: string } {
  const context = [
    `القسم الحالي: ${guide.name}`,
    `وصفه: ${guide.summary}`,
    `الإمكانات المتاحة فعلًا: ${guide.capabilities.join("؛ ")}`,
    `الحفظ: ${guide.saveHint}`,
    `خطوات الجولة: ${guide.steps.map((step) => `${step.title}: ${step.description}`).join(" | ")}`,
  ].join("\n");
  return {
    system: `أنت مساعد Post On داخل تطبيق عربي لصناعة المحتوى. أجب بالعربية الواضحة وبجمل عملية قصيرة. استخدم فقط معلومات القسم المرفقة ولا تخترع ميزات أو حصصًا أو تكاملات. لا تدّعِ أن النشر آلي؛ النشر يفتح المنصة ويتم بفعل المستخدم، والجدولة للتذكير. لا تطلب مفاتيح API داخل المحادثة ولا تطلب بيانات حساسة. إذا كان السؤال خارج استخدام التطبيق، وضّح أنك مساعد للتطبيق وأجب فقط بما يساعده على الخطوة التالية.\n\n${context}`,
    userPrompt: question.trim().slice(0, 500),
  };
}
