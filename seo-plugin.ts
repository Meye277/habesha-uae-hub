import fs from 'fs';
import path from 'path';
import type { Plugin } from 'vite';

/*
  Makes the site readable for Google and for link previews (WhatsApp, Facebook…):
  - one real page per business at /b/<id>/ with its own title, description,
    photo preview and business details Google understands
  - sitemap.xml and robots.txt
  Sample listings are kept out of Google until they become real.
*/

const esc = (s = '') => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Biz = {
  id: string; name: string; nameAm?: string; category: string; cityFilter: string; area: string;
  exactLocation: string; description: string; coverImage: string; whatsappNumber: string; phoneDisplay: string;
  isDemo?: boolean; lat?: number; lng?: number; operatingHours: string; googleMapsUrl?: string;
  menuItems: { name: string; description: string; priceAed: number; section: string }[];
  socialLinks?: Record<string, string | undefined>;
};

const TYPE: Record<string, string> = {
  'Restaurants & Cafes': 'Restaurant',
  'Beauty Salons': 'BeautySalon',
  "Men's Barber Shops": 'HairSalon',
  'Transport & Car Lift': 'LocalBusiness',
  'Cargo & Travel': 'MovingCompany',
  'Shops & Fashion': 'Store',
};

function siteUrl(root: string) {
  const cfg = fs.readFileSync(path.join(root, 'src/config.ts'), 'utf8');
  return (cfg.match(/SITE_URL\s*=\s*'([^']+)'/)?.[1] ?? '').replace(/\/+$/, '');
}

const isDemo = (b: Biz) => Boolean(b.isDemo) || (b.whatsappNumber ?? '').replace(/\D/g, '').length < 9;

export function seoPlugin(): Plugin {
  let root = '';
  let outDir = '';
  let base = '/';
  return {
    name: 'habesha-seo',
    apply: 'build',
    configResolved(c) {
      root = c.root;
      outDir = path.resolve(c.root, c.build.outDir);
      base = c.base;
    },
    transformIndexHtml(html) {
      return html.replace(/%SITE_URL%/g, siteUrl(root));
    },
    closeBundle() {
      // the preview copy (relative paths) can't use /b/ pages
      if (base !== '/') return;
      const SITE = siteUrl(root);
      const data = JSON.parse(fs.readFileSync(path.join(root, 'src/data/listings.json'), 'utf8')) as { businesses: Biz[] };
      const shell = fs.readFileSync(path.join(outDir, 'index.html'), 'utf8');
      const urls: string[] = [`${SITE}/`];

      for (const b of data.businesses) {
        if (b.category === 'Community Jobs') continue;
        const demo = isDemo(b);
        const url = `${SITE}/b/${b.id}/`;
        const title = `${b.name} | ${b.category} in ${b.area} | Habesha UAE Hub`;
        const desc = `${b.description} ${b.exactLocation}.`.slice(0, 300);
        const img = b.coverImage && !b.coverImage.startsWith('data:') ? (b.coverImage.startsWith('http') ? b.coverImage : SITE + b.coverImage) : '';
        const ld: Record<string, unknown> = {
          '@context': 'https://schema.org',
          '@type': TYPE[b.category] ?? 'LocalBusiness',
          name: b.name,
          ...(b.nameAm ? { alternateName: b.nameAm } : {}),
          description: b.description,
          url,
          ...(img ? { image: img } : {}),
          address: { '@type': 'PostalAddress', streetAddress: b.exactLocation, addressLocality: b.area, addressCountry: 'AE' },
          ...(b.lat && b.lng ? { geo: { '@type': 'GeoCoordinates', latitude: b.lat, longitude: b.lng } } : {}),
          ...(b.phoneDisplay ? { telephone: b.phoneDisplay } : {}),
          ...(b.googleMapsUrl ? { hasMap: b.googleMapsUrl } : {}),
          sameAs: Object.values(b.socialLinks ?? {}).filter((v) => v && String(v).startsWith('http')),
        };
        const head = [
          `<title>${esc(title)}</title>`,
          `<meta name="description" content="${esc(desc)}" />`,
          `<link rel="canonical" href="${url}" />`,
          `<meta name="robots" content="${demo ? 'noindex, follow' : 'index, follow'}" />`,
          `<meta property="og:type" content="business.business" />`,
          `<meta property="og:title" content="${esc(b.name)}" />`,
          `<meta property="og:description" content="${esc(b.description)}" />`,
          `<meta property="og:url" content="${url}" />`,
          img ? `<meta property="og:image" content="${esc(img)}" />` : '',
          `<meta name="twitter:card" content="summary_large_image" />`,
          demo ? '' : `<script type="application/ld+json">${JSON.stringify(ld)}</script>`,
        ].join('\n    ');
        // readable content for search engines; the app replaces it when it starts
        const body = `<div id="root"><main><h1>${esc(b.name)}</h1><p>${esc(b.category)} · ${esc(b.area)}</p><p>${esc(b.description)}</p><p>${esc(b.exactLocation)}</p><p>${esc(b.operatingHours)}</p><ul>${b.menuItems
          .map((m) => `<li><strong>${esc(m.name)}</strong> ${esc(m.description)}</li>`)
          .join('')}</ul></main></div>`;
        let html = shell
          .replace(/<title>[\s\S]*?<\/title>/, '')
          .replace(/<meta\s+name="description"[\s\S]*?\/>/, '')
          .replace(/<meta\s+name="robots"[^>]*\/>/, '')
          .replace(/<link rel="canonical"[^>]*\/>/, '')
          .replace(/<meta\s+property="og:(title|description|url|type|image)"[\s\S]*?\/>/g, '')
          .replace(/<meta\s+name="twitter:(title|description|card)"[\s\S]*?\/>/g, '')
          .replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, '')
          .replace('</head>', `    ${head}\n  </head>`)
          .replace('<div id="root"></div>', body);
        const dir = path.join(outDir, 'b', b.id);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), html);
        if (!demo) urls.push(url);
      }

      fs.writeFileSync(
        path.join(outDir, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls
          .map((u) => `  <url><loc>${u}</loc></url>`)
          .join('\n')}\n</urlset>\n`
      );
      fs.writeFileSync(path.join(outDir, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
    },
  };
}
