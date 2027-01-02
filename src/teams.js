export const TEAMS = [
  { key: 'red', name: 'الأحمر' },
  { key: 'blue', name: 'الأزرق' },
  { key: 'green', name: 'الأخضر' },
  { key: 'yellow', name: 'الأصفر' },
]
export const kindClass = (k) => (k === 'n' ? 'neutral' : k === 'x' ? 'black' : TEAMS[k].key)
export const kindName = (k) => (k === 'n' ? 'محايدة' : k === 'x' ? 'سوداء' : `الفريق ${TEAMS[k].name}`)
/** missing من missingRoles: «الفريق الأزرق (لاعب) والفريق الأخضر (قائد ولاعب)». */
export const missingText = (missing) =>
  missing.map((m) => `الفريق ${TEAMS[m.team].name} (${[m.lead && 'قائد', m.guess && 'لاعب'].filter(Boolean).join(' و')})`).join(' و')
/** ما بقي من محاولات التخمين في هذا الدور، وnull بلا حد. */
export const triesText = (n) => (n == null ? 'بلا حد' : n === 1 ? 'محاولة أخيرة' : n === 2 ? 'باقي محاولتان' : `باقي ${n} محاولات`)
/** عرض الكلمة التقريبي بعدد الحروف المتوسطة: السين والصاد عريضتان، وأعرض في آخر الكلمة، والألف والراء نحيلتان. يضبط حجم الخط. */
export const wordSpan = (word) =>
  [...word].reduce((n, c) => n + (/[سشصض]/.test(c) ? 1.7 : /[اأإآلرزدذو]/.test(c) ? 0.8 : 1.05), 0) + (/[سشصض]$/.test(word) ? 0.7 : /[بتثفقنطظ]$/.test(word) ? 0.3 : 0)
