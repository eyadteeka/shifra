// هوية اللاعب على هذا الجهاز. كل تبويب مفتوح لاعب مستقل، وإعادة التحميل ترجع الهوية نفسها.
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), (b) => b.toString(16).padStart(2, '0')).join('')

export function read(store, key, fallback = null) {
  try {
    return JSON.parse(store.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}

export function write(store, key, value) {
  try {
    store.setItem(key, JSON.stringify(value))
  } catch {
    // التخزين ممنوع أو ممتلئ: اللعبة تعمل بدونه.
  }
}

// القفل يبقى ما بقي التبويب مفتوحًا، فلا يأخذ تبويبان الهوية نفسها.
const claim = (id) =>
  new Promise((done) => {
    if (!navigator.locks) return done(true)
    navigator.locks
      .request(`shifra-${id}`, { ifAvailable: true }, (lock) => {
        done(Boolean(lock))
        return lock ? new Promise(() => {}) : undefined
      })
      .catch(() => done(true))
  })

let mine = null
export function identity() {
  mine ??= (async () => {
    for (const store of [sessionStorage, localStorage]) {
      const id = read(store, 'shifra:id')
      if (id && (await claim(id))) {
        write(sessionStorage, 'shifra:id', id)
        return id
      }
    }
    const id = newId()
    await claim(id)
    write(sessionStorage, 'shifra:id', id)
    write(localStorage, 'shifra:id', id)
    return id
  })()
  return mine
}
