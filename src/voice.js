// Recordings are too big for localStorage, so they live in IndexedDB. Notes refer to them by id.
let db
function open() {
  db ??= new Promise((resolve, reject) => {
    const request = indexedDB.open('daybreak', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('voice')
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  }).catch((error) => {
    db = null
    throw error
  })
  return db
}

async function run(mode, action) {
  const transaction = (await open()).transaction('voice', mode)
  const request = action(transaction.objectStore('voice'))
  return new Promise((resolve, reject) => {
    transaction.oncomplete = () => resolve(request.result)
    transaction.onerror = transaction.onabort = () => reject(transaction.error)
  })
}

export async function putVoice(id, blob) {
  // Asks the browser not to clear the app's storage when the phone runs low on space.
  navigator.storage?.persist?.()
  const bytes = await blob.arrayBuffer()
  await run('readwrite', (store) => store.put({ type: blob.type, bytes }, id))
}
export async function getVoice(id) {
  const saved = await run('readonly', (store) => store.get(id))
  return saved && new Blob([saved.bytes], { type: saved.type })
}
export const deleteVoice = (id) => run('readwrite', (store) => store.delete(id))

const voiceIds = (notes) => Object.values(notes).flatMap((note) => note.voices.map((voice) => voice.id))

// Backups carry recordings as data URLs, so one file holds everything.
export async function packVoices(notes) {
  const packed = {}
  for (const id of voiceIds(notes)) {
    const blob = await getVoice(id)
    if (!blob) continue
    packed[id] = await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = () => reject(reader.error)
      reader.readAsDataURL(blob)
    })
  }
  return packed
}
export async function unpackVoices(packed, notes) {
  const ids = voiceIds(notes)
  for (const id of ids)
    if (packed[id]?.startsWith?.('data:audio/')) await putVoice(id, await (await fetch(packed[id])).blob())
  // An empty phone with a backup that has no recordings never needs the database.
  return async () => {
    for (const id of await run('readonly', (store) => store.getAllKeys())) if (!ids.includes(id)) await deleteVoice(id)
  }
}
