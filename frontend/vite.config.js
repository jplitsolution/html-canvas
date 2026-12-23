import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const brandingDir = path.resolve(__dirname, '../branding')
const brandingConfigPath = path.join(brandingDir, 'brand.config.json')
const brandingAssetsDir = path.join(brandingDir, 'assets')

const VIRTUAL_BRAND_ID = 'virtual:brand-config'
const RESOLVED_VIRTUAL_BRAND_ID = '\0' + VIRTUAL_BRAND_ID

const DEFAULT_BRAND_CONFIG = {
  brand: {
    name: 'WAP Manager',
    shortName: 'WAP Manager',
    tagline: 'Campaign management platform',
    footerNote: 'Manage subscription funnels by country and operator',
    pageTitle: 'WAP Manager',
    logo: '/logos/platform-logo.png',
    favicon: '/logos/platform-logo.png',
    logoAlt: 'WAP Manager',
  },
  partner: {
    enabled: true,
    label: 'In partnership with',
    name: 'Zain',
    logo: '/logos/zain-logo.png',
    logoAlt: 'Zain',
  },
  colors: {
    light: {},
    editor: {},
  },
  typography: {},
  layout: {},
}

const MIME_TYPES = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.gif': 'image/gif',
}

function readBrandConfig() {
  try {
    if (!fs.existsSync(brandingConfigPath)) return DEFAULT_BRAND_CONFIG
    const raw = JSON.parse(fs.readFileSync(brandingConfigPath, 'utf-8'))
    return {
      ...DEFAULT_BRAND_CONFIG,
      ...raw,
      brand: { ...DEFAULT_BRAND_CONFIG.brand, ...raw.brand },
      partner: { ...DEFAULT_BRAND_CONFIG.partner, ...raw.partner },
      colors: {
        light: { ...DEFAULT_BRAND_CONFIG.colors.light, ...raw.colors?.light },
        editor: { ...DEFAULT_BRAND_CONFIG.colors.editor, ...raw.colors?.editor },
      },
      typography: { ...DEFAULT_BRAND_CONFIG.typography, ...raw.typography },
      layout: { ...DEFAULT_BRAND_CONFIG.layout, ...raw.layout },
    }
  } catch {
    return DEFAULT_BRAND_CONFIG
  }
}

function copyDirRecursive(src, dest) {
  if (!fs.existsSync(src)) return
  fs.mkdirSync(dest, { recursive: true })
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)
    if (entry.isDirectory()) {
      copyDirRecursive(srcPath, destPath)
    } else {
      fs.copyFileSync(srcPath, destPath)
    }
  }
}

function brandingPlugin() {
  let outDir = path.resolve(__dirname, 'dist')

  return {
    name: 'root-branding-plugin',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir)
    },
    resolveId(id) {
      if (id === VIRTUAL_BRAND_ID) return RESOLVED_VIRTUAL_BRAND_ID
      return null
    },
    load(id) {
      if (id === RESOLVED_VIRTUAL_BRAND_ID) {
        const cfg = readBrandConfig()
        return `export default ${JSON.stringify(cfg, null, 2)};`
      }
      return null
    },
    transformIndexHtml(html) {
      const cfg = readBrandConfig()
      const title = cfg.brand?.pageTitle || cfg.brand?.name || 'WAP Manager'
      const favicon = cfg.brand?.favicon || '/logos/platform-logo.png'
      const ext = path.extname(favicon).toLowerCase()
      const mimeType = MIME_TYPES[ext] || 'image/png'

      let updated = html.replace(
        /<title>[\s\S]*?<\/title>/i,
        `<title>${title}</title>`,
      )
      updated = updated.replace(
        /<link\s+rel=["']icon["'][^>]*>/i,
        `<link rel="icon" type="${mimeType}" href="${favicon}" />`,
      )
      return updated
    },
    configureServer(server) {
      if (fs.existsSync(brandingDir)) {
        server.watcher.add(brandingConfigPath)
        server.watcher.add(brandingAssetsDir)
      }

      server.watcher.on('change', (filePath) => {
        if (path.resolve(filePath) === brandingConfigPath) {
          const mod = server.moduleGraph.getModuleById(RESOLVED_VIRTUAL_BRAND_ID)
          if (mod) server.moduleGraph.invalidateModule(mod)
          server.ws.send({ type: 'full-reload' })
        }
      })

      server.middlewares.use('/branding', (req, res, next) => {
        const cleanUrl = (req.url || '/').split('?')[0]
        const safeRel = path.normalize(cleanUrl).replace(/^(\.\.[/\\])+/, '')
        const assetPath = path.join(brandingAssetsDir, safeRel)

        if (!assetPath.startsWith(brandingAssetsDir) || !fs.existsSync(assetPath)) {
          return next()
        }
        const stat = fs.statSync(assetPath)
        if (!stat.isFile()) return next()

        const ext = path.extname(assetPath).toLowerCase()
        res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream')
        res.setHeader('Cache-Control', 'no-cache')
        fs.createReadStream(assetPath).pipe(res)
      })
    },
    closeBundle() {
      copyDirRecursive(brandingAssetsDir, path.join(outDir, 'branding'))
    },
  }
}

export default defineConfig({
  plugins: [
    brandingPlugin(),
    react({
      jsxRuntime: 'automatic',
    }),
    tailwindcss(),
  ],
  server: {
    hmr: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
    },
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/react-dom') || id.includes('node_modules/react/')) return 'vendor'
          if (id.includes('node_modules/react-router')) return 'vendor'
          if (id.includes('grapesjs')) return 'grapesjs'
          if (id.includes('zustand')) return 'state'
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './tests/setup.js',
    exclude: ['**/node_modules/**', '**/dist/**', 'tests/e2e/**'],
  },
})
