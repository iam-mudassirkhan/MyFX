import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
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
