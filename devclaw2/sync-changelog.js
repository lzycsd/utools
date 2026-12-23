import { readFileSync, writeFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const changelogPath = resolve(__dirname, 'CHANGELOG.txt')
const outputPath = resolve(__dirname, 'src/utils/changelogData.js')

const CATEGORY_TYPE = {
  '新增': 'new',
  '改进': 'improve',
  '修复': 'fix'
}

function parseChangelog(text) {
  const days = []
  let currentDay = null
  let currentVersion = null
  let currentGroup = null

  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed) continue
    if (/^─+$/.test(trimmed)) continue

    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      currentDay = { date: trimmed, versions: [] }
      days.push(currentDay)
      currentVersion = null
      currentGroup = null
      continue
    }

    const versionMatch = trimmed.match(/^v(\d+\.\d+\.\d+)$/)
    if (versionMatch) {
      if (!currentDay) {
        currentDay = { date: '', versions: [] }
        days.push(currentDay)
      }
      currentVersion = { version: versionMatch[1], changes: [] }
      currentDay.versions.push(currentVersion)
      currentGroup = null
      continue
    }

    const categoryMatch = trimmed.match(/^【(新增|改进|修复)】$/)
    if (categoryMatch && currentVersion) {
      currentGroup = {
        category: categoryMatch[1],
        type: CATEGORY_TYPE[categoryMatch[1]],
        items: []
      }
      currentVersion.changes.push(currentGroup)
      continue
    }

    if (currentGroup) {
      if (trimmed.startsWith('- ')) {
        currentGroup.items.push(trimmed.slice(2).trim())
      } else if (currentGroup.items.length > 0) {
        currentGroup.items[currentGroup.items.length - 1] += '\n' + trimmed
      }
    }
  }

  return days
}

const changelog = parseChangelog(readFileSync(changelogPath, 'utf8'))
const content = [
  '// 此文件由 sync-changelog.js 依据 CHANGELOG.txt 自动生成，请勿手动修改',
  '// 修改更新日志请编辑 CHANGELOG.txt，然后执行 npm run build（prebuild 会自动同步）',
  '',
  `export const CHANGELOG = ${JSON.stringify(changelog, null, 2)}`,
  ''
].join('\n')

writeFileSync(outputPath, content, 'utf8')

const versionCount = changelog.reduce((count, day) => count + day.versions.length, 0)
console.log(`Synced in-app changelog: ${versionCount} versions from CHANGELOG.txt`)
