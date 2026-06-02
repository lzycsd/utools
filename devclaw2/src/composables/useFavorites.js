import { reactive } from 'vue'
import { useUtools } from './useUtools'

const favoritesData = reactive({
  folders: [{ id: 'default', name: '默认收藏夹', items: [] }],
  ungrouped: [],
  customNames: {}
})

export function useFavorites() {
  const { dbGet, dbPut } = useUtools()

  function loadFavorites() {
    const data = dbGet('devClawFavorites')
    if (data) {
      favoritesData.folders = data.folders || [{ id: 'default', name: '默认收藏夹', items: [] }]
      favoritesData.ungrouped = data.ungrouped || []
      favoritesData.customNames = data.customNames || {}
    }
  }

  function saveFavorites() {
    dbPut('devClawFavorites', JSON.parse(JSON.stringify({
      folders: favoritesData.folders,
      ungrouped: favoritesData.ungrouped,
      customNames: favoritesData.customNames
    })))
  }

  function isFavorited(itemId) {
    for (const folder of favoritesData.folders) {
      if (folder.items.includes(itemId)) return true
    }
    return favoritesData.ungrouped.includes(itemId)
  }

  function addFavorite(itemId, folderId, customName) {
    if (isFavorited(itemId)) return
    if (customName?.trim()) {
      favoritesData.customNames[itemId] = customName.trim()
    }
    if (folderId === 'ungrouped') {
      favoritesData.ungrouped.push(itemId)
    } else {
      const folder = favoritesData.folders.find(f => f.id === folderId)
      if (folder) folder.items.push(itemId)
    }
    saveFavorites()
  }

  function removeFavorite(itemId) {
    for (const folder of favoritesData.folders) {
      const idx = folder.items.indexOf(itemId)
      if (idx !== -1) {
        folder.items.splice(idx, 1)
        delete favoritesData.customNames[itemId]
        saveFavorites()
        return
      }
    }
    const uIdx = favoritesData.ungrouped.indexOf(itemId)
    if (uIdx !== -1) {
      favoritesData.ungrouped.splice(uIdx, 1)
      delete favoritesData.customNames[itemId]
      saveFavorites()
    }
  }

  function addFavoriteFolder(name) {
    const id = 'folder_' + Date.now()
    favoritesData.folders.push({ id, name, items: [] })
    saveFavorites()
    return id
  }

  function renameFavoriteFolder(folderId, newName) {
    const folder = favoritesData.folders.find(f => f.id === folderId)
    if (folder) {
      folder.name = newName
      saveFavorites()
    }
  }

  function deleteFavoriteFolder(folderId) {
    const folder = favoritesData.folders.find(f => f.id === folderId)
    if (folder && folder.items.length > 0) {
      favoritesData.ungrouped = favoritesData.ungrouped.concat(folder.items)
    }
    favoritesData.folders = favoritesData.folders.filter(f => f.id !== folderId)
    saveFavorites()
  }

  function moveFavoriteFolderUp(folderId) {
    const idx = favoritesData.folders.findIndex(f => f.id === folderId)
    if (idx <= 0) return
    const temp = favoritesData.folders[idx]
    favoritesData.folders[idx] = favoritesData.folders[idx - 1]
    favoritesData.folders[idx - 1] = temp
    saveFavorites()
  }

  function moveFavoriteFolderDown(folderId) {
    const idx = favoritesData.folders.findIndex(f => f.id === folderId)
    if (idx === -1 || idx >= favoritesData.folders.length - 1) return
    const temp = favoritesData.folders[idx]
    favoritesData.folders[idx] = favoritesData.folders[idx + 1]
    favoritesData.folders[idx + 1] = temp
    saveFavorites()
  }

  function moveFavoriteItem(srcItemId, srcFolderId, srcIndex, targetFolderId, targetIndex) {
    let srcItems
    if (srcFolderId === 'ungrouped') {
      srcItems = favoritesData.ungrouped
    } else {
      const folder = favoritesData.folders.find(f => f.id === srcFolderId)
      srcItems = folder ? folder.items : null
    }
    if (!srcItems) return

    srcItems.splice(srcIndex, 1)

    if (srcFolderId === targetFolderId) {
      const newIdx = targetIndex > srcIndex ? targetIndex - 1 : targetIndex
      srcItems.splice(newIdx, 0, srcItemId)
    } else {
      let targetItems
      if (targetFolderId === 'ungrouped') {
        targetItems = favoritesData.ungrouped
      } else {
        const folder = favoritesData.folders.find(f => f.id === targetFolderId)
        targetItems = folder ? folder.items : null
      }
      if (targetItems) targetItems.splice(targetIndex, 0, srcItemId)
    }
    saveFavorites()
  }

  function renameFavoriteItem(itemId, newName) {
    if (newName?.trim()) {
      favoritesData.customNames[itemId] = newName.trim()
    } else {
      delete favoritesData.customNames[itemId]
    }
    saveFavorites()
  }

  function moveFavoriteItemUp(itemId, folderId) {
    const items = folderId === 'ungrouped' ? favoritesData.ungrouped : favoritesData.folders.find(f => f.id === folderId)?.items
    if (!items) return
    const idx = items.indexOf(itemId)
    if (idx <= 0) return
    const temp = items[idx]
    items[idx] = items[idx - 1]
    items[idx - 1] = temp
    saveFavorites()
  }

  function moveFavoriteItemDown(itemId, folderId) {
    const items = folderId === 'ungrouped' ? favoritesData.ungrouped : favoritesData.folders.find(f => f.id === folderId)?.items
    if (!items) return
    const idx = items.indexOf(itemId)
    if (idx === -1 || idx >= items.length - 1) return
    const temp = items[idx]
    items[idx] = items[idx + 1]
    items[idx + 1] = temp
    saveFavorites()
  }

  return {
    favoritesData,
    loadFavorites,
    saveFavorites,
    isFavorited,
    addFavorite,
    removeFavorite,
    addFavoriteFolder,
    renameFavoriteFolder,
    deleteFavoriteFolder,
    moveFavoriteFolderUp,
    moveFavoriteFolderDown,
    moveFavoriteItem,
    renameFavoriteItem,
    moveFavoriteItemUp,
    moveFavoriteItemDown
  }
}
