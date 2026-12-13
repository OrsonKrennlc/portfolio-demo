import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { demo } from '../shared/pages.mjs'
import sharp from 'sharp'

export default defineConfig(
  demo({
    react,
    color: '#2456d5',
    port: 5175,
    sharp,
    maps: ['src/assets/bay.json', 'src/assets/atlas.json'],
  }),
)
