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
