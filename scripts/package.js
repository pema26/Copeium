import { readdir, readFile, mkdir, writeFile } from 'node:fs/promises'
import { join, relative, sep } from 'node:path'
import { zipSync } from 'fflate'

const files = {}
async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) await collect(path)
    else
      files[relative('dist', path).split(sep).join('/')] = await readFile(path)
  }
}
await collect('dist')
const { version } = JSON.parse(files['manifest.json'].toString())
await mkdir('release', { recursive: true })
const output = 'release/copeium-' + version + '.zip'
await writeFile(output, zipSync(files))
console.log(output)
