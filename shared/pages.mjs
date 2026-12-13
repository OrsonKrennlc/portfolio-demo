import { readFileSync, writeFileSync } from 'node:fs'
import { basename, resolve } from 'node:path'

// All URLs, including those emitted inside chunks, must work under a Pages project prefix.
export function demo({ react, port, color, iconFile = 'favicon.svg', sharp, maps = [], home = false }) {
  return {
    root: 'src',
    base: './',
    resolve: { dedupe: ['react', 'react-dom'] },
    server: { host: '127.0.0.1', port, fs: { allow: [resolve('.'), resolve('../shared')] } },
    build: {
      outDir: '../dist',
      emptyOutDir: true,
      rolldownOptions: { output: { chunkFileNames: 'assets/chunk-[name]-[hash].js' } },
    },
    plugins: [
      react(),
      sharp && photos(sharp),
      maps.length > 0 && mapTiles(maps),
      {
        name: 'pages-entry',
        apply: 'build',
        transformIndexHtml(html, { bundle }) {
          const icon = readFileSync('src/' + iconFile, 'utf8')
          const name = html.match(/<title>(.*?) ·/)[1]
          const theme = html.match(/name="theme-color" content="([^"]+)"/)[1]
          const loading = readFileSync(new URL('./launch.html', import.meta.url), 'utf8')
            .replace('{{icon}}', icon)
            .replace('{{name}}', name)
          const css = readFileSync(new URL('./launch.css', import.meta.url), 'utf8')
            .replace('{{background}}', theme)
            .replace('{{color}}', color)
          const symbols = Object.keys(bundle).find((file) => file.startsWith('assets/symbols-'))
          const preload = symbols
            ? '<link rel="preload" href="./' + symbols + '" as="font" type="font/woff2" crossorigin>'
            : ''
          html = html
            .replace('<div id="root"></div>', '<div id="root">' + loading + '</div>')
            .replace('</head>', preload + '<style>' + css + '</style></head>')
            .replace(
              '</body>',
              `<script>
              const entry = document.querySelector('script[type="module"]')
              entry.addEventListener('error', () => {
                const launch = document.getElementById('launch')
                if (!launch) return
                launch.querySelector('span').remove()
                launch.querySelector('a').hidden = false
              })
            </script></body>`,
            )

          const notes = readFileSync('THIRD-PARTY-NOTICES.txt', 'utf8').replaceAll('-->', '-- >')
          return html.replace('</html>', () => '<!--\n' + notes + '\n-->\n</html>')
        },
        writeBundle() {
          const html = readFileSync('dist/index.html', 'utf8')
          writeFileSync('index.html', html.replaceAll('./assets/', './dist/assets/'))
          if (home) writeFileSync('../index.html', html.replaceAll('./assets/', './pocket-pack/dist/assets/'))
        },
      },
    ],
  }
}

function photos(sharp) {
  let build
  return {
    name: 'web-photos',
    enforce: 'pre',
    configResolved(config) {
      build = config.command === 'build'
    },
    async load(id) {
      const thumb = id.endsWith('?thumb')
      if (!thumb && !id.endsWith('?photo')) return
      const file = id.split('?')[0]
      const name = basename(file).split('.')[0]
      const size = thumb
        ? 256
        : name === 'jerry'
          ? 240
          : file.endsWith('.png') && !name.startsWith('d33eb')
            ? 1024
            : 1600
      this.addWatchFile(file)
      const source = await sharp(file)
        .rotate()
        .resize(size, size, { fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer()
      if (!build) return "export default 'data:image/webp;base64," + source.toString('base64') + "'"
      const ref = this.emitFile({ type: 'asset', name: name + (thumb ? '-thumb' : '') + '.webp', source })
      return 'export default import.meta.ROLLUP_FILE_URL_' + ref
    },
  }
}

// Keep the original map data intact. Only tile coordinates and import functions
// belong to the initial bundle. Each tile can be cached independently.
function mapTiles(files) {
  const layers = new Map()
  return {
    name: 'map-tiles',
    resolveId(id) {
      if (id === 'virtual:tiles' || id.startsWith('virtual:tile-')) return '\0' + id
    },
    load(id) {
      if (id === '\0virtual:tiles') {
        const index = []
        for (const file of files) {
          this.addWatchFile(resolve(file))
          for (const [x, y, data] of JSON.parse(readFileSync(file, 'utf8'))) {
            const key = 'virtual:tile-' + x + '-' + y
            layers.set('\0' + key, data)
            index.push('[' + x + ',' + y + ',()=>import("' + key + '")]')
          }
        }
        return 'export default [' + index.join(',') + ']'
      }
      if (layers.has(id)) return 'export default ' + JSON.stringify(layers.get(id))
    },
  }
}
