import { createHash } from 'node:crypto'
import { join, relative } from 'node:path'
import { copyFile, readdir, readFile, writeFile } from 'node:fs/promises'

// Only cache files that belong to this game. A Cast device loads its own
// receiver and SDK independently of the phone's offline cache.
const dir = process.argv[2] ?? 'dist'
// Old service workers cache play.html and disregard query strings. Keep a
// network entry for new invitations, including devices with that old cache.
const player = await readFile(join(dir, 'play.html'), 'utf8')
const edition = createHash('sha256').update(player).update(await readFile(join(dir, 'display.css'))).digest('hex').slice(0, 16)
const child = player.replace('<html ', '<html data-player-build="' + edition + '" ')
await writeFile(join(dir, 'play.html'), child)
await writeFile(join(dir, 'join.html'), child)
await writeFile(join(dir, 'player-version.txt'), edition)
// Older workers serve the cached game even with a query string. Keep one
// online entry that can run the current updater within the same app scope.
await copyFile(join(dir, 'index.html'), join(dir, 'update.html'))
const files = (await readdir(dir, { recursive: true, withFileTypes: true }))
  .filter(entry => entry.isFile())
  .map(entry => relative(dir, join(entry.parentPath, entry.name)).replaceAll('\\', '/'))
  .filter(path => !['sw.js', 'join.html', 'update.html', 'receiver.html', 'receiver.js'].includes(path) && !path.endsWith('.txt'))
  .sort()
const source = await readFile('scripts/worker.js', 'utf8')
const hash = createHash('sha256').update(source)
for (const path of files) hash.update(path).update(await readFile(join(dir, path)))
const version = hash.digest('hex').slice(0, 16)
await writeFile(join(dir, 'sw.js'),
  'const files = ' + JSON.stringify(files) + '\nconst version = "' + version + '"\n' + source)
