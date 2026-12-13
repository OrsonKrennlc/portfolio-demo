import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { demo } from '../shared/pages.mjs'

export default defineConfig(demo({ react, color: '#10593f', port: 5173, home: true }))
