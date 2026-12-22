import { build } from 'vite'
import { readFile, writeFile } from 'node:fs/promises'

await build({
  build: { rollupOptions: { input: ['popup.html', 'settings.html', 'demo.html'] } },
})
for (const [name, entry] of Object.entries({
  content: 'src/content/index.js',
  worker: 'src/storage/worker.js',
})) {
  await build({
    publicDir: false,
    build: {
      emptyOutDir: false,
      lib: {
        entry,
        formats: ['iife'],
        name: 'Copeium',
        fileName: () => name + '.js',
      },
    },
  })
}
const notices = await Promise.all(
  ['react', 'react-dom', 'scheduler'].map(async (name) =>
    name + '\n' + await readFile('node_modules/' + name + '/LICENSE', 'utf8'),
  ),
)
await writeFile('dist/THIRD-PARTY-NOTICES.txt', notices.join('\n\n'))
