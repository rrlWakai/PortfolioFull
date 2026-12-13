import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import React from 'react'
import { renderToString } from 'react-dom/server'
import { createServer } from 'vite'

const root = process.cwd()
const dist = path.resolve(root, 'dist')
const server = await createServer({
  configFile: path.resolve(root, 'vite.config.ts'),
  server: { middlewareMode: true },
  appType: 'custom',
  logLevel: 'error',
})

function escapeHtml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
}

function replaceHeadValue(html, key, tag) {
  const expression = new RegExp(`<[^>]+data-seo="${key}"[^>]*>`, 'i')
  if (!expression.test(html)) throw new Error(`Missing SEO head tag: ${key}`)
  return html.replace(expression, tag)
}

try {
  const [{ default: App }, { INDEXABLE_ROUTES, SITE_URL, getStructuredData }] =
    await Promise.all([
      server.ssrLoadModule('/src/App.tsx'),
      server.ssrLoadModule('/src/data/seo.ts'),
    ])
  const template = await readFile(path.join(dist, 'index.html'), 'utf8')
  const assets = await readdir(path.join(dist, 'assets'))
  const getAsset = (name) => {
    const asset = assets.find((file) => file.startsWith(`${name}-`) && file.endsWith('.png'))
    if (!asset) throw new Error(`Could not find the built ${name} image.`)
    return asset
  }
  const portrait = getAsset('hero-portrait')
  const imageUrl = `${SITE_URL}/assets/${portrait}`
  const localImages = {
    background_dark: getAsset('background_dark'),
    background_light: getAsset('background_light'),
    'hero-portrait': portrait,
  }

  for (const route of INDEXABLE_ROUTES) {
    const html = renderToString(React.createElement(App, { initialPath: route.path }))
    const canonicalUrl = `${SITE_URL}${route.path === '/' ? '/' : route.path}`
    let page = template.replace('<!--app-html-->', html)
    for (const [name, asset] of Object.entries(localImages)) {
      page = page.replaceAll(
        `/src/assets/images/${name}.png`,
        `/assets/${asset}`,
      )
    }
    if (page.includes('/src/assets/images/')) {
      throw new Error(`Unresolved local image path in prerendered route ${route.path}.`)
    }
    page = page.replace(
      /<title data-seo="title">[\s\S]*?<\/title>/i,
      `<title data-seo="title">${escapeHtml(route.title)}</title>`,
    )
    page = replaceHeadValue(
      page,
      'description',
      `<meta data-seo="description" name="description" content="${escapeHtml(route.description)}" />`,
    )
    page = replaceHeadValue(
      page,
      'canonical',
      `<link data-seo="canonical" rel="canonical" href="${canonicalUrl}" />`,
    )
    page = replaceHeadValue(
      page,
      'og-type',
      '<meta data-seo="og-type" property="og:type" content="website" />',
    )
    page = replaceHeadValue(
      page,
      'og-title',
      `<meta data-seo="og-title" property="og:title" content="${escapeHtml(route.title)}" />`,
    )
    page = replaceHeadValue(
      page,
      'og-description',
      `<meta data-seo="og-description" property="og:description" content="${escapeHtml(route.description)}" />`,
    )
    page = replaceHeadValue(
      page,
      'og-url',
      `<meta data-seo="og-url" property="og:url" content="${canonicalUrl}" />`,
    )
    page = replaceHeadValue(
      page,
      'og-image',
      `<meta data-seo="og-image" property="og:image" content="${imageUrl}" />`,
    )
    page = replaceHeadValue(
      page,
      'og-image-alt',
      '<meta data-seo="og-image-alt" property="og:image:alt" content="Portrait of Rhen-Rhen Lumbo, freelance full-stack web developer in the Philippines" />',
    )
    page = replaceHeadValue(
      page,
      'twitter-card',
      '<meta data-seo="twitter-card" name="twitter:card" content="summary_large_image" />',
    )
    page = replaceHeadValue(
      page,
      'twitter-title',
      `<meta data-seo="twitter-title" name="twitter:title" content="${escapeHtml(route.title)}" />`,
    )
    page = replaceHeadValue(
      page,
      'twitter-description',
      `<meta data-seo="twitter-description" name="twitter:description" content="${escapeHtml(route.description)}" />`,
    )
    const structuredData = JSON.stringify(getStructuredData(route.path)).replace(
      /<\/script/gi,
      '<\\/script',
    )
    page = page.replace(
      '<script id="site-structured-data" type="application/ld+json"></script>',
      `<script id="site-structured-data" type="application/ld+json">${structuredData}</script>`,
    )
    if (page.includes('<!--app-html-->')) {
      throw new Error(`Static content was not rendered for ${route.path}.`)
    }

    const outputPath =
      route.path === '/'
        ? path.join(dist, 'index.html')
        : path.join(dist, route.path.slice(1), 'index.html')
    await mkdir(path.dirname(outputPath), { recursive: true })
    await writeFile(outputPath, page)
  }

  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...INDEXABLE_ROUTES.map(
      (route) =>
        `  <url><loc>${SITE_URL}${route.path === '/' ? '/' : route.path}</loc></url>`,
    ),
    '</urlset>',
    '',
  ].join('\n')
  await writeFile(path.join(dist, 'sitemap.xml'), sitemap)
} finally {
  await server.close()
}
