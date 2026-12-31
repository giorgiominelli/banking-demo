import html from '../index.html?raw'
import icon from '../public/favicon.svg?raw'
import demo from '../demo.html?raw'

describe('favicon', () => {
  it('is a violet circle, referenced from index.html', () => {
    expect(icon).toContain('<circle')
    expect(icon).toMatch(/#7c3aed/i)
    expect(html).toContain('<link rel="icon" type="image/svg+xml" href="/favicon.svg" />')
  })

  it('demo.html embeds the same icon as an inline data URI (no network)', () => {
    const m = demo.match(/<link rel="icon" type="image\/svg\+xml" href="(data:image\/svg\+xml,[^"]+)">/)
    expect(m).not.toBeNull()
    expect(decodeURIComponent(m![1].replace('data:image/svg+xml,', '')).replace(/'/g, '"')).toBe(icon.trim())
  })
})
