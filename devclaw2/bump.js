import { readFileSync, writeFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const rootDir = __dirname

const type = process.argv[2]
if (!['patch', 'minor', 'major'].includes(type)) {
  console.error('Usage: node bump.js <patch|minor|major>')
  console.error('  patch  - 1.1.1 -> 1.1.2  (bug fixes)')
  console.error('  minor  - 1.1.1 -> 1.2.0  (new features)')
  console.error('  major  - 1.1.1 -> 2.0.0  (breaking changes)')
  process.exit(1)
}

const pkgPath = resolve(rootDir, 'package.json')
const pluginPath = resolve(rootDir, 'plugin.json')

const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
const plugin = JSON.parse(readFileSync(pluginPath, 'utf8'))

const parts = pkg.version.split('.').map(Number)
if (parts.length !== 3 || parts.some(isNaN)) {
  console.error('Invalid version format:', pkg.version)
  process.exit(1)
}

let [major, minor, patch] = parts
if (type === 'patch') patch++
else if (type === 'minor') { minor++; patch = 0 }
else if (type === 'major') { major++; minor = 0; patch = 0 }

const newVersion = `${major}.${minor}.${patch}`

pkg.version = newVersion
plugin.version = newVersion

writeFileSync(pkgPath, JSON.stringify(pkg, null, 2) + '\n', 'utf8')
writeFileSync(pluginPath, JSON.stringify(plugin, null, 2) + '\n', 'utf8')

console.log(`Version bumped: ${pkg.version} -> ${newVersion}`)
console.log('Updated: package.json, plugin.json')
console.log('Next step: update CHANGELOG.txt, then run npm run build (prebuild auto-syncs in-app changelog)')
