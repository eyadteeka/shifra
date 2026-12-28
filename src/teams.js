export const TEAMS = [
  { key: 'red', name: 'الأحمر' },
  { key: 'blue', name: 'الأزرق' },
  { key: 'green', name: 'الأخضر' },
  { key: 'yellow', name: 'الأصفر' },
]
export const kindClass = (k) => (k === 'n' ? 'neutral' : k === 'x' ? 'black' : TEAMS[k].key)
export const kindName = (k) => (k === 'n' ? 'محايدة' : k === 'x' ? 'سوداء' : `الفريق ${TEAMS[k].name}`)
