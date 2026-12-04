export interface Lesson {
  id: string;
  title: string;
  durationMinutes: number;
  sizeMb: number;
  isFreePreview: boolean;
  summary: string;
}

export interface CurriculumSection {
  id: string;
  title: string;
  lessons: Lesson[];
}

export interface Instructor {
  id: string;
  name: string;
  initials: string;
  skillLine: string;
  bio: string;
  identityChecked: boolean;
  location: string;
}

export interface CourseFaq {
  question: string;
  answer: string;
}

export interface Course {
  slug: string;
  title: string;
  oneLineResult: string;
  category: string;
  level: 'Beginner' | 'Intermediate' | 'Practical';
  language: string;
  totalLessons: number;
  totalDurationText: string;
  totalSizeMb: number;
  priceNaira: number;
  weeklyPlanNaira?: number;
  weeklyPlanParts?: number;
  published: boolean;
  instructorId: string;
  introVideo: {
    durationText: string;
    sizeMb: number;
    captionsLanguage: string;
    transcript: string;
  };
  outcomes: string[];
  curriculum: CurriculumSection[];
  projectSummary: string;
  certificateSummary: string;
  faqs: CourseFaq[];
}

export function formatNaira(amount: number): string {
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(amount);
}

export const SAMPLE_INSTRUCTORS: Record<string, Instructor> = {
  olayinka: {
    id: 'olayinka',
    name: 'Ọláyínká Adéṣọlá',
    initials: 'ỌA',
    skillLine: 'Master pattern drafter & garment workshop lead, Ibadan',
    bio: 'Ọláyínká has run a garment-making workshop in Ibadan for 11 years, training apprentices in accurate body measurement, bodice blocks, and clean finishing for ready-to-wear clothing.',
    identityChecked: true,
    location: 'Ibadan, Oyo State',
  },
  amina: {
    id: 'amina',
    name: 'Amina Ɗanjuma',
    initials: 'AƊ',
    skillLine: 'Solar PV technician & off-grid installer, Kaduna',
    bio: 'Amina designs and installs 1 kVA to 10 kVA solar inverter systems for homes and small clinics across northern Nigeria, with a focus on safe wiring and battery sizing.',
    identityChecked: true,
    location: 'Kaduna, Kaduna State',
  },
  chidi: {
    id: 'chidi',
    name: 'Chidi Nwosu',
    initials: 'CN',
    skillLine: 'Small-business accountant & spreadsheet trainer, Enugu',
    bio: 'Chidi helps shop owners and artisans track daily sales, stock, and profit using simple spreadsheets that work on both phones and laptops.',
    identityChecked: true,
    location: 'Enugu, Enugu State',
  },
};

export const SAMPLE_COURSES: Course[] = [
  {
    slug: 'practical-pattern-drafting',
    title: 'Practical Pattern Drafting for Ready-to-Wear',
    oneLineResult: 'Draft, cut, and sew a well-fitted bodice and skirt block without guesswork.',
    category: 'Fashion & Tailoring',
    level: 'Beginner',
    language: 'English (with Yoruba terms explained)',
    totalLessons: 12,
    totalDurationText: '4h 20m',
    totalSizeMb: 340,
    priceNaira: 24000,
    weeklyPlanNaira: 6000,
    weeklyPlanParts: 4,
    published: true,
    instructorId: 'olayinka',
    introVideo: {
      durationText: '2:15',
      sizeMb: 4.2,
      captionsLanguage: 'English',
      transcript:
        'Welcome to Practical Pattern Drafting. In this course, we start from accurate tape measurements, draft your basic bodice and skirt blocks on brown paper, test the fit on calico, and finish a clean ready-to-wear piece.',
    },
    outcomes: [
      'Take 14 reliable body measurements and record them on a standard client card.',
      'Draft a front and back bodice block with accurate dart placement.',
      'Draft a straight skirt block and adjust ease for comfort and movement.',
      'Cut fabric with seam allowances, notches, and grainline checks to avoid waste.',
      'Sew and press a test garment (toile) and fix common fit issues at the shoulder and waist.',
    ],
    curriculum: [
      {
        id: 'sec-1',
        title: '1. Tools and accurate body measurements',
        lessons: [
          {
            id: 'les-1-1',
            title: 'Setting up your drafting table, ruler, and tape',
            durationMinutes: 14,
            sizeMb: 18,
            isFreePreview: true,
            summary: 'See the exact low-cost tools you need: metre rule, French curve, brown paper, and masking tape.',
          },
          {
            id: 'les-1-2',
            title: 'Taking 14 key measurements without pulling tight',
            durationMinutes: 22,
            sizeMb: 28,
            isFreePreview: false,
            summary: 'Step-by-step demonstration on a live model so your bust, waist, and shoulder measurements stay consistent.',
          },
          {
            id: 'les-1-3',
            title: 'Calculating ease for woven vs. Ankara fabrics',
            durationMinutes: 18,
            sizeMb: 22,
            isFreePreview: false,
            summary: 'How much breathing room to add before you draw a single line.',
          },
        ],
      },
      {
        id: 'sec-2',
        title: '2. Drafting the basic bodice block',
        lessons: [
          {
            id: 'les-2-1',
            title: 'Drawing the bodice frame and armhole depth',
            durationMinutes: 26,
            sizeMb: 34,
            isFreePreview: false,
            summary: 'Build the back and front grid using your measurement sheet.',
          },
          {
            id: 'les-2-2',
            title: 'Shaping necklines, shoulder slope, and bust darts',
            durationMinutes: 28,
            sizeMb: 36,
            isFreePreview: false,
            summary: 'Place and true darts so the fabric lies flat without puckering.',
          },
          {
            id: 'les-2-3',
            title: 'Drafting a one-piece fitted sleeve',
            durationMinutes: 24,
            sizeMb: 31,
            isFreePreview: false,
            summary: 'Match sleeve cap height to your armhole for smooth movement.',
          },
          {
            id: 'les-2-4',
            title: 'Adding seam allowances and pattern markings',
            durationMinutes: 16,
            sizeMb: 20,
            isFreePreview: false,
            summary: 'Mark grainlines, fold lines, and notches clearly before cutting.',
          },
        ],
      },
      {
        id: 'sec-3',
        title: '3. Skirt block, test fit, and final project',
        lessons: [
          {
            id: 'les-3-1',
            title: 'Drafting the straight skirt block',
            durationMinutes: 24,
            sizeMb: 30,
            isFreePreview: false,
            summary: 'Draft front and back skirt panels with balanced waist darts.',
          },
          {
            id: 'les-3-2',
            title: 'Cutting and basting your calico test fit',
            durationMinutes: 22,
            sizeMb: 29,
            isFreePreview: false,
            summary: 'Assemble a quick test garment to check balance and comfort.',
          },
          {
            id: 'les-3-3',
            title: 'Fixing common fit issues (gaping neckline & tight hip)',
            durationMinutes: 25,
            sizeMb: 32,
            isFreePreview: false,
            summary: 'Transfer adjustments back onto your paper block so it stays accurate.',
          },
          {
            id: 'les-3-4',
            title: 'Clean zipper and facing finishes',
            durationMinutes: 23,
            sizeMb: 31,
            isFreePreview: false,
            summary: 'Press and finish seams for a neat inside and outside.',
          },
          {
            id: 'les-3-5',
            title: 'Preparing your project photos for review',
            durationMinutes: 18,
            sizeMb: 29,
            isFreePreview: false,
            summary: 'How to photograph your paper block and finished test garment clearly.',
          },
        ],
      },
    ],
    projectSummary:
      'Submit clear photos of your labelled paper bodice block and a basted or finished test garment showing the front, back, and side fit. A reviewer checks your work and gives written notes.',
    certificateSummary:
      'When you complete all 12 lessons, pass the project review, and finish payment, you receive a SkillSync certificate with a public verification code.',
    faqs: [
      {
        question: 'How does "Pay in parts" work?',
        answer:
          'You can pay ₦24,000 once, or pay ₦6,000 a week in 4 parts. Your first payment opens the first 4 lessons right away. If a later payment is late, lessons you already opened stay open while new lessons wait until you pay.',
      },
      {
        question: 'Can I watch lessons without spending lots of mobile data?',
        answer:
          'Yes. Every lesson shows its file size in MB before you play or download. You can switch to low quality on mobile data or save lessons on Wi-Fi to watch offline.',
      },
      {
        question: 'What is the refund rule?',
        answer:
          'If the course does not match what was promised, you can request a refund within 7 days of your first payment as long as you have not completed more than 25% of the lessons.',
      },
    ],
  },
  {
    slug: 'solar-inverter-installation',
    title: 'Solar Inverter Sizing & Safe Home Installation',
    oneLineResult: 'Size batteries, panels, and breakers accurately and wire a safe 1.5 kVA home system.',
    category: 'Electrical & Energy',
    level: 'Practical',
    language: 'English',
    totalLessons: 10,
    totalDurationText: '3h 45m',
    totalSizeMb: 295,
    priceNaira: 32000,
    weeklyPlanNaira: 8000,
    weeklyPlanParts: 4,
    published: true,
    instructorId: 'amina',
    introVideo: {
      durationText: '2:05',
      sizeMb: 3.9,
      captionsLanguage: 'English',
      transcript:
        'Learn how to audit household loads, size your inverter and battery bank, choose the right DC breakers, and test polarity before powering on.',
    },
    outcomes: [
      'Calculate daily watt-hour load for lighting, fans, TVs, and routers.',
      'Match panel wattage, MPPT charge controller, and battery capacity.',
      'Select safe cable gauges and DC/AC surge protection.',
    ],
    curriculum: [
      {
        id: 'sol-1',
        title: '1. Load audit and system sizing',
        lessons: [
          {
            id: 'sol-1-1',
            title: 'Reading appliance ratings and estimating backup hours',
            durationMinutes: 18,
            sizeMb: 24,
            isFreePreview: true,
            summary: 'Use a simple load sheet to avoid undersizing your customer’s battery.',
          },
          {
            id: 'sol-1-2',
            title: 'Choosing between 12V, 24V, and 48V banks',
            durationMinutes: 22,
            sizeMb: 28,
            isFreePreview: false,
            summary: 'When to step up system voltage to keep cable losses low.',
          },
        ],
      },
    ],
    projectSummary:
      'Submit a complete load-sizing worksheet and wiring diagram for a 3-bedroom flat.',
    certificateSummary:
      'Receive a verified SkillSync certificate once your sizing worksheet passes review and payment is complete.',
    faqs: [
      {
        question: 'Do I need electrical experience?',
        answer: 'Basic familiarity with home wiring or hand tools helps, but all safety checks are taught from scratch.',
      },
    ],
  },
  {
    slug: 'small-business-bookkeeping',
    title: 'Small Business Bookkeeping in Spreadsheets',
    oneLineResult: 'Track daily sales, expenses, stock, and real profit in one clean workbook.',
    category: 'Business & Finance',
    level: 'Beginner',
    language: 'English',
    totalLessons: 8,
    totalDurationText: '2h 30m',
    totalSizeMb: 185,
    priceNaira: 15000,
    published: true,
    instructorId: 'chidi',
    introVideo: {
      durationText: '1:50',
      sizeMb: 3.1,
      captionsLanguage: 'English',
      transcript:
        'Stop mixing shop money with personal money. Build a simple daily ledger that shows your real profit every Friday.',
    },
    outcomes: [
      'Separate business cashflow from personal spending.',
      'Record daily sales, cost of goods, and supplier debts.',
      'Read a monthly profit summary in under 5 minutes.',
    ],
    curriculum: [
      {
        id: 'bk-1',
        title: '1. Setting up your daily sales ledger',
        lessons: [
          {
            id: 'bk-1-1',
            title: 'Why cash in hand is not your profit',
            durationMinutes: 15,
            sizeMb: 19,
            isFreePreview: true,
            summary: 'A clear example using a neighbourhood provision store.',
          },
        ],
      },
    ],
    projectSummary: 'Submit a 14-day sample ledger with calculated gross and net profit.',
    certificateSummary: 'Verified SkillSync certificate on passing review.',
    faqs: [
      {
        question: 'Does this work on a phone?',
        answer: 'Yes, the spreadsheet templates work in Google Sheets on Android and iPhone as well as Excel on desktop.',
      },
    ],
  },
  {
    slug: 'archived-legacy-course',
    title: 'Archived Draft Course',
    oneLineResult: 'This course is unpublished.',
    category: 'Draft',
    level: 'Beginner',
    language: 'English',
    totalLessons: 4,
    totalDurationText: '1h 00m',
    totalSizeMb: 90,
    priceNaira: 10000,
    published: false,
    instructorId: 'chidi',
    introVideo: {
      durationText: '1:00',
      sizeMb: 2.0,
      captionsLanguage: 'English',
      transcript: 'Draft intro.',
    },
    outcomes: [],
    curriculum: [],
    projectSummary: '',
    certificateSummary: '',
    faqs: [],
  },
];

export const FEATURED_COURSE_SLUG = 'practical-pattern-drafting';

export function getCourseBySlug(slug: string | undefined): Course | undefined {
  if (!slug) return undefined;
  return SAMPLE_COURSES.find((c) => c.slug === slug);
}

export function getSimilarCourses(excludeSlug: string): Course[] {
  return SAMPLE_COURSES.filter((c) => c.published && c.slug !== excludeSlug);
}
