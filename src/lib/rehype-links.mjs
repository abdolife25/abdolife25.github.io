// Marks affiliate links rel="sponsored", opens external links safely,
// and makes images lazy (the first image in a post loads eagerly).
const AFFILIATE = [
  'kqzyfj.com', 'tkqlhce.com', 'jdoqocy.com', 'anrdoezrs.net', 'lduhtrp.net', 'dpbolvw.net',
  'tp.st', 'prf.hn', 'awin1.com', 'shareasale.com', 'booking.com', 'viator.com',
  'getyourguide.com', 'tiqets.com', 'rb.gy',
];
const isAff = (host) => AFFILIATE.some((d) => host === d || host.endsWith('.' + d));

const textOf = (n) => (n.type === 'text' ? n.value : (n.children || []).map(textOf).join(''));
const TOTAL = /^(total|per day|summary|conclusion|in total|grand total)\b/i;

export function rehypeLinks() {
  return (tree, file) => {
    // 1. Hero first: the photo set as heroImage (with its credit line) opens the article.
    const hero = file?.data?.astro?.frontmatter?.heroImage;
    if (hero) {
      const i = tree.children.findIndex((c) => c.type === 'element' && c.tagName === 'p' &&
        (c.children || []).some((x) => x.type === 'element' && x.tagName === 'img' && x.properties?.src === hero));
      if (i > 0) { const [p] = tree.children.splice(i, 1); p.properties = { ...(p.properties || {}), className: ['hero-photo'] }; tree.children.unshift(p); }
    }
    // 2. Tables: wrap for sideways scrolling; highlight only a real total or summary row.
    const wrapTables = (node) => {
      (node.children || []).forEach((c, k) => {
        if (c.type === 'element' && c.tagName === 'table') {
          node.children[k] = { type: 'element', tagName: 'div', properties: { className: ['table-wrap'] }, children: [c] };
          const body = (c.children || []).find((x) => x.tagName === 'tbody');
          const rows = (body?.children || []).filter((x) => x.tagName === 'tr');
          const last = rows[rows.length - 1];
          const first = last && (last.children || []).find((x) => x.tagName === 'td');
          if (first && TOTAL.test(textOf(first).trim())) last.properties = { ...(last.properties || {}), className: ['total-row'] };
        } else if (c.children) wrapTables(c);
      });
    };
    wrapTables(tree);
    let images = 0;
    const walk = (node) => {
      if (node.type === 'element' && node.tagName === 'a' && node.properties?.href) {
        const href = String(node.properties.href);
        if (/^\/go\//.test(href)) {
          // Our partner redirect pages (/go/<partner>.html, /go/t/…, /go/k/…): paid links, new tab, full page load.
          node.properties.target = '_blank';
          node.properties.rel = ['sponsored', 'nofollow', 'noopener'];
          node.properties.dataAstroReload = true;
          node.properties.dataAstroPrefetch = 'false';
        } else if (/^https?:\/\//i.test(href)) {
          let host = '';
          try { host = new URL(href).hostname.replace(/^www\./, ''); } catch {}
          node.properties.target = '_blank';
          node.properties.rel = isAff(host) ? ['sponsored', 'noopener'] : ['noopener'];
        }
      }
      if (node.type === 'element' && node.tagName === 'img') {
        images++;
        node.properties.decoding = 'async';
        if (images === 1) node.properties.fetchpriority = 'high';
        else node.properties.loading = 'lazy';
      }
      if (node.children) node.children.forEach(walk);
    };
    walk(tree);
  };
}
