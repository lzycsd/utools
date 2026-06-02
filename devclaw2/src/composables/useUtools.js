import { ref } from 'vue'

export function useUtools() {
  const isUtools = typeof window.utools !== 'undefined'

  function dbGet(key) {
    if (isUtools && window.utools.dbStorage) {
      const saved = window.utools.dbStorage.getItem(key)
      if (saved === null || saved === undefined) return null
      if (typeof saved === 'string') {
        try { return JSON.parse(saved) } catch (e) { return null }
      }
      return saved
    }
    const saved = localStorage.getItem(key)
    if (saved) {
      try { return JSON.parse(saved) } catch (e) { return null }
    }
    return null
  }

  function dbPut(key, data) {
    if (isUtools && window.utools.dbStorage) {
      window.utools.dbStorage.setItem(key, JSON.stringify(data))
    } else {
      localStorage.setItem(key, JSON.stringify(data))
    }
  }

  function dbRemove(key) {
    if (isUtools && window.utools.dbStorage) {
      window.utools.dbStorage.removeItem(key)
    } else {
      localStorage.removeItem(key)
    }
  }

  return { isUtools, dbGet, dbPut, dbRemove }
}
