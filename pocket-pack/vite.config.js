import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
export default defineConfig({
  plugins: [react(), viteSingleFile(), {
    name: 'include-third-party-notices',
    transformIndexHtml(html) {
      const notes = readFileSync('THIRD-PARTY-NOTICES.txt', 'utf8')
      return html.replace('</html>', () => '<!--\n' + notes.replaceAll('-->', '-- >') + '\n-->\n</html>')
    },
  }],
  server: { host: '127.0.0.1' },
  build: { reportCompressedSize: false },
})
