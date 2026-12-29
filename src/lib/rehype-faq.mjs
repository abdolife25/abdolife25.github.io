// Turns every "**Question?** Answer" paragraph under "## Frequently asked questions" into a drop-down.
// Plain <details>/<summary> in the page's own HTML: the answer is always in the source, so Google, AI crawlers
// and find-in-page can read it without a click. Opening one sends "faq_open" (public/js/track.js).
const el = (n, t) => n?.type === 'element' && n.tagName === t;
const text = (n) => (n.type === 'text' ? n.value : (n.children || []).map(text).join(''));
export function rehypeFaq() {
  return (tree) => {
    const kids = tree.children; let on = false; const out = [];
    for (const n of kids) {
      if (el(n, 'h2')) on = /^frequently asked questions$/i.test(text(n).trim());
      const q = on && el(n, 'p') && el(n.children[0], 'strong') && /\?$/.test(text(n.children[0]).trim()) ? n.children[0] : null;
      if (!q) { out.push(n); continue; }
      const a = n.children.slice(1);
      if (a[0]?.type === 'text') a[0] = { ...a[0], value: a[0].value.replace(/^\s+/, '') };
      out.push({ type: 'element', tagName: 'details', properties: { className: ['faq'] }, children: [
        { type: 'element', tagName: 'summary', properties: {}, children: [{ type: 'element', tagName: 'h3', properties: {}, children: q.children }] },
        { type: 'element', tagName: 'p', properties: {}, children: a }] });
    }
    tree.children = out;
  };
}
