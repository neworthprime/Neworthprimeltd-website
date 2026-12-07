import {
  CORE_VALUES,
  DEFAULT_FARM_ACTIVITIES,
  DivisionItem,
  FarmActivityPost,
  isSafeAssetUrl,
  isSafePhotoOrAssetUrl,
  SiteSettingsData,
} from '../data/companyData';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function resolveAssetUrl(pathOrUrl: string, assetBaseUrl: string): string {
  const trimmed = pathOrUrl.trim();
  if (!isSafePhotoOrAssetUrl(trimmed)) return '';
  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }
  if (!isSafeAssetUrl(trimmed)) return '';
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }
  const cleanBase = assetBaseUrl.trim().replace(/\/+$/, '');
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return cleanBase ? `${cleanBase}${cleanPath}` : cleanPath;
}

const KENTE_STRIP_HTML = `
<div class="np-kente-strip" aria-hidden="true">
  <svg viewBox="0 0 1200 10" preserveAspectRatio="none" style="width:100%;height:6px;display:block;">
    <defs>
      <pattern id="np-kente-weave" x="0" y="0" width="120" height="10" patternUnits="userSpaceOnUse">
        <rect x="0" y="0" width="40" height="10" fill="#080D1B" />
        <rect x="40" y="0" width="24" height="10" fill="#B58938" />
        <rect x="64" y="0" width="28" height="10" fill="#1B4332" />
        <rect x="92" y="0" width="14" height="10" fill="#D4AA54" />
        <rect x="106" y="0" width="14" height="10" fill="#8C2D19" />
        <line x1="0" y1="5" x2="120" y2="5" stroke="#FAF9F6" stroke-opacity="0.25" stroke-width="1" />
      </pattern>
    </defs>
    <rect x="0" y="0" width="1200" height="10" fill="url(#np-kente-weave)" />
  </svg>
</div>`;

const ADINKRA_SEAL_SVG = `
<svg viewBox="0 0 48 48" fill="none" style="width:24px;height:24px;flex-shrink:0;" aria-hidden="true">
  <circle cx="24" cy="24" r="21" stroke="currentColor" stroke-width="1.25" stroke-opacity="0.45" />
  <rect x="13" y="13" width="22" height="22" transform="rotate(45 24 24)" stroke="currentColor" stroke-width="1.25" />
  <circle cx="24" cy="24" r="4.5" stroke="currentColor" stroke-width="1.25" />
  <path d="M24 6V12M24 36V42M6 24H12M36 24H42" stroke="currentColor" stroke-width="1.25" />
</svg>`;

const SCOPED_CSS = `
.np-root, .np-root * { box-sizing: border-box; }
.np-root {
  font-family: "Plus Jakarta Sans", system-ui, -apple-system, sans-serif;
  color: #141824;
  background-color: #FAF9F6;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
}
.np-root a { color: inherit; text-decoration: none; }
.np-root button, .np-root input, .np-root select, .np-root textarea { font-family: inherit; }
.np-display { font-family: "Cormorant Garamond", Georgia, serif; }
.np-mono { font-family: "IBM Plex Mono", ui-monospace, SFMono-Regular, monospace; font-variant-numeric: tabular-nums; }
.np-container { max-width: 1280px; margin: 0 auto; padding: 0 24px; }
@media (max-width: 640px) { .np-container { padding: 0 16px; } }

/* Header */
.np-header {
  position: sticky; top: 0; z-index: 40;
  background: rgba(250, 249, 246, 0.96);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid rgba(214, 211, 209, 0.8);
}
.np-header-inner { height: 64px; display: flex; align-items: center; justify-content: space-between; gap: 32px; }
.np-brand { display: flex; align-items: center; gap: 10px; white-space: nowrap; flex-shrink: 0; }
.np-brand-mark { width: 32px; height: 32px; border-radius: 4px; background: #080D1B; padding: 2px; border: 1px solid #d6d3d1; display: flex; align-items: center; justify-content: center; }
.np-brand-mark img { width: 100%; height: 100%; object-fit: contain; }
.np-brand-text { font-family: "Cormorant Garamond", Georgia, serif; font-size: 22px; font-weight: 600; color: #080D1B; letter-spacing: -0.01em; }
.np-nav { display: flex; align-items: center; gap: 32px; font-size: 14px; font-weight: 500; color: #44403c; }
.np-nav a { padding: 4px 0; border-bottom: 2px solid transparent; transition: border-color 150ms, color 150ms; white-space: nowrap; }
.np-nav a:hover { border-bottom-color: #B58938; color: #080D1B; }
.np-btn-primary {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 10px 20px; font-size: 12px; font-weight: 600; color: #fff;
  background: #080D1B; border: none; border-radius: 6px; cursor: pointer; white-space: nowrap;
  transition: background-color 150ms;
}
.np-btn-primary:hover { background: #162038; }
.np-mobile-toggle { display: none; width: 44px; height: 44px; border: none; background: transparent; color: #080D1B; cursor: pointer; font-size: 22px; }
.np-mobile-drawer { display: none; border-top: 1px solid #e7e5e4; background: #FAF9F6; padding: 16px; }
.np-mobile-drawer.open { display: block; }
.np-mobile-drawer a { display: block; padding: 10px 12px; font-size: 14px; font-weight: 500; color: #292524; }
@media (max-width: 768px) {
  .np-nav, .np-header-cta { display: none; }
  .np-mobile-toggle { display: inline-flex; align-items: center; justify-content: center; }
}

/* Hero */
.np-hero-wrap { padding: 28px 0 48px; }
.np-hero-grid { display: grid; grid-template-columns: 7fr 5fr; gap: 20px; align-items: stretch; }
@media (max-width: 1024px) { .np-hero-grid { grid-template-columns: 1fr; } }
.np-hero-banner {
  position: relative; min-height: 540px; border-radius: 12px; overflow: hidden;
  border: 1px solid #e7e5e4; background: #080D1B;
  display: flex; flex-direction: column; justify-content: space-between;
}
@media (max-width: 640px) { .np-hero-banner { min-height: 430px; } }
.np-hero-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.np-hero-scrim { position: absolute; inset: 0; background: linear-gradient(to top, rgba(8,13,27,0.95), rgba(8,13,27,0.65) 55%, rgba(8,13,27,0.35)); pointer-events: none; }
.np-hero-top { position: relative; z-index: 2; padding: 28px; display: flex; align-items: center; gap: 14px; }
.np-hero-crest { width: 64px; height: 64px; border-radius: 8px; background: rgba(8,13,27,0.9); border: 1px solid rgba(212,170,84,0.5); padding: 6px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.np-hero-crest img { width: 100%; height: 100%; object-fit: contain; }
.np-hero-bottom { position: relative; z-index: 2; padding: 28px; color: #fff; }
.np-hero-h1 { font-family: "Cormorant Garamond", Georgia, serif; font-size: clamp(2rem, 3.6vw, 3.35rem); font-weight: 600; line-height: 1.06; margin: 0 0 14px; max-width: 640px; color: #fff; }
.np-hero-sub { font-size: 15px; line-height: 1.6; color: #e7e5e4; max-width: 560px; margin: 0 0 22px; }
.np-hero-actions { display: flex; flex-wrap: wrap; gap: 12px; }
.np-btn-gold {
  display: inline-flex; align-items: center; gap: 8px; padding: 12px 20px;
  font-size: 14px; font-weight: 600; color: #080D1B; background: #D4AA54;
  border: none; border-radius: 6px; cursor: pointer;
}
.np-btn-gold:hover { background: #e1ba68; }
.np-btn-glass {
  display: inline-flex; align-items: center; gap: 8px; padding: 12px 16px;
  font-size: 14px; font-weight: 600; color: #fff; background: rgba(255,255,255,0.12);
  border: 1px solid rgba(255,255,255,0.25); border-radius: 6px;
}
.np-btn-glass:hover { background: rgba(255,255,255,0.2); }

.np-mosaic { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }
.np-mosaic-card {
  position: relative; display: flex; flex-direction: column; justify-content: space-between;
  min-height: 185px; border-radius: 12px; overflow: hidden; border: 1px solid #e7e5e4;
  background: #080D1B; text-align: left; padding: 0; cursor: pointer;
}
.np-mosaic-card img.np-mosaic-bg { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform 300ms; }
.np-mosaic-card:hover img.np-mosaic-bg { transform: scale(1.05); }
.np-mosaic-scrim { position: absolute; inset: 0; background: linear-gradient(to top, rgba(8,13,27,0.95), rgba(8,13,27,0.45) 55%, rgba(8,13,27,0.15)); }
.np-mosaic-top { position: relative; z-index: 2; padding: 14px; display: flex; justify-content: space-between; align-items: flex-start; }
.np-mosaic-logo { width: 46px; height: 46px; border-radius: 8px; background: rgba(255,255,255,0.96); padding: 4px; display: flex; align-items: center; justify-content: center; }
.np-mosaic-logo img { width: 100%; height: 100%; object-fit: contain; }
.np-mosaic-arrow { width: 30px; height: 30px; border-radius: 6px; background: rgba(255,255,255,0.15); color: #fff; display: flex; align-items: center; justify-content: center; font-size: 14px; }
.np-mosaic-bottom { position: relative; z-index: 2; padding: 14px; color: #fff; }

.np-proof-strip {
  margin-top: 28px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px;
  background: #e7e5e4; border: 1px solid #e7e5e4; border-radius: 12px; overflow: hidden;
}
@media (max-width: 1024px) { .np-proof-strip { grid-template-columns: repeat(2, 1fr); } }
.np-proof-cell { background: #fff; padding: 18px 20px; }

/* Sections */
.np-section { padding: 72px 0; scroll-margin-top: 64px; }
.np-section-header { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: 24px; padding-bottom: 32px; border-bottom: 1px solid #e7e5e4; }
.np-kicker { font-family: "IBM Plex Mono", monospace; font-size: 12px; letter-spacing: 0.08em; color: #B58938; margin: 0 0 8px; }
.np-h2 { font-family: "Cormorant Garamond", Georgia, serif; font-size: clamp(1.85rem, 3vw, 2.75rem); font-weight: 600; color: #080D1B; margin: 0; line-height: 1.12; }

/* Tabs & Division Cards */
.np-tabs { display: flex; flex-wrap: wrap; gap: 6px; padding: 6px; background: #F2EFE9; border: 1px solid #e7e5e4; border-radius: 8px; }
.np-tab { padding: 8px 14px; font-size: 12px; font-weight: 600; border: none; border-radius: 6px; background: transparent; color: #44403c; cursor: pointer; }
.np-tab.active { background: #080D1B; color: #fff; }
.np-div-grid { margin-top: 36px; display: grid; grid-template-columns: repeat(2, 1fr); gap: 32px; }
.np-div-grid.single { grid-template-columns: 1fr; }
@media (min-width: 1025px) {
  .np-div-grid.single .np-card { display: grid; grid-template-columns: 5fr 7fr; }
  .np-div-grid.single .np-card-photo { aspect-ratio: auto; height: 100%; }
}
@media (max-width: 1024px) { .np-div-grid { grid-template-columns: 1fr; } }
.np-card { background: #fff; border: 1px solid #e7e5e4; border-radius: 8px; overflow: hidden; display: flex; flex-direction: column; }
.np-card-photo { aspect-ratio: 4/3; background: #f5f5f4; overflow: hidden; }
.np-card-photo img { width: 100%; height: 100%; object-fit: cover; display: block; }
.np-card-body { padding: 28px; display: flex; flex-direction: column; justify-content: space-between; flex: 1; }
.np-card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 18px; }
.np-card-logo { width: 96px; height: 96px; flex-shrink: 0; background: #fff; border: 1px solid #e7e5e4; border-radius: 6px; padding: 8px; display: flex; align-items: center; justify-content: center; }
.np-card-logo img { width: 100%; height: 100%; object-fit: contain; }
.np-metric-bar { padding: 12px 16px; background: #FAF9F6; border: 1px solid #e7e5e4; border-radius: 6px; display: flex; justify-content: space-between; align-items: center; gap: 8px; margin-bottom: 20px; font-size: 12px; }
.np-cap-list { list-style: none; padding: 0; margin: 0 0 24px; display: grid; gap: 10px; font-size: 14px; color: #44403c; }
.np-cap-list li { display: flex; gap: 8px; align-items: flex-start; }
.np-card-footer { padding-top: 18px; border-top: 1px solid #e7e5e4; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; }
.np-farm-pillars { margin-top: 28px; display: grid; grid-template-columns: repeat(4, 1fr); border: 1px solid #e7e5e4; border-radius: 8px; background: #FAF9F6; overflow: hidden; }
.np-farm-pillar { padding: 18px 20px; border-right: 1px solid #e7e5e4; }
.np-farm-pillar:last-child { border-right: none; }
@media (max-width: 960px) { .np-farm-pillars { grid-template-columns: repeat(2, 1fr); } .np-farm-pillar { border-bottom: 1px solid #e7e5e4; } }
@media (max-width: 640px) { .np-farm-pillars { grid-template-columns: 1fr; } .np-farm-pillar { border-right: none; } }
.np-farm-grid { margin-top: 32px; display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }
@media (max-width: 960px) { .np-farm-grid { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 640px) { .np-farm-grid { grid-template-columns: 1fr; } }

/* Dark Regional Footprint Section */
.np-dark-band { background: #080D1B; color: #fff; scroll-margin-top: 64px; }
.np-two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; }
@media (max-width: 900px) { .np-two-col { grid-template-columns: 1fr; } }
.np-values-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 28px; }
@media (max-width: 900px) { .np-values-grid { grid-template-columns: 1fr; } }

/* Leadership & Registry */
.np-stone-band { background: #F2EFE9; padding: 72px 0; scroll-margin-top: 64px; }
.np-box { background: #fff; border: 1px solid #e7e5e4; border-radius: 8px; padding: 24px; }
.np-dl-row { padding: 12px 0; border-bottom: 1px solid #e7e5e4; display: flex; justify-content: space-between; gap: 16px; font-size: 14px; }
.np-dl-row:last-child { border-bottom: none; }
@media (max-width: 640px) { .np-dl-row { flex-direction: column; gap: 4px; } }

/* Contact & Footer */
.np-contact-band { background: #FAF9F6; padding: 72px 0; border-top: 1px solid #e7e5e4; scroll-margin-top: 64px; }
.np-phone-card { background: #fff; border: 1px solid #e7e5e4; border-radius: 8px; padding: 18px; display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 12px; margin-bottom: 14px; }
.np-input { width: 100%; padding: 10px 14px; font-size: 14px; color: #080D1B; background: #FAF9F6; border: 1px solid #d6d3d1; border-radius: 6px; }
.np-footer { background: #080D1B; color: #d6d3d1; }
.np-footer-grid { display: grid; grid-template-columns: 5fr 3fr 4fr; gap: 36px; padding: 48px 0 36px; border-bottom: 1px solid rgba(255,255,255,0.15); }
@media (max-width: 900px) { .np-footer-grid { grid-template-columns: 1fr; } }
`;

export function generateSiteBuilderCode(
  settings: SiteSettingsData,
  divisions: DivisionItem[],
  assetBaseUrl: string,
  mode: 'embed' | 'standalone',
  farmPosts: FarmActivityPost[] = DEFAULT_FARM_ACTIVITIES
): string {
  const heroPhotoUrl = resolveAssetUrl(settings.heroPhoto, assetBaseUrl);
  const mainLogoUrl = resolveAssetUrl(settings.mainLogo, assetBaseUrl);
  const topFour = divisions.slice(0, 4);
  const divCountStr = divisions.length < 10 ? `0${divisions.length} Divisions` : `${divisions.length} Divisions`;

  const farmCardsHtml = farmPosts
    .map((p) => {
      const photo = escapeHtml(resolveAssetUrl(p.photoUrl, assetBaseUrl));
      return `
        <article class="np-card" style="background:#FAF9F6;">
          <div class="np-card-photo" style="position:relative;">
            <img src="${photo}" alt="${escapeHtml(p.title)}" loading="lazy" referrerpolicy="no-referrer" />
            <div style="position:absolute;inset:auto 0 0 0;padding:12px;background:linear-gradient(to top,rgba(8,13,27,0.82),transparent);display:flex;justify-content:space-between;font-size:11px;color:#fff;">
              <span class="np-mono" style="color:#D4AA54;">${escapeHtml(p.category)}</span>
              <span class="np-mono">${escapeHtml(p.activityDate)}</span>
            </div>
          </div>
          <div style="padding:20px;">
            <h3 class="np-display" style="font-size:22px;font-weight:600;color:#080D1B;margin:0 0 6px;">${escapeHtml(p.title)}</h3>
            <div style="font-size:12px;color:#78716c;margin-bottom:10px;">${escapeHtml(p.location)}</div>
            <p style="font-size:14px;color:#44403c;line-height:1.6;margin:0;">${escapeHtml(p.caption)}</p>
          </div>
        </article>`;
    })
    .join('\n');

  const mosaicHtml = topFour
    .map((d) => {
      const photo = escapeHtml(resolveAssetUrl(d.photo, assetBaseUrl));
      const logo = escapeHtml(resolveAssetUrl(d.logo, assetBaseUrl));
      return `
        <button type="button" class="np-mosaic-card" data-np-jump="${escapeHtml(d.id)}">
          <img class="np-mosaic-bg" src="${photo}" alt="${escapeHtml(d.photoAlt)}" referrerpolicy="no-referrer" />
          <div class="np-mosaic-scrim"></div>
          <div class="np-mosaic-top">
            <div class="np-mosaic-logo"><img src="${logo}" alt="${escapeHtml(d.name)} logo" referrerpolicy="no-referrer" /></div>
            <span class="np-mosaic-arrow">↗</span>
          </div>
          <div class="np-mosaic-bottom">
            <div class="np-mono" style="font-size:11px;color:#D4AA54;">${escapeHtml(d.index)} · ${escapeHtml(d.sector.split('&')[0].trim())}</div>
            <div class="np-display" style="font-size:19px;font-weight:600;line-height:1.15;margin-top:2px;">${escapeHtml(d.shortName)}</div>
            <div style="font-size:11px;color:#d6d3d1;margin-top:4px;">${escapeHtml(d.location)}</div>
          </div>
        </button>`;
    })
    .join('\n');

  const tabsHtml = [
    `<button type="button" class="np-tab active" data-np-filter="all">All Divisions</button>`,
    ...divisions.map(
      (d) =>
        `<button type="button" class="np-tab" data-np-filter="${escapeHtml(d.id)}">${escapeHtml(d.shortName)}</button>`
    ),
  ].join('\n');

  const divisionCardsHtml = divisions
    .map((d) => {
      const photo = escapeHtml(resolveAssetUrl(d.photo, assetBaseUrl));
      const logo = escapeHtml(resolveAssetUrl(d.logo, assetBaseUrl));
      const capsHtml = d.capabilities
        .map((c) => `<li><span style="color:#1B4332;font-weight:700;">✓</span><span>${escapeHtml(c)}</span></li>`)
        .join('');
      return `
        <article class="np-card" data-np-division="${escapeHtml(d.id)}">
          <div class="np-card-photo">
            <img src="${photo}" alt="${escapeHtml(d.photoAlt)}" loading="lazy" referrerpolicy="no-referrer" />
          </div>
          <div class="np-card-body">
            <div>
              <div class="np-card-top">
                <div>
                  <div style="font-size:12px;color:#78716c;"><span class="np-mono" style="color:#080D1B;">${escapeHtml(d.index)}.</span> ${escapeHtml(d.sector)}</div>
                  <h3 class="np-display" style="font-size:28px;font-weight:600;color:#080D1B;margin:4px 0;">${escapeHtml(d.name)}</h3>
                  <div style="font-size:12px;color:#57534e;">${escapeHtml(d.location)} · ${escapeHtml(d.region)}</div>
                </div>
                <div class="np-card-logo">
                  <img src="${logo}" alt="${escapeHtml(d.name)} official logo" referrerpolicy="no-referrer" />
                </div>
              </div>
              <p style="font-size:15px;color:#44403c;line-height:1.65;margin:0 0 20px;">${escapeHtml(d.summary)}</p>
              <div class="np-metric-bar">
                <span style="color:#78716c;font-weight:500;">${escapeHtml(d.keyMetricLabel)}</span>
                <span class="np-mono" style="color:#080D1B;font-weight:500;">${escapeHtml(d.keyMetricValue)}</span>
              </div>
              <ul class="np-cap-list">${capsHtml}</ul>
            </div>
            <div class="np-card-footer">
              <span style="font-size:12px;font-style:italic;color:#78716c;">“${escapeHtml(d.tagline)}”</span>
              <button type="button" class="np-btn-primary" data-np-enquire="${escapeHtml(d.name)}">Enquire with ${escapeHtml(d.shortName)} ↗</button>
            </div>
          </div>
        </article>`;
    })
    .join('\n');

  const prioritiesHtml = settings.strategicPriorities
    .map(
      (p, i) => `
      <div style="padding:14px 0;border-bottom:1px solid rgba(255,255,255,0.12);display:flex;gap:14px;align-items:baseline;">
        <span class="np-mono" style="font-size:12px;color:#D4AA54;">0${i + 1}.</span>
        <span style="font-size:15px;color:#e7e5e4;">${escapeHtml(p)}</span>
      </div>`
    )
    .join('');

  const valuesHtml = CORE_VALUES.map(
    (v, i) => `
      <div style="padding-top:18px;border-top:1px solid rgba(255,255,255,0.15);">
        <div class="np-mono" style="font-size:12px;color:#D4AA54;margin-bottom:4px;">0${i + 1}</div>
        <h4 class="np-display" style="font-size:21px;font-weight:600;color:#fff;margin:0 0 6px;">${escapeHtml(v.title)}</h4>
        <p style="font-size:14px;color:#d6d3d1;margin:0;line-height:1.6;">${escapeHtml(v.description)}</p>
      </div>`
  ).join('');

  const selectOptionsHtml = [
    '<option value="General Corporate Enquiry">General Corporate Enquiry</option>',
    ...divisions.map((d) => `<option value="${escapeHtml(d.name)}">${escapeHtml(d.name)}</option>`),
  ].join('');

  const bodyMarkup = `
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;0,700;1,500&family=IBM+Plex+Mono:wght@400;500&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap" rel="stylesheet" />
<style>${SCOPED_CSS}</style>

<div id="np-site-root" class="np-root">
  <header class="np-header">
    <div class="np-container np-header-inner">
      <a href="#np-top" class="np-brand">
        <span class="np-brand-mark"><img src="${escapeHtml(mainLogoUrl)}" alt="${escapeHtml(settings.shortName)} logo" referrerpolicy="no-referrer" /></span>
        <span class="np-brand-text">${escapeHtml(settings.shortName)}</span>
      </a>
      <nav class="np-nav" aria-label="Primary navigation">
        <a href="#np-divisions">Divisions</a>
        <a href="#np-farm-updates">Farm Updates</a>
        <a href="#np-footprint">Footprint</a>
        <a href="#np-leadership">Leadership</a>
        <a href="#np-contact">Contact</a>
      </nav>
      <div style="display:flex;align-items:center;gap:8px;">
        <a href="#np-contact" class="np-btn-primary np-header-cta">Request Quote</a>
        <button type="button" id="np-mobile-btn" class="np-mobile-toggle" aria-label="Toggle menu">☰</button>
      </div>
    </div>
    <div id="np-mobile-drawer" class="np-mobile-drawer">
      <a href="#np-divisions">Divisions</a>
      <a href="#np-farm-updates">Farm Updates</a>
      <a href="#np-footprint">Footprint</a>
      <a href="#np-leadership">Leadership</a>
      <a href="#np-contact">Contact</a>
    </div>
  </header>

  <section id="np-top">
    <div class="np-container np-hero-wrap">
      <div class="np-hero-grid">
        <div class="np-hero-banner">
          <img class="np-hero-bg" src="${escapeHtml(heroPhotoUrl)}" alt="Accra Ghana Black Star Square and coastline" referrerpolicy="no-referrer" />
          <div class="np-hero-scrim"></div>
          <div class="np-hero-top">
            <div class="np-hero-crest"><img src="${escapeHtml(mainLogoUrl)}" alt="${escapeHtml(settings.companyName)} crest" referrerpolicy="no-referrer" /></div>
            <div style="color:#fff;">
              <div class="np-display" style="font-size:20px;font-weight:600;">${escapeHtml(settings.shortName)}</div>
              <div style="font-size:12px;color:#D4AA54;">Accra &amp; Central Region · Ghana</div>
            </div>
          </div>
          <div class="np-hero-bottom">
            <p style="font-size:13px;font-weight:500;color:#D4AA54;margin:0 0 8px;">${escapeHtml(settings.welcomeGreeting)}</p>
            <h1 class="np-hero-h1">${escapeHtml(settings.heroHeadline)}</h1>
            <p class="np-hero-sub">${escapeHtml(settings.heroSubheadline)}</p>
            <div class="np-hero-actions">
              <a href="#np-divisions" class="np-btn-gold">Explore Our Divisions →</a>
              <a href="https://wa.me/${escapeHtml(settings.primaryPhoneRaw)}?text=${encodeURIComponent(`Akwaaba ${settings.companyName}, I would like to make a business enquiry.`)}" target="_blank" rel="noopener noreferrer" class="np-btn-glass">WhatsApp ${escapeHtml(settings.primaryPhoneDisplay)}</a>
            </div>
          </div>
        </div>
        <div class="np-mosaic">${mosaicHtml}</div>
      </div>

      <div class="np-proof-strip">
        <div class="np-proof-cell">
          <div class="np-mono" style="font-size:18px;font-weight:500;color:#080D1B;">${escapeHtml(divCountStr)}</div>
          <div style="font-size:12px;color:#57534e;margin-top:4px;">Agro-Business, Logistics, Retail &amp; Hospitality</div>
        </div>
        <div class="np-proof-cell">
          <div class="np-mono" style="font-size:18px;font-weight:500;color:#080D1B;">${escapeHtml(settings.estateAcreageLabel)}</div>
          <div style="font-size:12px;color:#57534e;margin-top:4px;">${escapeHtml(settings.estateAcreageDesc)}</div>
        </div>
        <div class="np-proof-cell">
          <div class="np-mono" style="font-size:18px;font-weight:500;color:#080D1B;">02 Regions</div>
          <div style="font-size:12px;color:#57534e;margin-top:4px;">Central Region Cultivation &amp; Greater Accra Trade</div>
        </div>
        <div class="np-proof-cell">
          <div class="np-mono" style="font-size:18px;font-weight:500;color:#080D1B;">${escapeHtml(settings.registrationNo)}</div>
          <div style="font-size:12px;color:#57534e;margin-top:4px;">Registered Ghanaian Enterprise · Est. ${escapeHtml(settings.incorporatedDate)}</div>
        </div>
      </div>
    </div>
    ${KENTE_STRIP_HTML}
  </section>

  <section id="np-divisions" class="np-section">
    <div class="np-container">
      <div class="np-section-header">
        <div>
          <p class="np-kicker">OPERATING DIVISIONS</p>
          <h2 class="np-h2">Complementary Ghanaian ventures built for lasting value.</h2>
        </div>
        <div class="np-tabs" role="tablist">${tabsHtml}</div>
      </div>
      <div id="np-div-grid" class="np-div-grid">${divisionCardsHtml}</div>
    </div>
  </section>

  <section id="np-farm-updates" class="np-section" style="background:#fff;border-top:1px solid #e7e5e4;">
    <div class="np-container">
      <div class="np-section-header">
        <div>
          <p class="np-kicker">CAKE FARMS · MODERN AGRITECH &amp; FIELD JOURNAL</p>
          <h2 class="np-h2">Modernized pineapple &amp; livestock operations in Agona Asafo Odumase.</h2>
        </div>
      </div>
      <div class="np-farm-pillars">
        <div class="np-farm-pillar">
          <div class="np-mono" style="font-size:12px;color:#B58938;">01</div>
          <div style="font-size:14px;font-weight:600;color:#080D1B;margin-top:6px;">Solar Drip Fertigation</div>
          <div style="font-size:12px;color:#57534e;margin-top:4px;line-height:1.5;">Polyethylene mulched beds fed by solar-pumped micro-drip laterals.</div>
        </div>
        <div class="np-farm-pillar">
          <div class="np-mono" style="font-size:12px;color:#B58938;">02</div>
          <div style="font-size:14px;font-weight:600;color:#080D1B;margin-top:6px;">Bio-Secure Livestock Housing</div>
          <div style="font-size:12px;color:#57534e;margin-top:4px;line-height:1.5;">Ventilated slatted pens with automated drinkers and herd health logs.</div>
        </div>
        <div class="np-farm-pillar">
          <div class="np-mono" style="font-size:12px;color:#B58938;">03</div>
          <div style="font-size:14px;font-weight:600;color:#080D1B;margin-top:6px;">Solar Packhouse Grading</div>
          <div style="font-size:12px;color:#57534e;margin-top:4px;line-height:1.5;">Stainless sorting tables, digital scaling, and ventilated Grade-A crates.</div>
        </div>
        <div class="np-farm-pillar">
          <div class="np-mono" style="font-size:12px;color:#B58938;">04</div>
          <div style="font-size:14px;font-weight:600;color:#080D1B;margin-top:6px;">Batch Field Traceability</div>
          <div style="font-size:12px;color:#57534e;margin-top:4px;line-height:1.5;">Documented Agona Asafo Odumase harvest loads linked to Eulogia fleet.</div>
        </div>
      </div>
      <div class="np-farm-grid">${farmCardsHtml}</div>
    </div>
  </section>

  <section id="np-footprint" class="np-dark-band">
    ${KENTE_STRIP_HTML}
    <div class="np-container" style="padding-top:72px;padding-bottom:72px;">
      <div class="np-two-col" style="padding-bottom:48px;border-bottom:1px solid rgba(255,255,255,0.15);">
        <div>
          <div style="display:flex;align-items:center;gap:10px;color:#D4AA54;margin-bottom:12px;">
            ${ADINKRA_SEAL_SVG}
            <span class="np-mono" style="font-size:12px;letter-spacing:0.08em;">GHANAIAN REGIONAL FOOTPRINT</span>
          </div>
          <h2 class="np-display" style="font-size:clamp(1.85rem,3vw,2.75rem);font-weight:600;color:#fff;margin:0;line-height:1.12;">${escapeHtml(settings.footprintTitle)}</h2>
        </div>
        <div style="color:#d6d3d1;font-size:15px;line-height:1.65;">
          <p style="margin:0 0 24px;">${escapeHtml(settings.footprintSummary)}</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:20px;padding-top:18px;border-top:1px solid rgba(255,255,255,0.15);">
            <div>
              <div style="color:#D4AA54;font-weight:600;font-size:14px;margin-bottom:6px;">${escapeHtml(settings.centralRegionTitle)}</div>
              <p style="font-size:13px;margin:0;">${escapeHtml(settings.centralRegionSummary)}</p>
            </div>
            <div>
              <div style="color:#D4AA54;font-weight:600;font-size:14px;margin-bottom:6px;">${escapeHtml(settings.greaterAccraTitle)}</div>
              <p style="font-size:13px;margin:0;">${escapeHtml(settings.greaterAccraSummary)}</p>
            </div>
          </div>
        </div>
      </div>

      <div class="np-two-col" style="padding:48px 0;border-bottom:1px solid rgba(255,255,255,0.15);">
        <div>
          <p class="np-mono" style="font-size:12px;color:#D4AA54;margin:0 0 8px;">CORPORATE VISION</p>
          <p class="np-display" style="font-size:26px;color:#fff;margin:0 0 24px;line-height:1.25;">“${escapeHtml(settings.vision)}”</p>
          <div style="padding-top:20px;border-top:1px solid rgba(255,255,255,0.15);">
            <p class="np-mono" style="font-size:12px;color:#D4AA54;margin:0 0 8px;">CORPORATE MISSION</p>
            <p style="font-size:14px;color:#d6d3d1;margin:0;line-height:1.6;">${escapeHtml(settings.mission)}</p>
          </div>
        </div>
        <div>
          <p class="np-mono" style="font-size:12px;color:#D4AA54;margin:0 0 12px;">STRATEGIC PRIORITIES</p>
          ${prioritiesHtml}
        </div>
      </div>

      <div style="padding-top:48px;">
        <p class="np-mono" style="font-size:12px;color:#D4AA54;margin:0 0 8px;">CORE VALUES</p>
        <h3 class="np-display" style="font-size:28px;color:#fff;margin:0 0 28px;">Principles guiding every partnership</h3>
        <div class="np-values-grid">${valuesHtml}</div>
      </div>
    </div>
    ${KENTE_STRIP_HTML}
  </section>

  <section id="np-leadership" class="np-stone-band">
    <div class="np-container np-two-col">
      <div>
        <p class="np-kicker">LEADERSHIP &amp; GOVERNANCE</p>
        <h2 class="np-h2" style="margin-bottom:14px;">Guided by accountable Ghanaian stewardship.</h2>
        <p style="font-size:15px;color:#44403c;line-height:1.65;margin:0 0 24px;">${escapeHtml(settings.companyName)} is led by committed directors focused on disciplined financial administration, reliable supply chains, and long-term commercial integrity.</p>
        <div class="np-box" style="margin-bottom:18px;">
          <div class="np-mono" style="font-size:12px;color:#B58938;margin-bottom:4px;">01 · ${escapeHtml(settings.founderRole)}</div>
          <h3 class="np-display" style="font-size:24px;margin:0;color:#080D1B;">${escapeHtml(settings.founderName)}</h3>
          <p style="font-size:14px;color:#44403c;margin:10px 0 0;line-height:1.6;">${escapeHtml(settings.founderBio)}</p>
        </div>
        <div class="np-box">
          <div class="np-mono" style="font-size:12px;color:#B58938;margin-bottom:4px;">02 · ${escapeHtml(settings.secretaryRole)}</div>
          <h3 class="np-display" style="font-size:24px;margin:0;color:#080D1B;">${escapeHtml(settings.secretaryName)}</h3>
          <p style="font-size:14px;color:#44403c;margin:10px 0 0;line-height:1.6;">${escapeHtml(settings.secretaryBio)}</p>
        </div>
      </div>
      <div class="np-box">
        <h3 class="np-display" style="font-size:24px;margin:0 0 4px;color:#080D1B;">Registered Corporate Profile</h3>
        <p style="font-size:12px;color:#78716c;margin:0 0 16px;">Verified entity standing in the Republic of Ghana</p>
        <div class="np-dl-row"><span style="color:#78716c;">Registered Name</span><strong style="color:#080D1B;">${escapeHtml(settings.companyName)}</strong></div>
        <div class="np-dl-row"><span style="color:#78716c;">Registration Number</span><strong class="np-mono" style="color:#080D1B;">${escapeHtml(settings.registrationNo)}</strong></div>
        <div class="np-dl-row"><span style="color:#78716c;">Tax Identification (TIN)</span><strong class="np-mono" style="color:#080D1B;">${escapeHtml(settings.tin)}</strong></div>
        <div class="np-dl-row"><span style="color:#78716c;">Company Type</span><strong style="color:#080D1B;">${escapeHtml(settings.companyType)}</strong></div>
        <div class="np-dl-row"><span style="color:#78716c;">Incorporated</span><strong style="color:#080D1B;">${escapeHtml(settings.incorporatedDate)} · ${escapeHtml(settings.registeredIn)}</strong></div>
        <div class="np-dl-row"><span style="color:#78716c;">Registered Office</span><strong style="color:#080D1B;text-align:right;">${escapeHtml(settings.registeredAddress)}</strong></div>
        <div class="np-dl-row"><span style="color:#78716c;">GhanaPost Digital GPS</span><strong class="np-mono" style="color:#080D1B;">${escapeHtml(settings.digitalAddress)}</strong></div>
        <div class="np-dl-row"><span style="color:#78716c;">Postal Address</span><strong style="color:#080D1B;">${escapeHtml(settings.postalAddress)}</strong></div>
        <div class="np-dl-row"><span style="color:#78716c;">Industrial Classification</span><strong style="color:#080D1B;text-align:right;">${escapeHtml(settings.isicCode)}</strong></div>
      </div>
    </div>
  </section>

  <section id="np-contact" class="np-contact-band">
    <div class="np-container np-two-col">
      <div>
        <p class="np-kicker">BUSINESS ENQUIRIES</p>
        <h2 class="np-h2" style="margin-bottom:14px;">Partner with ${escapeHtml(settings.companyName)}.</h2>
        <p style="font-size:15px;color:#44403c;line-height:1.65;margin:0 0 24px;">Reach our team directly by phone, WhatsApp, or enquiry form for agricultural and livestock supply, Accra–Tema logistics, wholesale trading, or hotel amenity contracts.</p>

        <div class="np-phone-card">
          <div>
            <div style="font-size:12px;color:#78716c;">Primary Line &amp; WhatsApp</div>
            <div class="np-mono" style="font-size:18px;font-weight:500;color:#080D1B;">${escapeHtml(settings.primaryPhoneDisplay)}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <a href="tel:+${escapeHtml(settings.primaryPhoneRaw)}" style="padding:8px 14px;font-size:12px;font-weight:600;border:1px solid #d6d3d1;border-radius:6px;background:#FAF9F6;">Call</a>
            <a href="https://wa.me/${escapeHtml(settings.primaryPhoneRaw)}" target="_blank" rel="noopener noreferrer" style="padding:8px 14px;font-size:12px;font-weight:600;border-radius:6px;background:#1B4332;color:#fff;">WhatsApp</a>
          </div>
        </div>

        <div class="np-phone-card">
          <div>
            <div style="font-size:12px;color:#78716c;">Operations &amp; WhatsApp</div>
            <div class="np-mono" style="font-size:18px;font-weight:500;color:#080D1B;">${escapeHtml(settings.secondaryPhoneDisplay)}</div>
          </div>
          <div style="display:flex;gap:8px;">
            <a href="tel:+${escapeHtml(settings.secondaryPhoneRaw)}" style="padding:8px 14px;font-size:12px;font-weight:600;border:1px solid #d6d3d1;border-radius:6px;background:#FAF9F6;">Call</a>
            <a href="https://wa.me/${escapeHtml(settings.secondaryPhoneRaw)}" target="_blank" rel="noopener noreferrer" style="padding:8px 14px;font-size:12px;font-weight:600;border-radius:6px;background:#1B4332;color:#fff;">WhatsApp</a>
          </div>
        </div>

        <div style="padding-top:16px;border-top:1px solid #e7e5e4;font-size:14px;color:#44403c;">
          <p style="margin:0 0 6px;"><strong>Email:</strong> <a href="mailto:${escapeHtml(settings.email)}">${escapeHtml(settings.email)}</a></p>
          <p class="np-mono" style="margin:0 0 8px;font-size:12px;color:#57534e;">cakefarms@neworthprimeltd.com · logistics@neworthprimeltd.com · stores@neworthprimeltd.com · essentials@neworthprimeltd.com</p>
          <p style="margin:0;"><strong>Head Office:</strong> ${escapeHtml(settings.registeredAddress)} (GPS: <span class="np-mono">${escapeHtml(settings.digitalAddress)}</span>)</p>
        </div>
      </div>

      <div class="np-box" style="padding:32px;">
        <form id="np-enquiry-form">
          <h3 class="np-display" style="font-size:24px;margin:0 0 4px;color:#080D1B;">Request a Quotation or Partnership Meeting</h3>
          <p style="font-size:12px;color:#78716c;margin:0 0 20px;padding-bottom:16px;border-bottom:1px solid #e7e5e4;">Select the relevant division and share your supply or transport requirements.</p>
          <div id="np-form-error" style="display:none;padding:10px 14px;margin-bottom:14px;font-size:13px;color:#7f1d1d;background:#fef2f2;border:1px solid #fecaca;border-radius:6px;"></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Full Name *</label>
              <input id="np-f-name" class="np-input" type="text" required placeholder="e.g. Kwame Mensah" />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Organization</label>
              <input id="np-f-org" class="np-input" type="text" placeholder="Optional company or hotel" />
            </div>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:14px;margin-bottom:14px;">
            <div>
              <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Phone or Email *</label>
              <input id="np-f-contact" class="np-input" type="text" required placeholder="+233 24 000 0000" />
            </div>
            <div>
              <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Business Division</label>
              <select id="np-f-division" class="np-input">${selectOptionsHtml}</select>
            </div>
          </div>
          <div style="margin-bottom:18px;">
            <label style="display:block;font-size:12px;font-weight:600;margin-bottom:4px;">Enquiry Details *</label>
            <textarea id="np-f-message" class="np-input" rows="4" required placeholder="Describe quantities, delivery corridor, or hospitality supply specifications..."></textarea>
          </div>
          <button type="submit" class="np-btn-primary">Submit Enquiry</button>
        </form>

        <div id="np-form-success" style="display:none;text-align:center;padding:24px 0;">
          <h3 class="np-display" style="font-size:28px;color:#080D1B;margin:0 0 8px;">Enquiry Ready</h3>
          <p id="np-success-text" style="font-size:14px;color:#57534e;margin:0 0 20px;"></p>
          <div style="display:flex;flex-wrap:wrap;justify-content:center;gap:10px;">
            <a id="np-wa-dispatch" href="#" target="_blank" rel="noopener noreferrer" style="padding:10px 18px;font-size:13px;font-weight:600;background:#1B4332;color:#fff;border-radius:6px;">Send via WhatsApp</a>
            <a id="np-mail-dispatch" href="#" style="padding:10px 18px;font-size:13px;font-weight:600;border:1px solid #d6d3d1;border-radius:6px;background:#FAF9F6;">Open Email Client</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <footer class="np-footer">
    ${KENTE_STRIP_HTML}
    <div class="np-container">
      <div class="np-footer-grid">
        <div style="display:flex;gap:16px;align-items:flex-start;">
          <div style="width:60px;height:60px;background:#080D1B;border:1px solid rgba(255,255,255,0.15);border-radius:6px;padding:4px;flex-shrink:0;">
            <img src="${escapeHtml(mainLogoUrl)}" alt="${escapeHtml(settings.companyName)}" style="width:100%;height:100%;object-fit:contain;" referrerpolicy="no-referrer" />
          </div>
          <div>
            <div class="np-display" style="font-size:20px;font-weight:600;color:#fff;">${escapeHtml(settings.companyName)}</div>
            <p style="font-size:12px;color:#a8a29e;margin:6px 0;">${escapeHtml(settings.tagline)}</p>
            <div class="np-mono" style="font-size:12px;color:#a8a29e;">Reg. ${escapeHtml(settings.registrationNo)} · TIN ${escapeHtml(settings.tin)}</div>
          </div>
        </div>
        <div>
          <div class="np-mono" style="font-size:12px;color:#D4AA54;margin-bottom:10px;">DIVISIONS</div>
          ${divisions.map((d) => `<div style="margin-bottom:6px;font-size:14px;"><a href="#np-divisions">${escapeHtml(d.name)}</a></div>`).join('')}
        </div>
        <div style="font-size:13px;line-height:1.6;">
          <div class="np-mono" style="font-size:12px;color:#D4AA54;margin-bottom:10px;">GHANA OPERATIONS</div>
          <div>${escapeHtml(settings.registeredAddress)}</div>
          <div class="np-mono" style="font-size:12px;color:#a8a29e;">GPS: ${escapeHtml(settings.digitalAddress)} · ${escapeHtml(settings.postalAddress)}</div>
          <div style="margin-top:6px;">Farm Estate: Agona Asafo Odumase, Central Region</div>
          <div class="np-mono" style="font-size:12px;color:#fff;margin-top:6px;">${escapeHtml(settings.primaryPhoneDisplay)} · ${escapeHtml(settings.secondaryPhoneDisplay)}</div>
        </div>
      </div>
      <div style="padding:20px 0;display:flex;flex-wrap:wrap;justify-content:space-between;gap:12px;font-size:12px;color:#a8a29e;">
        <span>© ${new Date().getFullYear()} ${escapeHtml(settings.companyName)}. All rights reserved.</span>
        <span>Accra &amp; Central Region, Republic of Ghana</span>
      </div>
    </div>
  </footer>
</div>

<script>
(function () {
  var root = document.getElementById('np-site-root');
  if (!root) return;

  var mobileBtn = document.getElementById('np-mobile-btn');
  var mobileDrawer = document.getElementById('np-mobile-drawer');
  if (mobileBtn && mobileDrawer) {
    mobileBtn.addEventListener('click', function () {
      mobileDrawer.classList.toggle('open');
    });
    mobileDrawer.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () {
        mobileDrawer.classList.remove('open');
      });
    });
  }

  var tabs = root.querySelectorAll('[data-np-filter]');
  var cards = root.querySelectorAll('[data-np-division]');
  var grid = document.getElementById('np-div-grid');

  function applyFilter(filterId) {
    tabs.forEach(function (t) {
      t.classList.toggle('active', t.getAttribute('data-np-filter') === filterId);
    });
    var visibleCount = 0;
    var singleCard = (filterId !== 'all');
    cards.forEach(function (card) {
      var show = filterId === 'all' || card.getAttribute('data-np-division') === filterId;
      if (show) {
        card.style.display = '';
        visibleCount++;
      } else {
        card.style.display = 'none';
      }
    });
    if (grid) {
      grid.classList.toggle('single', singleCard && visibleCount === 1);
    }
  }

  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      applyFilter(tab.getAttribute('data-np-filter') || 'all');
    });
  });

  root.querySelectorAll('[data-np-jump]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetId = btn.getAttribute('data-np-jump') || 'all';
      applyFilter(targetId);
      var sec = document.getElementById('np-divisions');
      if (sec) sec.scrollIntoView({ behavior: 'smooth' });
    });
  });

  var divSelect = document.getElementById('np-f-division');
  root.querySelectorAll('[data-np-enquire]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var divName = btn.getAttribute('data-np-enquire') || '';
      if (divSelect && divName) divSelect.value = divName;
      var contactSec = document.getElementById('np-contact');
      if (contactSec) contactSec.scrollIntoView({ behavior: 'smooth' });
    });
  });

  var form = document.getElementById('np-enquiry-form');
  var errBox = document.getElementById('np-form-error');
  var successBox = document.getElementById('np-form-success');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var nameEl = document.getElementById('np-f-name');
      var orgEl = document.getElementById('np-f-org');
      var contactEl = document.getElementById('np-f-contact');
      var msgEl = document.getElementById('np-f-message');
      var nameVal = (nameEl && nameEl.value || '').trim();
      var orgVal = (orgEl && orgEl.value || '').trim();
      var contactVal = (contactEl && contactEl.value || '').trim();
      var divVal = (divSelect && divSelect.value) || 'General Corporate Enquiry';
      var msgVal = (msgEl && msgEl.value || '').trim();

      if (nameVal.length < 2 || contactVal.length < 5 || msgVal.length < 10) {
        if (errBox) {
          errBox.textContent = 'Please complete your name, valid phone/email, and enquiry details.';
          errBox.style.display = 'block';
        }
        return;
      }
      if (errBox) errBox.style.display = 'none';

      var companyName = ${JSON.stringify(settings.companyName).replace(/</g, '\\u003c')};
      var primaryPhone = ${JSON.stringify(settings.primaryPhoneRaw).replace(/</g, '\\u003c')};
      var corpEmail = ${JSON.stringify(settings.email).replace(/</g, '\\u003c')};
      var summary = 'Hello ' + companyName + ',\\nDivision: ' + divVal + '\\nName: ' + nameVal + (orgVal ? '\\nOrganization: ' + orgVal : '') + '\\nContact: ' + contactVal + '\\nEnquiry: ' + msgVal;
      var waLink = document.getElementById('np-wa-dispatch');
      var mailLink = document.getElementById('np-mail-dispatch');
      var successText = document.getElementById('np-success-text');
      if (waLink) waLink.setAttribute('href', 'https://wa.me/' + encodeURIComponent(primaryPhone) + '?text=' + encodeURIComponent(summary));
      if (mailLink) mailLink.setAttribute('href', 'mailto:' + corpEmail + '?subject=' + encodeURIComponent('Business Enquiry - ' + divVal) + '&body=' + encodeURIComponent(summary));
      if (successText) successText.textContent = 'Thank you, ' + nameVal + '. Send your ' + divVal + ' enquiry directly via WhatsApp or Email below.';
      form.style.display = 'none';
      if (successBox) successBox.style.display = 'block';
    });
  }
})();
</script>`.trim();

  if (mode === 'embed') {
    return bodyMarkup;
  }

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(settings.companyName)} | Ghanaian Agro-Business, Logistics &amp; Commerce</title>
    <meta name="description" content="${escapeHtml(settings.tagline)}" />
  </head>
  <body style="margin:0;background:#FAF9F6;">
    ${bodyMarkup}
  </body>
</html>`;
}

export function generateSiteBuilderDoc(
  settings: SiteSettingsData,
  divisions: DivisionItem[],
  assetBaseUrl: string,
  mode: 'embed' | 'standalone',
  farmPosts: FarmActivityPost[] = DEFAULT_FARM_ACTIVITIES
): string {
  const fullScript = generateSiteBuilderCode(settings, divisions, assetBaseUrl, mode, farmPosts);
  const heroPhotoUrl = resolveAssetUrl(settings.heroPhoto, assetBaseUrl);
  const mainLogoUrl = resolveAssetUrl(settings.mainLogo, assetBaseUrl);
  const generatedDate = new Date().toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const divisionRows = divisions
    .map(
      (d) => `
      <tr>
        <td style="border:1px solid #d6d3d1;padding:8px;vertical-align:top;"><strong>${escapeHtml(d.index)}. ${escapeHtml(d.name)}</strong><br/><span style="color:#57534e;font-size:11px;">${escapeHtml(d.sector)}</span></td>
        <td style="border:1px solid #d6d3d1;padding:8px;vertical-align:top;">${escapeHtml(d.location)}, ${escapeHtml(d.region)}</td>
        <td style="border:1px solid #d6d3d1;padding:8px;vertical-align:top;font-size:11px;word-break:break-all;">
          <strong>Logo:</strong> ${escapeHtml(resolveAssetUrl(d.logo, assetBaseUrl))}<br/>
          <strong>Photo:</strong> ${escapeHtml(resolveAssetUrl(d.photo, assetBaseUrl))}
        </td>
      </tr>`
    )
    .join('');

  return `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(settings.companyName)} — Website Script Documentation</title>
  <style>
    body { font-family: Calibri, Arial, sans-serif; color: #141824; line-height: 1.5; margin: 36px; }
    h1 { font-family: Georgia, serif; color: #080D1B; font-size: 24pt; margin-bottom: 4pt; border-bottom: 2px solid #B58938; padding-bottom: 6pt; }
    h2 { font-family: Georgia, serif; color: #080D1B; font-size: 16pt; margin-top: 20pt; margin-bottom: 6pt; }
    h3 { color: #1B4332; font-size: 12pt; margin-top: 12pt; margin-bottom: 4pt; }
    p, li { font-size: 10.5pt; }
    table { width: 100%; border-collapse: collapse; margin: 10pt 0; font-size: 9.5pt; }
    th { background: #080D1B; color: #ffffff; text-align: left; padding: 8px; border: 1px solid #080D1B; }
    td { border: 1px solid #d6d3d1; padding: 8px; }
    .meta { color: #57534e; font-size: 9.5pt; margin-bottom: 16pt; }
    pre { background: #f4f4f5; border: 1px solid #d4d4d8; padding: 12px; font-family: Consolas, "Courier New", monospace; font-size: 8pt; white-space: pre-wrap; word-break: break-word; }
  </style>
</head>
<body>
  <h1>${escapeHtml(settings.companyName)} — Website Script &amp; Site Builder Documentation</h1>
  <p class="meta">
    Generated: ${escapeHtml(generatedDate)} &nbsp;|&nbsp;
    Registration No.: ${escapeHtml(settings.registrationNo)} &nbsp;|&nbsp;
    Format: ${mode === 'embed' ? 'Site Builder Embed Snippet' : 'Standalone Full HTML Page'}
  </p>

  <h2>1. Corporate Profile &amp; Active Divisions</h2>
  <p>This document records the complete, self-contained HTML, CSS, and JavaScript code required to reproduce the <strong>${escapeHtml(settings.companyName)}</strong> website inside external site builders or static web hosting.</p>
  <ul>
    <li><strong>Registered Office:</strong> ${escapeHtml(settings.registeredAddress)} (Digital GPS: ${escapeHtml(settings.digitalAddress)})</li>
    <li><strong>Postal Address:</strong> ${escapeHtml(settings.postalAddress)}</li>
    <li><strong>Phone &amp; WhatsApp:</strong> ${escapeHtml(settings.primaryPhoneDisplay)} / ${escapeHtml(settings.secondaryPhoneDisplay)}</li>
    <li><strong>Email:</strong> ${escapeHtml(settings.email)}</li>
    <li><strong>Leadership:</strong> ${escapeHtml(settings.founderName)} (${escapeHtml(settings.founderRole)}) &amp; ${escapeHtml(settings.secretaryName)} (${escapeHtml(settings.secretaryRole)})</li>
  </ul>

  <table>
    <thead>
      <tr>
        <th>Division &amp; Sector</th>
        <th>Location</th>
        <th>Hosted Media Assets</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Corporate Crest &amp; Hero Banner</strong></td>
        <td>Accra, Ghana</td>
        <td style="font-size:11px;word-break:break-all;">
          <strong>Main Logo:</strong> ${escapeHtml(mainLogoUrl)}<br/>
          <strong>Hero Photo:</strong> ${escapeHtml(heroPhotoUrl)}
        </td>
      </tr>
      ${divisionRows}
    </tbody>
  </table>

  <h2>2. How to Paste Into Popular Site Builders</h2>
  <h3>WordPress (Block Editor / Elementor / Classic)</h3>
  <ol>
    <li>Create or edit a page and choose a <strong>Full-Width / Blank Canvas</strong> page template.</li>
    <li>Add a <strong>Custom HTML</strong> block (or Elementor <strong>HTML Widget</strong>).</li>
    <li>Copy the entire code block from <strong>Section 4</strong> below and paste it inside the HTML block.</li>
    <li>Preview and publish. All CSS rules are prefixed with <code>.np-</code> so they will not override your WordPress theme.</li>
  </ol>

  <h3>Wix (Embed HTML / iFrame Widget)</h3>
  <ol>
    <li>In the Wix Editor, click <strong>Add Elements (+) &rarr; Embed Code &rarr; Embed HTML</strong>.</li>
    <li>Switch to <strong>Standalone HTML Page</strong> mode if embedding inside an iFrame, paste the code, and stretch the widget container to full page width and height.</li>
  </ol>

  <h3>Squarespace &amp; Webflow</h3>
  <ol>
    <li>Add a <strong>Code Block</strong> (Squarespace) or <strong>Embed Element</strong> (Webflow) on a full-width section.</li>
    <li>Paste the <strong>Site Builder Embed Snippet</strong> from Section 4 and save.</li>
  </ol>

  <h3>Direct cPanel / Static Web Hosting</h3>
  <ol>
    <li>Choose <strong>Full Standalone HTML Page</strong> mode, save the code as <code>index.html</code>, and upload it to <code>public_html/</code>.</li>
  </ol>

  <h2>3. Script Architecture &amp; Interactive Features</h2>
  <ul>
    <li><strong>Scoped Visual Styling (<code>.np-root</code>, <code>.np-*</code>):</strong> Encapsulates typography (<em>Cormorant Garamond</em>, <em>Plus Jakarta Sans</em>, <em>IBM Plex Mono</em>), responsive mobile/desktop grids, measured contrast scrims, and the Ghanaian Kente &amp; Adinkra SVG motifs.</li>
    <li><strong>Hero Visual Mosaic (<code>[data-np-jump]</code>):</strong> Clicking any of the four division tiles smoothly scrolls to the Divisions section and activates that division's filter tab.</li>
    <li><strong>Division Filter Tabs (<code>[data-np-filter]</code>):</strong> Dynamically switches between the two-column overview grid and single-division spotlight layout.</li>
    <li><strong>Enquiry &amp; WhatsApp Routing (<code>#np-enquiry-form</code>):</strong> Validates visitor inputs client-side and builds pre-filled WhatsApp (<code>https://wa.me/${escapeHtml(settings.primaryPhoneRaw)}</code>) and email (<code>${escapeHtml(settings.email)}</code>) dispatch links.</li>
  </ul>

  <h2>4. Complete Copy-and-Paste Website Script</h2>
  <p>Copy everything inside the box below verbatim:</p>
  <pre>${escapeHtml(fullScript)}</pre>
</body>
</html>`;
}

