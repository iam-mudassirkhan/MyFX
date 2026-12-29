import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { copyFile, mkdir } from 'node:fs/promises'
import { resolve } from 'node:path'
import { allLessonIds } from './src/data/academyCourse.ts'
import { legalDocuments } from './src/data/legalDocuments.ts'
import { roleLanding, signInPath } from './src/dashboard/routes.ts'

let outputDirectory = resolve('dist')

export default defineConfig({
  server: { watch: { ignored: ['**/.tools/**'] } },
  define: {
    'import.meta.env.FOXNANCE_DEPLOYMENT_ENV': JSON.stringify(
      process.env.VERCEL_ENV || (process.env.VERCEL === '1' ? 'unknown-hosted' : 'local'),
    ),
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'public-route-entries',
      apply: 'build',
      configResolved(config) {
        outputDirectory = resolve(config.root, config.build.outDir)
      },
      async closeBundle() {
        for (const route of [signInPath, ...Object.values(roleLanding)]) {
          const directory = resolve(outputDirectory, route.slice(1))
          await mkdir(directory, { recursive: true })
          await copyFile(resolve(outputDirectory, 'index.html'), resolve(directory, 'index.html'))
        }
        for (const route of ['platforms/webtrader', 'ib-partnerships', 'academy', 'academy/trading-basics', 'academy/quiz', ...allLessonIds.map((id) => 'academy/' + id), 'tools', 'tools/trading-calculators', 'tools/economic-calendar', 'tools/market-news-and-analysis', 'company/about-us', 'company/contact-us', 'company/help-center', 'company/legal-documents', ...legalDocuments.map((document) => 'company/legal-documents/' + document.slug)]) {
          const directory = resolve(outputDirectory, route)
          await mkdir(directory, { recursive: true })
          await copyFile(resolve(outputDirectory, 'index.html'), resolve(directory, 'index.html'))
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
