import { ref } from 'vue'

export function useUtools() {
  const isUtools = typeof window.utools !== 'undefined'

  function dbGet(key) {
    if (isUtools && window.utools.dbStorage) {
      return window.utools.dbStorage.getItem(key)
    }
    const saved = localStorage.getItem(key)
    if (saved) {
      try { return JSON.parse(saved) } catch (e) { return null }
    }
    return null
  }

  function dbPut(key, data) {
    if (isUtools && window.utools.dbStorage) {
      window.utools.dbStorage.setItem(key, data)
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
