export const PESTS = ['Cockroaches', 'Bed bugs', 'Ants', 'Mosquitoes', 'Flies', 'Termites', 'Rodents', 'Spiders', 'Fleas', 'Lizards', 'Snakes', 'Other'];
export const PEST_AR = {
  Cockroaches: 'صراصير', 'Bed bugs': 'بق الفراش', Ants: 'نمل', Mosquitoes: 'بعوض', Flies: 'ذباب', Termites: 'نمل أبيض',
  Rodents: 'قوارض', Spiders: 'عناكب', Fleas: 'براغيث', Lizards: 'سحالي', Snakes: 'ثعابين', Other: 'أخرى',
};
export const DEFAULT_PESTS = ['Cockroaches', 'Ants', 'Bed bugs', 'Flies'];

export const RESULTS = {
  working: { label: 'Working', ar: 'فعال', c: 'g', icon: '✓' },
  partial: { label: 'Partly', ar: 'جزئي', c: 'a', icon: '~' },
  none: { label: 'Not working', ar: 'غير فعال', c: 'x', icon: '✕' },
};

// Question 3: right after applying
export const AFTER = {
  died: { label: 'Came out and died', ar: 'خرجت وماتت', c: 'g', icon: '✓' },
  moving: { label: 'Came out, still moving', ar: 'خرجت وما زالت تتحرك', c: 'a', icon: '~' },
  nothing: { label: 'Nothing happened', ar: 'لم يحدث شيء', c: 'x', icon: '✕' },
};
// Question 4: insects now
export const NOW = {
  none: { label: 'None', ar: 'لا يوجد', c: 'g', icon: '0' },
  less: { label: 'Less', ar: 'أقل', c: 'g', icon: '↓' },
  same: { label: 'Same', ar: 'نفس العدد', c: 'a', icon: '=' },
  more: { label: 'More', ar: 'أكثر', c: 'x', icon: '↑' },
};
// Question 5: problems
export const PROBLEMS = {
  smell: { label: 'Strong smell', ar: 'رائحة قوية' },
  stain: { label: 'Stain', ar: 'بقع' },
  irritation: { label: 'Skin / eye irritation', ar: 'تهيج' },
};

// How the amount is counted for each kind of product (admin chooses per chemical)
export const UNITS = {
  ml: { label: 'ml', ar: 'مل', steps: [5, 10, 20, 50, 100, 250] },
  g: { label: 'g', ar: 'غرام', steps: [5, 10, 20, 50, 100, 225] },
  spots: { label: 'spots', ar: 'نقاط', steps: [5, 10, 20, 30, 50, 100] },
  traps: { label: 'traps', ar: 'مصائد', steps: [1, 2, 4, 6, 8, 10] },
};
export const unitFor = c => c?.unit || { Gel: 'spots', Bait: 'g', Dust: 'g', Trap: 'traps' }[c?.type] || 'ml';

export const TYPES = ['SC', 'EC', 'WP', 'CS', 'Gel', 'Bait', 'Dust', 'Aerosol', 'Trap', 'Other'];

// Question 5 as pairs: [key, bad answer, bad (Arabic), good answer, good (Arabic)]
export const PAIRS = [
  ['smell', 'Strong smell', 'رائحة قوية', 'Less smell', 'رائحة خفيفة'],
  ['stain', 'Stain', 'بقع', 'No stain', 'لا بقع'],
  ['irritation', 'Skin / eye irritation', 'تهيج الجلد أو العين', 'No irritation', 'لا تهيج'],
];
