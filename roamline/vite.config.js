import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { demo } from '../shared/pages.mjs'
import sharp from 'sharp'

export default defineConfig(
  demo({ react, color: '#31535d', port: 5176, iconFile: 'icon.svg', sharp, maps: ['src/streets.json'] }),
)
