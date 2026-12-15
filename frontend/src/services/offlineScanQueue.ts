export type OfflineScanStatus = 'pending' | 'processing' | 'failed'

export interface OfflineScanRecord {
  id: string
  userId: string
  file: File
  cropHint: string
  fieldId: string
  status: OfflineScanStatus
  error?: string
  createdAt: number
}

const DB_NAME = 'cropcare-offline-scans'
const STORE_NAME = 'scans'
export const MAX_OFFLINE_SCANS = 10

let databasePromise: Promise<IDBDatabase> | null = null

function openDatabase(): Promise<IDBDatabase> {
  if (databasePromise) return databasePromise

  databasePromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('Offline storage is not available in this browser.'))
      return
    }

    const request = indexedDB.open(DB_NAME, 1)

    request.onupgradeneeded = () => {
      const db = request.result

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, {
          keyPath: 'id',
        })
        store.createIndex('userId', 'userId', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

  return databasePromise
}

export async function getOfflineScans(
  userId: string,
): Promise<OfflineScanRecord[]> {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const request = tx.objectStore(STORE_NAME)
      .index('userId')
      .getAll(IDBKeyRange.only(userId))

    request.onsuccess = () => {
      resolve(
        (request.result as OfflineScanRecord[]).sort(
          (a, b) => a.createdAt - b.createdAt,
        ),
      )
    }

    request.onerror = () => reject(request.error)
  })
}

export async function enqueueOfflineScans(
  userId: string,
  inputs: Array<{
    file: File
    cropHint: string
    fieldId: string
  }>,
): Promise<void> {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.index('userId').getAll(
      IDBKeyRange.only(userId),
    )

    let limitError = false

    request.onsuccess = () => {
      const existing = request.result as OfflineScanRecord[]

      if (existing.length + inputs.length > MAX_OFFLINE_SCANS) {
        limitError = true
        tx.abort()
        return
      }

      for (const input of inputs) {
        const record: OfflineScanRecord = {
          id: `${Date.now()}-${crypto.randomUUID()}`,
          userId,
          file: input.file,
          cropHint: input.cropHint,
          fieldId: input.fieldId,
          status: 'pending',
          createdAt: Date.now(),
        }

        store.add(record)
      }
    }

    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => {
      reject(
        limitError
          ? new Error(`The offline queue can contain at most ${MAX_OFFLINE_SCANS} scans.`)
          : tx.error ?? new Error('Could not save offline scans.'),
      )
    }
  })
}

export async function updateOfflineScan(
  id: string,
  changes: Partial<Pick<OfflineScanRecord, 'status' | 'error'>>,
): Promise<void> {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.get(id)

    request.onsuccess = () => {
      const record = request.result as OfflineScanRecord | undefined
      if (record) store.put({ ...record, ...changes })
    }

    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function removeOfflineScan(id: string): Promise<void> {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(id)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}

export async function clearOfflineScans(userId: string): Promise<void> {
  const db = await openDatabase()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)
    const request = store.index('userId').getAllKeys(
      IDBKeyRange.only(userId),
    )

    request.onsuccess = () => {
      for (const key of request.result) {
        store.delete(key)
      }
    }

    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
    tx.onabort = () => reject(tx.error)
  })
}