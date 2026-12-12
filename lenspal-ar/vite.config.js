import { readFileSync, copyFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  plugins: [
    react(),
    viteSingleFile(),
    {
      name: 'include-third-party-notices',
      writeBundle() {
        copyFileSync('dist/index.html', 'index.html')
      },
      transformIndexHtml(html) {
        const notes = readFileSync('THIRD-PARTY-NOTICES.txt', 'utf8')
        return html.replace('</html>', () => '<!--\n' + notes.replaceAll('-->', '-- >') + '\n-->\n</html>')
      },
    },
  ],
  root: 'src',
  server: { host: '127.0.0.1', port: 5174 },
  build: { outDir: '../dist', emptyOutDir: true, reportCompressedSize: false },
})
