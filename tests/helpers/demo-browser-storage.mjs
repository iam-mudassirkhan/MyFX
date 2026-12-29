export function installDemoBrowserStorage() {
  const records = new Map()
  globalThis.window = Object.assign(new EventTarget(), {
    navigator: {},
    localStorage: {
      getItem: (key) => records.get(key) ?? null,
      setItem: (key, value) => { records.set(key, value) },
    },
  })
  return records
}
