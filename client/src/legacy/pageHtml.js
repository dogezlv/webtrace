/** Ported helpers from bolt.diy page-trace / clean-generated-html. */

export function cleanGeneratedHtml(content) {
  if (!content || typeof content !== 'string') return ''
  const start = content.search(/<!DOCTYPE html>|<html[\s>]/i)
  if (start < 0) return content.trim()
  const documentHtml = content.slice(start)
  const end = documentHtml.toLowerCase().indexOf('</html>')
  if (end < 0) return content.trim()
  return documentHtml.slice(0, end + '</html>'.length).trim()
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

function withStyle(html, name, css) {
  const tag = `<style data-trace="${name}">${css}</style>`
  const pattern = new RegExp(`<style data-trace="${name}">[\\s\\S]*?<\\/style>`, 'i')
  if (pattern.test(html)) return html.replace(pattern, tag)
  if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${tag}</head>`)
  return `${tag}${html}`
}

/** Known web palette styles used for free CSS overlays (no LLM). */
export const PAGE_STYLE_VALUES = {
  Color: {
    Verde: '#1f6b45',
    Rosa: '#c45c7a',
    Azul: '#2457a6',
    'Tinta nocturna': '#12161c',
    'Papel cálido': '#f3ecdf',
    Arcilla: '#e7b49a',
  },
  Composición: {
    Dividido: 'split',
    Tarjetas: 'cards',
    Editorial: 'editorial',
  },
  Voz: {
    Directa: 'direct',
    Quieta: 'quiet',
  },
}

export const WEB_PALETTE_SEED = [
  {
    name: 'Color',
    color: '#000',
    tags: Object.keys(PAGE_STYLE_VALUES.Color).map((tag) => ({ tag })),
  },
  {
    name: 'Composición',
    color: '#000',
    tags: Object.keys(PAGE_STYLE_VALUES.Composición).map((tag) => ({ tag })),
  },
  {
    name: 'Voz',
    color: '#000',
    tags: Object.keys(PAGE_STYLE_VALUES.Voz).map((tag) => ({ tag })),
  },
]

export function styleFromTag(propName, tag) {
  const category = String(propName || '').trim()
  const label = String(tag || '').trim()
  const table = PAGE_STYLE_VALUES[category]
  if (!table || !(label in table)) return null
  return { category, label, value: table[label] }
}

export function applyPageStyle(html, style) {
  if (!html || !style) return html || ''
  let next = html

  if (style.category === 'Color') {
    const dark =
      style.value === '#12161c' || style.value === '#1f6b45' || style.value === '#7a3048'
    next = withStyle(
      next,
      'color',
      `body{background:${style.value} !important;color:${dark ? '#f7f4ee' : '#1c1916'} !important;}`,
    )
  }

  if (style.category === 'Composición') {
    const css =
      style.value === 'split'
        ? 'body{display:grid !important;grid-template-columns:1fr 1fr;gap:24px;align-items:center;padding:24px;}'
        : style.value === 'cards'
          ? 'body{display:grid !important;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:16px;padding:24px;} body > *{background:rgba(255,255,255,.72);border-radius:16px;padding:16px;}'
          : 'body{display:block !important;max-width:760px;margin:0 auto;padding:32px 24px;}'
    next = withStyle(next, 'layout', css)
  }

  if (style.category === 'Voz') {
    const css =
      style.value === 'direct'
        ? 'body{font-family:Arial,sans-serif !important;} h1{font-weight:800 !important;letter-spacing:-.03em;text-transform:uppercase;}'
        : 'body{font-family:Georgia,serif !important;} h1{font-weight:500 !important;letter-spacing:.01em;text-transform:none;}'
    next = withStyle(next, 'voice', css)
  }

  return next
}

export function previewDocument(html) {
  let doc = typeof html === 'string' ? html : ''
  const start = doc.search(/<!DOCTYPE html>|<html[\s>]/i)
  const end = doc.toLowerCase().indexOf('</html>')
  if (start >= 0 && end > start) {
    doc = doc.slice(start, end + '</html>'.length)
  }

  doc = doc.replace(/<script\b[^>]*\bsrc=["']\/[^"']*["'][^>]*>\s*<\/script>/gi, '')

  if (!doc.trim()) {
    doc = `<!DOCTYPE html><html lang="es"><body><pre>${escapeHtml(String(html || ''))}</pre></body></html>`
  }

  const guard =
    '<script>document.addEventListener("click",function(event){var node=event.target;var link=node&&node.closest?node.closest("a"):null;if(link){event.preventDefault();}},true);</script>'

  if (/<\/body>/i.test(doc)) {
    doc = doc.replace(/<\/body>/i, `${guard}</body>`)
  } else {
    doc += guard
  }

  return doc
}

export function pagePromptFromAttributes(propsAltered, descriptors) {
  const props = String(propsAltered || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  const values = String(descriptors || '')
    .split(',')
    .map((s) => s.trim())
  if (props.length === 0) {
    return `Apply only this change: ${descriptors}. Keep structure and copy otherwise. Return one complete HTML document.`
  }
  const parts = props.map((prop, i) => {
    const value = values[i] || values[0] || ''
    return `${prop}=${value}`
  })
  return `Apply only these attribute changes: ${parts.join('; ')}. Preserve layout, sections, and wording unless a change requires otherwise. Return one complete HTML document.`
}

/** Zero-token starter page used when adding a blank node. */
export const STARTER_PAGE_HTML = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Nueva página</title>
  <style>
    :root { color-scheme: light; --ink:#1c1916; --muted:#6b645c; --bg:#f7f4ee; --accent:#2457a6; }
    * { box-sizing: border-box; }
    body { margin:0; font-family: Georgia, serif; color:var(--ink); background:var(--bg); }
    header, main, footer { width:min(920px, 92vw); margin:0 auto; }
    header { padding:48px 0 24px; display:flex; justify-content:space-between; align-items:center; }
    nav { display:flex; gap:16px; color:var(--muted); font-size:14px; }
    .hero { padding:48px 0 72px; display:grid; gap:20px; }
    h1 { font-size:clamp(2rem, 5vw, 3.4rem); line-height:1.05; margin:0; letter-spacing:-.02em; }
    p { margin:0; color:var(--muted); font-size:1.05rem; max-width:36ch; }
    .cta { display:inline-block; margin-top:8px; padding:12px 18px; background:var(--accent); color:#fff; text-decoration:none; border-radius:999px; font-family:Arial,sans-serif; font-size:14px; }
    .grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:16px; padding-bottom:64px; }
    .card { background:#fff; border-radius:16px; padding:18px; min-height:120px; }
    footer { padding:24px 0 48px; color:var(--muted); font-size:13px; }
  </style>
</head>
<body>
  <header>
    <strong>Studio</strong>
    <nav><span>Work</span><span>About</span><span>Contact</span></nav>
  </header>
  <main>
    <section class="hero">
      <h1>Una página lista para explorar alternativas</h1>
      <p>Usa la Palette para ramificar color, composición y voz sin regenerar desde cero.</p>
      <a class="cta" href="#">Empezar</a>
    </section>
    <section class="grid">
      <article class="card"><strong>Sección A</strong><p>Contenido base.</p></article>
      <article class="card"><strong>Sección B</strong><p>Contenido base.</p></article>
      <article class="card"><strong>Sección C</strong><p>Contenido base.</p></article>
    </section>
  </main>
  <footer>DesignTrace · page mode</footer>
</body>
</html>`

/** Compress HTML before sending to the model to cut input tokens. */
export function compactHtmlForPrompt(html) {
  return String(html || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\s+/g, ' ')
    .replace(/> </g, '><')
    .trim()
}
