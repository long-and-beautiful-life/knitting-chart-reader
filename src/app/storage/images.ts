// Картинки схем в IndexedDB: в localStorage они не помещаются.

const DB_NAME = 'rowline'
const DB_VERSION = 1
const IMAGES = 'images'

let connection: Promise<IDBDatabase> | null = null

/** Соединение с базой. Если оно закрылось (iOS закрывает его в фоне) или не открылось — следующий вызов откроет заново. */
function connect(): Promise<IDBDatabase> {
  if (connection) return connection
  const opening = new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = () => req.result.createObjectStore(IMAGES)
    req.onsuccess = () => {
      const db = req.result
      const forget = () => {
        if (connection === opening) connection = null
      }
      db.onclose = forget
      // Новая версия базы в другой вкладке: уступаем, иначе она будет ждать вечно.
      db.onversionchange = () => {
        db.close()
        forget()
      }
      resolve(db)
    }
    req.onerror = () => reject(req.error)
    req.onblocked = () => reject(new Error('База картинок занята другой вкладкой'))
  })
  connection = opening
  opening.catch(() => {
    if (connection === opening) connection = null
  })
  return opening
}

/** Одна операция над хранилищем картинок; промис завершается, когда транзакция записана. */
async function run<T>(mode: IDBTransactionMode, op: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const tx = (await connect()).transaction(IMAGES, mode)
  const req = op(tx.objectStore(IMAGES))
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve(req.result)
    // Во время события error у транзакции ошибка может быть ещё не выставлена — берём её у запроса.
    tx.onerror = () => reject(req.error ?? tx.error)
    tx.onabort = () => reject(tx.error ?? req.error)
  })
}

export function putImage(id: string, image: Blob): Promise<void> {
  return run('readwrite', (s) => s.put(image, id)).then(() => undefined)
}

/** Картинка схемы или undefined, если её нет. */
export function getImage(id: string): Promise<Blob | undefined> {
  return run('readonly', (s) => s.get(id) as IDBRequest<Blob | undefined>)
}

export function deleteImage(id: string): Promise<void> {
  return run('readwrite', (s) => s.delete(id)).then(() => undefined)
}

/** Ключи всех картинок — для уборки сирот. */
export function imageIds(): Promise<string[]> {
  return run('readonly', (s) => s.getAllKeys() as IDBRequest<string[]>)
}
