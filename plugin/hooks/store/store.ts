// Reading and writing the configuration in `$.store` (SPEC §5, D-37). The
// only code that writes the plugin's data (S-4 rule S4-3).
//
// `$.store` is shared by every open session (F-79), so a change is
// read-modify-write under one key with the version it was read at: if another
// session wrote in between, the write is refused and the change is made again
// on what that session wrote (F-86).

import type { StoredConfig } from '../../types'
import { parseConfig, type Change, type ConfigError, type Parsed } from './config'

/** All the store can ask of Claude Code: its own key-value storage. register.tsx makes it. */
export interface StoreHost {
  store: {
    get: (key: string) => Promise<unknown>
    getVersioned: (key: string) => Promise<{ value?: unknown; version: number }>
    /** Writes only if the key is still at `ifVersion` (F-86). */
    set: (key: string, value: unknown, condition: { ifVersion: number }) => Promise<{ isSet: boolean }>
  }
}

export const STORE_KEY = 'config'

/** Tries before giving up when other sessions keep writing. */
const ATTEMPTS = 5

/**
 * The most JSON a write may hold. Claude Code refuses a store over 4 MiB of
 * JSON text (types); the margin leaves room for the file's own wrapping. A
 * write over it would be refused on every try, so it is not tried (S-9 review).
 */
export const MAX_STORE_BYTES = 4 * 1024 * 1024 - 64 * 1024

export type StoreError =
  /** Written by a newer version of the plugin: not overwritten. */
  | 'newer-store'
  /** Other sessions kept writing, or the store's lock was never free. */
  | 'busy'
  /** The change would take the store past what Claude Code keeps: not written. */
  | 'store-full'

export type Loaded = Parsed & { version: number }

/**
 * The stored config, checked (parseConfig), for reading only: a plain read,
 * which takes no lock. An empty one when nothing is stored.
 */
export async function readConfig(host: StoreHost): Promise<Parsed> {
  return parseConfig(await host.store.get(STORE_KEY))
}

/**
 * The stored config with its version, to write back with `ifVersion`. A
 * versioned read may write, so it can reject on the store's lock (types).
 */
export async function loadConfig(host: StoreHost): Promise<Loaded> {
  const read = await host.store.getVersioned(STORE_KEY)

  return { ...parseConfig(read.value), version: read.version }
}

/**
 * Applies `change` to the stored config and writes the result, again on a
 * fresh read when another session wrote meanwhile. Answers the config as
 * written, or why nothing was written.
 */
export async function updateConfig(
  host: StoreHost,
  change: (config: StoredConfig) => Change,
): Promise<{ config: StoredConfig } | { error: ConfigError | StoreError }> {
  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    let loaded: Loaded
    try {
      loaded = await loadConfig(host)
    } catch {
      continue // the lock wasn't free in time: try again
    }
    if (loaded.isNewer) return { error: 'newer-store' }
    const result = change(loaded.config)
    if ('error' in result) return result
    if (new TextEncoder().encode(JSON.stringify(result.config)).length > MAX_STORE_BYTES) return { error: 'store-full' }
    try {
      const { isSet } = await host.store.set(STORE_KEY, result.config, { ifVersion: loaded.version })
      if (isSet) return result
    } catch {
      // the lock wasn't free in time: nothing was written, try again
    }
  }

  return { error: 'busy' }
}
