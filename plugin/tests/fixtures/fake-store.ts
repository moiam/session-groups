// A stand-in `$` with only `store`, for unit tests of hooks/store/. It keeps
// the engine's rules as F-86 records them: one version counter for the whole
// store, a missing key read as `{ version: 0 }`, a write with a stale
// `ifVersion` refused with nothing written. Values are copied through JSON,
// as the engine stores them (F-79).

import type { EngineInterface } from 'claude-code'

export interface FakeStore {
  $: EngineInterface
  /** What is stored now. */
  data: Map<string, unknown>
  /** Every write that landed, in order. */
  writes: Array<{ key: string; value: unknown }>
  /** Runs once before each `set` lands, to play another session writing first. */
  beforeSet?: () => void
  /** `set` calls to reject, as when the store's lock isn't free in time. */
  failSets: number
  /** Versioned `get` calls to reject: a versioned read may write, so it can meet the lock (types). */
  failVersionedGets: number
}

export function fakeStore(entries: Readonly<Record<string, unknown>> = {}): FakeStore {
  let counter = 0
  const versions = new Map<string, number>()
  const data = new Map<string, unknown>()
  const copy = (v: unknown): unknown => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)))
  const put = (key: string, value: unknown) => {
    counter += 1
    data.set(key, copy(value))
    versions.set(key, counter)
  }
  for (const [k, v] of Object.entries(entries)) put(k, v)

  const store: FakeStore = { $: undefined as unknown as EngineInterface, data, writes: [], failSets: 0, failVersionedGets: 0 }
  const fake = {
    store: {
      get: async (key: string, options?: { isVersioned: true }) => {
        const value = copy(data.get(key))
        if (!options?.isVersioned) return value
        if (store.failVersionedGets > 0) {
          store.failVersionedGets -= 1
          throw new Error('store lock not free in time')
        }
        const version = versions.get(key) ?? 0

        return data.has(key) ? { value, version } : { version }
      },
      set: async (key: string, value: unknown, options?: { ifVersion: number }) => {
        if (store.failSets > 0) {
          store.failSets -= 1
          throw new Error('ELOCKED: the store is locked')
        }
        store.beforeSet?.()
        if (options !== undefined && (versions.get(key) ?? 0) !== options.ifVersion) return { isSet: false, version: versions.get(key) ?? 0 }
        put(key, value)
        store.writes.push({ key, value: copy(value) })

        return options === undefined ? undefined : { isSet: true, version: counter }
      },
    },
  }
  store.$ = fake as unknown as EngineInterface

  return store
}
