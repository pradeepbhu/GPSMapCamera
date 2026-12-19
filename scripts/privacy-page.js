const fs = require('fs');
const release = require('../config/release.json');
const sections = require('../config/privacy.json');
if (release.ads)
  throw Error(
    'Review advertising disclosures before generating an ad-supported policy',
  );
const esc = text =>
  text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
const page = `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GPS Map Camera privacy policy</title>
<style>body{background:#f2f6f5;color:#102935;font:17px/1.6 system-ui;margin:auto;max-width:42rem;padding:2rem 1.3rem}h1{line-height:1.2}h2{font-size:1.25rem;margin-top:2rem}a,h2{color:#006958}</style>
<main><strong>${esc(release.publisher)}</strong>
<h1>Privacy policy</h1><p>GPS Map Camera · Version 1.0.0</p>
${sections
  .map(
    ([heading, body]) =>
      '<h2>' + esc(heading) + '</h2><p>' + esc(body) + '</p>',
  )
  .join('\n')}
<p><a href="${esc(release.supportUrl)}">Public support tracker</a></p>
${
  release.supportEmail
    ? '<a href="mailto:' + esc(release.supportEmail) + '">Email support</a>'
    : ''
}
</main></html>`;
fs.mkdirSync('docs', { recursive: true });
fs.writeFileSync('docs/privacy.html', page);
