import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { demo } from '../shared/pages.mjs'
import sharp from 'sharp'

export default defineConfig(demo({ react, color: '#6742d3', port: 5174, sharp }))
