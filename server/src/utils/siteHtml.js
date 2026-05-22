const DAY_LABEL = {
  senin: 'Senin', selasa: 'Selasa', rabu: 'Rabu', kamis: 'Kamis',
  jumat: 'Jumat', sabtu: 'Sabtu', minggu: 'Minggu',
};

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function formatRp(n) {
  return 'Rp ' + parseInt(n, 10).toLocaleString('id-ID');
}

function initials(name) {
  return (name ?? 'K').split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
}

function buildHoursHtml(hours) {
  if (!hours || typeof hours !== 'object') return '';
  const rows = Object.entries(DAY_LABEL)
    .filter(([k]) => hours[k])
    .map(([k, label]) => `
      <tr>
        <td class="day">${label}</td>
        <td class="hour">${escHtml(hours[k])}</td>
      </tr>`).join('');
  if (!rows) return '';
  return `
    <section class="section">
      <h2 class="section-title">Jam Operasional</h2>
      <table class="hours-table"><tbody>${rows}</tbody></table>
    </section>`;
}

function buildSocialHtml(social, phone) {
  if (!social && !phone) return '';
  const links = [];

  if (social?.whatsapp || phone) {
    const wa = (social?.whatsapp || phone || '').replace(/\D/g, '');
    const num = wa.startsWith('0') ? '62' + wa.slice(1) : wa;
    links.push(`<a href="https://wa.me/${num}" class="social-btn wa" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.113.549 4.099 1.51 5.829L0 24l6.335-1.617A11.95 11.95 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.003-1.37l-.359-.213-3.72.949.99-3.618-.234-.372A9.783 9.783 0 012.182 12C2.182 6.578 6.578 2.182 12 2.182S21.818 6.578 21.818 12 17.422 21.818 12 21.818z"/></svg>
      WhatsApp
    </a>`);
  }
  if (social?.instagram) {
    const ig = social.instagram.replace('@', '').replace('https://instagram.com/', '');
    links.push(`<a href="https://instagram.com/${escHtml(ig)}" class="social-btn ig" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
      Instagram
    </a>`);
  }
  if (social?.facebook) {
    links.push(`<a href="${escHtml(social.facebook)}" class="social-btn fb" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>
      Facebook
    </a>`);
  }
  if (social?.tiktok) {
    const tt = social.tiktok.replace('@', '');
    links.push(`<a href="https://tiktok.com/@${escHtml(tt)}" class="social-btn tt" target="_blank" rel="noopener">
      <svg viewBox="0 0 24 24" fill="currentColor"><path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.77a8.16 8.16 0 004.77 1.52V6.85a4.85 4.85 0 01-1-.16z"/></svg>
      TikTok
    </a>`);
  }

  if (!links.length) return '';
  return `
    <section class="section">
      <h2 class="section-title">Hubungi Kami</h2>
      <div class="social-row">${links.join('')}</div>
    </section>`;
}

function buildServicesHtml(services) {
  if (!services?.length) return '';
  const items = services.map(s => `
    <div class="service-card">
      <div class="service-name">${escHtml(s.name)}</div>
      ${s.base_price ? `<div class="service-price">${formatRp(s.base_price)}</div>` : ''}
      ${s.description ? `<p class="service-desc">${escHtml(s.description)}</p>` : ''}
    </div>`).join('');
  return `
    <section class="section">
      <h2 class="section-title">Layanan Kami</h2>
      <div class="services-grid">${items}</div>
    </section>`;
}

function buildProductsHtml(products) {
  if (!products?.length) return '';
  const items = products.map(p => `
    <div class="product-card">
      <div class="product-name">${escHtml(p.name)}</div>
      <div class="product-price">${formatRp(p.price)}<span class="product-unit"> / ${escHtml(p.unit)}</span></div>
      ${p.stock_qty <= 0 ? '<span class="out-of-stock">Habis</span>' : ''}
    </div>`).join('');
  return `
    <section class="section">
      <h2 class="section-title">Produk Kami</h2>
      <div class="products-grid">${items}</div>
    </section>`;
}

// ── Main HTML generator ───────────────────────────────────────────────────────

function generateSiteHtml({ tenant, config, services, products, appUrl }) {
  const title    = escHtml(config.seo_title || tenant.name);
  const desc     = escHtml(config.seo_description || config.tagline || `${tenant.name} — ${tenant.city ?? ''}`);
  const tagline  = escHtml(config.tagline || '');
  const about    = escHtml(config.about_text || '');
  const address  = [tenant.address, tenant.city, tenant.province].filter(Boolean).map(escHtml).join(', ');
  const trackUrl = `${appUrl}/track/`;
  const canonical = `${appUrl}/u/${tenant.slug}`;

  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'LocalBusiness',
    name: tenant.name,
    description: config.tagline || '',
    url: canonical,
    telephone: tenant.phone || undefined,
    address: tenant.address ? {
      '@type': 'PostalAddress',
      streetAddress: tenant.address,
      addressLocality: tenant.city,
      addressRegion: tenant.province,
      addressCountry: 'ID',
    } : undefined,
  });

  const waNum = (config.social_links?.whatsapp || tenant.phone || '').replace(/\D/g, '');
  const waLink = waNum ? `https://wa.me/${waNum.startsWith('0') ? '62' + waNum.slice(1) : waNum}` : null;

  const contentSection = tenant.module_type === 'toko'
    ? buildProductsHtml(products)
    : buildServicesHtml(services);

  return `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <meta name="description" content="${desc}">
  <meta name="robots" content="index, follow">
  <link rel="canonical" href="${canonical}">

  <!-- Open Graph -->
  <meta property="og:type"        content="business.business">
  <meta property="og:title"       content="${title}">
  <meta property="og:description" content="${desc}">
  <meta property="og:url"         content="${canonical}">
  <meta property="og:locale"      content="id_ID">

  <!-- Twitter Card -->
  <meta name="twitter:card"        content="summary">
  <meta name="twitter:title"       content="${title}">
  <meta name="twitter:description" content="${desc}">

  <!-- JSON-LD Structured Data -->
  <script type="application/ld+json">${jsonLd}</script>

  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --brand: #2563eb;
      --brand-dark: #1d4ed8;
      --text: #111827;
      --muted: #6b7280;
      --border: #e5e7eb;
      --bg: #f9fafb;
      --card: #ffffff;
    }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; background: var(--bg); color: var(--text); line-height: 1.6; }
    a { color: inherit; text-decoration: none; }

    /* ── Hero ── */
    .hero { background: linear-gradient(135deg, var(--brand) 0%, #1e40af 100%); color: #fff; padding: 3rem 1.5rem; text-align: center; }
    .logo-circle { width: 72px; height: 72px; border-radius: 50%; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; font-size: 1.75rem; font-weight: 700; margin: 0 auto 1rem; }
    .hero h1 { font-size: clamp(1.5rem, 4vw, 2.25rem); font-weight: 700; letter-spacing: -0.02em; }
    .hero .tagline { margin-top: .5rem; opacity: .85; font-size: 1rem; max-width: 480px; margin-left: auto; margin-right: auto; }
    .hero .address { margin-top: .75rem; opacity: .7; font-size: .875rem; }
    .hero .track-btn { display: inline-block; margin-top: 1.5rem; background: rgba(255,255,255,0.15); border: 1.5px solid rgba(255,255,255,0.4); color: #fff; padding: .6rem 1.5rem; border-radius: 9999px; font-size: .875rem; font-weight: 500; transition: background .2s; }
    .hero .track-btn:hover { background: rgba(255,255,255,0.25); }

    /* ── Content ── */
    .container { max-width: 900px; margin: 0 auto; padding: 0 1.25rem; }
    .section { padding: 2.5rem 0; border-bottom: 1px solid var(--border); }
    .section:last-child { border-bottom: none; }
    .section-title { font-size: 1.25rem; font-weight: 700; margin-bottom: 1.25rem; color: var(--text); }
    .about-text { color: #374151; line-height: 1.75; white-space: pre-wrap; }

    /* ── Services ── */
    .services-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(200px, 1fr)); gap: 1rem; }
    .service-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: 1rem 1.25rem; }
    .service-name { font-weight: 600; font-size: .9375rem; }
    .service-price { color: var(--brand); font-weight: 700; margin-top: .25rem; font-size: 1rem; }
    .service-desc { color: var(--muted); font-size: .8125rem; margin-top: .375rem; }

    /* ── Products ── */
    .products-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: .875rem; }
    .product-card { background: var(--card); border: 1px solid var(--border); border-radius: 12px; padding: .875rem 1rem; }
    .product-name { font-weight: 600; font-size: .875rem; line-height: 1.3; }
    .product-price { color: var(--brand); font-weight: 700; margin-top: .375rem; font-size: .9375rem; }
    .product-unit { font-weight: 400; color: var(--muted); font-size: .75rem; }
    .out-of-stock { display: inline-block; margin-top: .25rem; font-size: .7rem; background: #fee2e2; color: #dc2626; padding: .1rem .5rem; border-radius: 9999px; font-weight: 500; }

    /* ── Hours ── */
    .hours-table { width: 100%; border-collapse: collapse; }
    .hours-table tr:not(:last-child) { border-bottom: 1px solid var(--border); }
    .hours-table td { padding: .625rem 0; font-size: .9375rem; }
    .hours-table td.day { color: var(--muted); width: 100px; }
    .hours-table td.hour { font-weight: 500; }

    /* ── Social ── */
    .social-row { display: flex; flex-wrap: wrap; gap: .625rem; }
    .social-btn { display: inline-flex; align-items: center; gap: .5rem; padding: .6rem 1.1rem; border-radius: 9999px; font-size: .875rem; font-weight: 500; transition: opacity .2s; }
    .social-btn:hover { opacity: .85; }
    .social-btn svg { width: 18px; height: 18px; }
    .social-btn.wa { background: #25D366; color: #fff; }
    .social-btn.ig { background: linear-gradient(45deg,#f09433,#e6683c,#dc2743,#cc2366,#bc1888); color: #fff; }
    .social-btn.fb { background: #1877F2; color: #fff; }
    .social-btn.tt { background: #000; color: #fff; }

    /* ── Footer ── */
    .footer { text-align: center; padding: 1.5rem; font-size: .8125rem; color: var(--muted); border-top: 1px solid var(--border); }
    .footer a { color: var(--brand); }

    /* ── WhatsApp Float ── */
    .wa-float { position: fixed; bottom: 1.5rem; right: 1.5rem; background: #25D366; color: #fff; width: 56px; height: 56px; border-radius: 50%; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 16px rgba(0,0,0,.2); z-index: 999; transition: transform .2s; }
    .wa-float:hover { transform: scale(1.08); }
    .wa-float svg { width: 28px; height: 28px; fill: #fff; }

    @media (max-width: 480px) {
      .services-grid, .products-grid { grid-template-columns: repeat(2, 1fr); }
    }
  </style>
</head>
<body>

<!-- Hero -->
<header class="hero">
  <div class="logo-circle">${initials(tenant.name)}</div>
  <h1>${escHtml(tenant.name)}</h1>
  ${tagline ? `<p class="tagline">${tagline}</p>` : ''}
  ${address  ? `<p class="address">📍 ${address}</p>` : ''}
  <a href="${escHtml(trackUrl)}" class="track-btn">🔍 Lacak Pesanan</a>
</header>

<div class="container">

  ${about ? `
  <section class="section">
    <h2 class="section-title">Tentang Kami</h2>
    <p class="about-text">${about}</p>
  </section>` : ''}

  ${contentSection}

  ${buildHoursHtml(config.operating_hours)}

  ${buildSocialHtml(config.social_links, tenant.phone)}

</div>

<footer class="footer">
  <p>Diberdayakan oleh <a href="${escHtml(appUrl)}" rel="noopener">KasirKu</a></p>
</footer>

${waLink ? `
<a href="${waLink}" class="wa-float" target="_blank" rel="noopener" aria-label="Chat WhatsApp">
  <svg viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347zM12 0C5.373 0 0 5.373 0 12c0 2.113.549 4.099 1.51 5.829L0 24l6.335-1.617A11.95 11.95 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 21.818a9.818 9.818 0 01-5.003-1.37l-.359-.213-3.72.949.99-3.618-.234-.372A9.783 9.783 0 012.182 12C2.182 6.578 6.578 2.182 12 2.182S21.818 6.578 21.818 12 17.422 21.818 12 21.818z"/></svg>
</a>` : ''}

</body>
</html>`;
}

module.exports = { generateSiteHtml };
