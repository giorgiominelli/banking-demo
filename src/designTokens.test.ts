import css from './styles.css?raw'
import demo from '../demo.html?raw'

const norm = (s: string) => s.replace(/\r\n/g, '\n').trim()
const tokenBlock = css.slice(css.indexOf('/* --- TOKENS'), css.indexOf('/* --- BASE'))
const rest = css.slice(css.indexOf('/* --- BASE'))

describe('design tokens', () => {
  it('defines the palette, spacing, radius and type scales', () => {
    for (const name of [
      '--color-primary-600', '--color-bg', '--color-surface', '--color-border', '--color-text', '--color-muted', '--color-pos', '--color-neg',
      '--sidebar-bg', '--gradient-brand', '--shadow-sm', '--space-1', '--space-4', '--space-8', '--radius-md', '--radius-lg', '--radius-pill', '--fs-base', '--fs-2xl', '--font-sans',
    ]) {
      expect(tokenBlock).toContain(`${name}:`)
    }
  })

  it('uses tokens, not raw colours, outside the token block', () => {
    expect(rest.replace(/\/\*[\s\S]*?\*\//g, '')).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(/)
  })

  it('has no legacy variable names left', () => {
    expect(css).not.toMatch(/var\(--(bg|surface|text|muted|border|accent|pos|neg)\)/)
  })

  it('uses only defined variables', () => {
    const defined = new Set([...tokenBlock.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))
    const used = [...css.matchAll(/var\((--[\w-]+)/g)].map((m) => m[1])
    expect(used.filter((u) => !defined.has(u))).toEqual([])
  })

  it('keeps every mobile rule inside the 768px media query (desktop untouched)', () => {
    const mobile = css.slice(css.indexOf('/* --- MOBILE')).replace(/\/\*[\s\S]*?\*\//g, '').trim()
    const rest = mobile.replace('.bottom-nav, .more-sheet, .more-backdrop { display: none; }', '').trim()
    expect(rest.startsWith('@media (max-width: 768px) {')).toBe(true)
    let depth = 0, closedAt = -1
    for (let i = 0; i < rest.length; i++) {
      if (rest[i] === '{') depth++
      else if (rest[i] === '}' && --depth === 0) { closedAt = i; break }
    }
    expect(closedAt).toBe(rest.length - 1)
  })

  it('demo.html embeds exactly the same stylesheet', () => {
    const embedded = demo.slice(demo.indexOf('<style>') + 7, demo.indexOf('</style>'))
    expect(norm(embedded)).toBe(norm(css))
  })
})
