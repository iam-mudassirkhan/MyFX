import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { copyFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'webtrader-static-entry',
      apply: 'build',
      async closeBundle() {
        const directory = resolve('dist/platforms/webtrader')
        await mkdir(directory, { recursive: true })
        await copyFile(resolve('dist/index.html'), resolve(directory, 'index.html'))
      },
    },
    {
      name: 'deployment-revision',
      apply: 'build',
      transformIndexHtml(html) {
        const sha = process.env.VERCEL_GIT_COMMIT_SHA
        if (!sha || !/^[a-f0-9]{40}$/.test(sha)) return html
        return html.replace('</head>', '<meta name="revision" content="' + sha + '" /></head>')
      },
    },
  ],
})
