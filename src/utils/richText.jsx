// Renders the small markdown subset the Create Event toolbar writes:
// **bold**, _italic_, [text](https://url) and "- " list lines.
// Builds React elements (no innerHTML), and only http(s)/mailto links become
// anchors, so organiser text can't inject markup or javascript: URLs.
const INLINE = /(\*\*[^*\n]+\*\*|_[^_\n]+_|\[[^\]\n]+\]\([^)\s]+\))/g
const SAFE_URL = /^(https?:\/\/|mailto:)/i

export function inlineText(text) {
  return String(text ?? '').split(INLINE).map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>
    if (part.startsWith('_') && part.endsWith('_') && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>
    const link = part.match(/^\[([^\]]+)\]\(([^)\s]+)\)$/)
    if (link) {
      return SAFE_URL.test(link[2])
        ? <a key={i} href={link[2]} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--brand-primary, #5250f3)', textDecoration: 'underline' }}>{link[1]}</a>
        : link[1]
    }
    return part
  })
}

export function richText(text) {
  const blocks = []
  let list = null
  String(text ?? '').split('\n').forEach((line, i) => {
    if (line.startsWith('- ')) {
      if (!list) { list = []; blocks.push(<ul key={i} style={{ listStyle: 'disc', paddingLeft: 20, margin: '4px 0' }}>{list}</ul>) }
      list.push(<li key={i}>{inlineText(line.slice(2))}</li>)
    } else {
      list = null
      blocks.push(<div key={i}>{line ? inlineText(line) : '\u00a0'}</div>)
    }
  })
  return blocks
}

// Editor bridge: the Create Event description is a contentEditable box, but
// the stored value stays this markdown subset, so saved data is never raw HTML.
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const inlineHtml = (line) =>
  esc(line)
    .replace(/\*\*([^*\n]+)\*\*/g, '<b>$1</b>')
    .replace(/_([^_\n]+)_/g, '<i>$1</i>')
    .replace(/\[([^\]\n]+)\]\(([^)\s]+)\)/g, (m, t, u) => (SAFE_URL.test(u) ? `<a href="${u}">${t}</a>` : t))

export function markdownToHtml(md) {
  let html = ''
  let inList = false
  String(md ?? '').split('\n').forEach(line => {
    if (line.startsWith('- ')) {
      if (!inList) { html += '<ul>'; inList = true }
      html += `<li>${inlineHtml(line.slice(2))}</li>`
    } else {
      if (inList) { html += '</ul>'; inList = false }
      html += `<div>${line ? inlineHtml(line) : '<br>'}</div>`
    }
  })
  return inList ? html + '</ul>' : html
}

export function htmlToMarkdown(root) {
  const walk = (node) => Array.from(node.childNodes).map(n => {
    if (n.nodeType === 3) return n.textContent.replace(/\u00a0/g, ' ')
    if (n.nodeType !== 1) return ''
    const tag = n.tagName
    const inner = walk(n)
    if (tag === 'BR') return '\n'
    if (tag === 'B' || tag === 'STRONG') return inner.trim() ? `**${inner}**` : inner
    if (tag === 'I' || tag === 'EM') return inner.trim() ? `_${inner}_` : inner
    if (tag === 'A') return SAFE_URL.test(n.getAttribute('href') ?? '') ? `[${inner}](${n.getAttribute('href')})` : inner
    if (tag === 'UL' || tag === 'OL') return '\n' + Array.from(n.children).map(li => `- ${walk(li).replace(/\n/g, ' ')}`).join('\n') + '\n'
    if (tag === 'DIV' || tag === 'P') return '\n' + (inner === '\n' ? '' : inner)
    return inner
  }).join('')
  return walk(root).replace(/\n{3,}/g, '\n\n').replace(/^\n+|\n+$/g, '')
}
