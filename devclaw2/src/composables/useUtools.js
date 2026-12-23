import { ref } from 'vue'

export function copyTextToClipboard(text) {
  if (typeof window !== 'undefined' && window.utools && typeof window.utools.copyText === 'function') {
    let ok = false
    try { ok = window.utools.copyText(text) } catch (e) { ok = false }
    return ok ? Promise.resolve() : Promise.reject(new Error('复制失败'))
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(text)
  }
  return Promise.reject(new Error('剪贴板不可用'))
}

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
