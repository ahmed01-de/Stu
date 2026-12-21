// أنواع الإجازات وفق دليل إجازات موظفي وزارة التعليم العالي والبحث العلمي
// (قانون الخدمة المدنية رقم 24 لسنة 1960 المعدل، وقانون الخدمة الجامعية رقم 23 لسنة 2008 المعدل)

import type { Profile } from './types';

export type LeaveUnit = 'days' | 'hours';
export type Pay = 'full' | 'half' | 'none' | 'nominal' | 'mixed';

export interface LeaveType {
  id: string;
  name: string;
  category: string;
  unit: LeaveUnit;
  pay: Pay;
  entitlement: string; // المدة / الاستحقاق
  conditions: string; // الأحكام والشروط
  documents?: string; // الوثائق الثبوتية المطلوبة
  deductsBalance?: boolean; // تُطرح من رصيد الإجازة الاعتيادية
  fixedDays?: number; // مدة ثابتة تُحسب تلقائيًا
  onlyStaff?: 'admin' | 'teaching';
  onlyGender?: 'female';
  oncePerService?: boolean;
}

export const CATEGORIES = [
  'الإجازات الاعتيادية والزمنية',
  'الإجازات المرضية والظروف الصحية',
  'الإجازات الدراسية والتفرغ العلمي',
  'الإجازات الدينية والطارئة والخاصة',
];

export const PAY_LABEL: Record<Pay, string> = {
  full: 'براتب تام',
  half: 'بنصف راتب',
  none: 'بدون راتب',
  nominal: 'براتب اسمي',
  mixed: 'راتب تام ثم نصف راتب',
};

export const HOURS_PER_DAY = 7; // كل 7 ساعات عمل تعادل يومًا واحدًا

export const LEAVE_TYPES: LeaveType[] = [
  {
    id: 'regular_paid',
    name: 'الإجازة الاعتيادية براتب تام',
    category: CATEGORIES[0],
    unit: 'days',
    pay: 'full',
    entitlement: 'يوم واحد عن كل 10 أيام خدمة فعلية (3 أيام شهريًا، 36 يومًا سنويًا)',
    conditions:
      'تُمنح للموظف الإداري أو الفني براتب تام بناءً على رصيده المتراكم، وتُراعى مقتضيات المصلحة العامة. يجوز تدوير الرصيد غير المتمتع به وفق السقوف القانونية.',
    deductsBalance: true,
    onlyStaff: 'admin',
  },
  {
    id: 'hourly',
    name: 'الإجازة الزمنية',
    category: CATEGORIES[0],
    unit: 'hours',
    pay: 'full',
    entitlement: 'لا تتجاوز ساعات محددة شهريًا (تُحتسب من الرصيد)',
    conditions:
      'لمغادرة الدائرة خلال ساعات الدوام الرسمي لأغراض ضرورية. تُجمع الساعات وتُطرح من رصيد الإجازة الاعتيادية (كل 7 ساعات = يوم واحد).',
    deductsBalance: true,
  },
  {
    id: 'summer',
    name: 'العطلة الصيفية (للتدريسيين)',
    category: CATEGORIES[0],
    unit: 'days',
    pay: 'full',
    entitlement: 'وفق التقويم الجامعي (شهران في الغالب)',
    conditions:
      'يتمتع بها التدريسيون بدلًا من الإجازة الاعتيادية، ويجوز تكليفهم بمهام امتحانية أو علمية خلال العطلة وفق الحاجة.',
    onlyStaff: 'teaching',
  },
  {
    id: 'regular_unpaid',
    name: 'الإجازة الاعتيادية بدون راتب',
    category: CATEGORIES[0],
    unit: 'days',
    pay: 'none',
    entitlement: 'حسب المدة المتفق عليها وموافقة الدائرة',
    conditions:
      'تُمنح عند نفاد رصيد الإجازة الاعتيادية براتب تام أو لظروف خاصة، وتحتاج موافقة رئيس الدائرة أو الجامعة أو الوزير حسب مدتها، ولا تُحتسب للعلاوة والترفيع في الغالب.',
  },
  {
    id: 'sick',
    name: 'الإجازة المرضية',
    category: CATEGORIES[1],
    unit: 'days',
    pay: 'mixed',
    entitlement: '30 يومًا براتب تام لكل سنة خدمة (بحد أقصى)، تليها مدة بنصف راتب ثم بدون راتب',
    conditions: 'تُمنح بموجب تقرير طبي صادر عن جهة طبية رسمية (اللجنة الطبية المختصة أو الطبيب الرسمي المخول).',
    documents: 'تقرير طبي رسمي',
  },
  {
    id: 'birth',
    name: 'إجازة الولادة',
    category: CATEGORIES[1],
    unit: 'days',
    pay: 'full',
    entitlement: 'قبل الوضع وبعده وفق المدة القانونية المعتمدة',
    conditions: 'للموظفة الحامل، وتُعد من الحقوق المضمونة لحماية الأمومة.',
    documents: 'تقرير طبي رسمي',
    onlyGender: 'female',
  },
  {
    id: 'maternity',
    name: 'إجازة الأمومة',
    category: CATEGORIES[1],
    unit: 'days',
    pay: 'mixed',
    entitlement: 'حتى سنة كاملة (النصف الأول براتب تام والثاني بنصف راتب في الغالب)',
    conditions: 'تُمنح للموظفة بعد انتهاء إجازة الولادة لرعاية طفلها الرضيع.',
    documents: 'شهادة ميلاد الطفل',
    onlyGender: 'female',
  },
  {
    id: 'caregiver',
    name: 'إجازة المعين المتفرغ',
    category: CATEGORIES[1],
    unit: 'days',
    pay: 'full',
    entitlement: 'وفق ضوابط هيئة رعاية ذوي الإعاقة والاحتياجات الخاصة',
    conditions: 'للموظف الذي يتفرغ لرعاية ذوي الإعاقة أو الاحتياجات الخاصة من أقاربه، بموافقة الجهة الرسمية.',
    documents: 'موافقة هيئة رعاية ذوي الإعاقة والاحتياجات الخاصة',
  },
  {
    id: 'study',
    name: 'الإجازة الدراسية (داخل العراق وخارجه)',
    category: CATEGORIES[2],
    unit: 'days',
    pay: 'full',
    entitlement: 'مدة الدراسة (دبلوم عالٍ، ماجستير، دكتوراه)',
    conditions:
      'للموظف الحاصل على قبول رسمي في تخصص تحتاجه الوزارة أو الجامعة، براتب تام والمخصصات الثابتة. تُشترط خدمة فعلية سابقة وموافقة خطية وعقد كفالة وتعهد بالخدمة بعد التخرج.',
    documents: 'كتاب القبول الرسمي، عقد الكفالة، التعهد بالخدمة',
  },
  {
    id: 'sabbatical',
    name: 'إجازة التفرغ العلمي (للتدريسيين)',
    category: CATEGORIES[2],
    unit: 'days',
    pay: 'full',
    entitlement: 'فصل دراسي أو سنة دراسية',
    conditions:
      'لأعضاء الهيئة التدريسية لإجراء بحوث متقدمة أو تأليف كتب منهجية أو النشر في مستوعبات عالمية رصينة، وفق ضوابط الترقيات والبحث العلمي.',
    documents: 'خطة البحث أو التأليف',
    onlyStaff: 'teaching',
  },
  {
    id: 'spouse',
    name: 'إجازة المصاحبة الزوجية',
    category: CATEGORIES[2],
    unit: 'days',
    pay: 'none',
    entitlement: 'مدة سفر الزوج أو الزوجة',
    conditions:
      'لمرافقة الزوج أو الزوجة عند السفر للدراسة أو الإيفاد أو العمل الرسمي خارج البلاد، وتكون عادةً بدون راتب مع الاحتفاظ بالوظيفة.',
    documents: 'ما يثبت سفر الزوج/الزوجة الرسمي، عقد الزواج',
  },
  {
    id: 'hajj',
    name: 'إجازة الحج',
    category: CATEGORIES[3],
    unit: 'days',
    pay: 'full',
    entitlement: 'مرة واحدة طوال مدة الخدمة، ولمدة تحددها ضوابط السفر والتفويج',
    conditions: 'تُمنح للموظف المسلم لأداء فريضة الحج مرة واحدة فقط طوال خدمته براتب تام.',
    documents: 'ما يثبت القبول في قرعة/تفويج الحج',
    oncePerService: true,
  },
  {
    id: 'iddah',
    name: 'إجازة العدة الشرعية',
    category: CATEGORIES[3],
    unit: 'days',
    pay: 'full',
    entitlement: 'أربعة أشهر وعشرة أيام',
    conditions: 'تُمنح للموظفة المتوفى عنها زوجها براتب تام، استنادًا إلى شهادة الوفاة الرسمية.',
    documents: 'شهادة الوفاة الرسمية',
    onlyGender: 'female',
    fixedDays: 130,
  },
  {
    id: 'bereavement',
    name: 'إجازة الوفاة',
    category: CATEGORIES[3],
    unit: 'days',
    pay: 'full',
    entitlement: 'مدة محددة عند وفاة قريب من الدرجة الأولى أو الثانية',
    conditions: 'لتمكين الموظف من إتمام مراسم العزاء، براتب تام.',
    documents: 'شهادة الوفاة',
  },
  {
    id: 'five_years',
    name: 'إجازة الخمس سنوات',
    category: CATEGORIES[3],
    unit: 'days',
    pay: 'nominal',
    entitlement: 'خمس سنوات وفق قانون الموازنة أو التشريعات النافذة',
    conditions:
      'براتب اسمي فقط، وتُحتسب لأغراض التقاعد مع استيفاء التوقيفات التقاعدية، وفق شروط الخدمة وموافقة الدائرة.',
  },
];

export const leaveById = (id: string) => LEAVE_TYPES.find((t) => t.id === id);

/** هل يحق للموظف اختيار هذا النوع؟ يعيد سبب المنع أو null */
export function eligibility(t: LeaveType, p: Profile): string | null {
  if (t.onlyStaff === 'teaching' && p.staffType !== 'teaching') return 'خاصة بالتدريسيين';
  if (t.onlyStaff === 'admin' && p.staffType === 'teaching')
    return 'التدريسيون يتمتعون بالعطلة الصيفية بدلًا منها';
  if (t.onlyGender === 'female' && p.gender !== 'female') return 'خاصة بالموظفات';
  return null;
}

export const PROCEDURE_NOTE =
  'يتطلب التمتع بمعظم الإجازات تقديم طلب مسبق عبر التسلسل الإداري المعتمد مع إرفاق الوثائق الثبوتية، ولا يجوز الانقطاع عن الدوام قبل صدور الأمر الإداري بالموافقة إلا في الحالات الطارئة القاهرة.';
