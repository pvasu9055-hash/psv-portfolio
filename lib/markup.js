// ============================================================
// Markup-lite parser for assistant replies.
// Produces a token tree; the browser turns it into DOM nodes with
// textContent only. No HTML string is ever produced or inserted.
// Supported: paragraphs, "- " bullet lists, **bold**, *italic* / _italic_,
// `code`, [label](url) with url checked against an allowlist.
// ============================================================

const INLINE = /(\*\*[^*\n]{1,300}\*\*|`[^`\n]{1,200}`|\[[^\]\n]{1,120}\]\([^)\s]{1,300}\)|(?<![\w*])_[^_\n]{1,200}_(?!\w)|(?<![\w*])\*[^*\n]{1,200}\*(?!\w))/;

/**
 * @param {string} s
 * @param {(url:string)=>boolean} isAllowedUrl
 * @returns {{t:'text'|'strong'|'em'|'code'|'link', text:string, href?:string}[]}
 */
export function parseInline(s, isAllowedUrl = () => false) {
  const out = [];
  let rest = String(s);
  let guard = 0;
  while (rest && guard++ < 500) {
    const m = INLINE.exec(rest);
    if (!m) { out.push({ t: 'text', text: rest }); break; }
    if (m.index > 0) out.push({ t: 'text', text: rest.slice(0, m.index) });
    const tok = m[0];
    if (tok.startsWith('**')) out.push({ t: 'strong', text: tok.slice(2, -2) });
    else if (tok.startsWith('`')) out.push({ t: 'code', text: tok.slice(1, -1) });
    else if (tok.startsWith('[')) {
      const lm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(tok);
      const href = lm[2];
      if (isAllowedUrl(href)) out.push({ t: 'link', text: lm[1], href });
      else out.push({ t: 'text', text: lm[1] });
    } else out.push({ t: 'em', text: tok.slice(1, -1) });
    rest = rest.slice(m.index + tok.length);
  }
  return out;
}

/**
 * @returns {({type:'p', lines: ReturnType<typeof parseInline>[]} | {type:'ul', items: ReturnType<typeof parseInline>[]})[]}
 */
export function parseMarkup(text, isAllowedUrl) {
  const blocks = [];
  let para = null;
  let list = null;
  const flush = () => {
    if (para) blocks.push(para);
    if (list) blocks.push(list);
    para = null;
    list = null;
  };
  for (const rawLine of String(text ?? '').replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim();
    if (!line) { flush(); continue; }
    const bullet = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line);
    if (bullet) {
      if (para) { blocks.push(para); para = null; }
      list = list || { type: 'ul', items: [] };
      list.items.push(parseInline(bullet[1], isAllowedUrl));
    } else {
      if (list) { blocks.push(list); list = null; }
      para = para || { type: 'p', lines: [] };
      para.lines.push(parseInline(line, isAllowedUrl));
    }
  }
  flush();
  return blocks;
}
