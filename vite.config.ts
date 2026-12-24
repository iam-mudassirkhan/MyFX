import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { copyFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { allLessonIds } from './src/data/academyCourse.ts'
import { legalDocuments } from './src/data/legalDocuments.ts'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'public-route-entries',
      apply: 'build',
      async closeBundle() {
        for (const route of ['platforms/webtrader', 'ib-partnerships', 'academy', 'academy/trading-basics', 'academy/quiz', ...allLessonIds.map((id) => 'academy/' + id), 'tools', 'tools/trading-calculators', 'tools/economic-calendar', 'tools/market-news-and-analysis', 'company/about-us', 'company/contact-us', 'company/help-center', 'company/legal-documents', ...legalDocuments.map((document) => 'company/legal-documents/' + document.slug)]) {
          const directory = resolve('dist', route)
          await mkdir(directory, { recursive: true })
          await copyFile(resolve('dist/index.html'), resolve(directory, 'index.html'))
        }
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
