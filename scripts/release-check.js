const fs = require('fs');
const config = require('../config/release.json');
const units = require('../app.json')['react-native-google-mobile-ads'];
let blockers = 0;
function check(ok, label) {
  console.log(ok ? 'PASS' : 'REVIEW', label);
  if (!ok) blockers++;
}
function https(address) {
  try {
    return new URL(address).protocol === 'https:';
  } catch {
    return false;
  }
}
check(config.publisher.trim(), 'App or publisher name');
check(https(config.supportUrl), 'Public support link');
check(https(config.privacyUrl), 'Hosted privacy policy URL');
if (config.weatherEndpoint)
  check(
    https(config.weatherEndpoint) &&
      !config.weatherEndpoint.includes('api.open-meteo.com/'),
    'Approved weather endpoint',
  );
if (config.addressEndpoint)
  check(
    https(config.addressEndpoint) &&
      !config.addressEndpoint.includes('nominatim.openstreetmap.org'),
    'Approved geocoder endpoint',
  );
if (config.tileTemplate)
  check(
    https(config.tileTemplate) &&
      (!config.tileTemplate.includes('tile.openstreetmap.org') ||
        (config.tileTemplate ===
          'https://tile.openstreetmap.org/{z}/{x}/{y}.png' &&
          config.tileCredit === '© OpenStreetMap contributors')) &&
      ['{z}', '{x}', '{y}'].every(x => config.tileTemplate.includes(x)) &&
      config.tileCredit,
    'Tile template and attribution',
  );
if (config.ads) {
  for (const platform of ['android', 'ios'])
    check(
      /^ca-app-pub-\d+~\d+$/.test(units[platform + '_app_id']) &&
        !units[platform + '_app_id'].includes('3940256099942544'),
      platform + ' publisher ad app ID',
    );
}
if (process.argv.includes('--artifacts')) {
  for (const file of [
    'GPSMapCamera.apk',
    'GPSMapCamera.aab',
    'GPSMapCamera-iOS-unsigned.zip',
  ]) {
    check(
      fs.existsSync('dist/' + file) &&
        fs.statSync('dist/' + file).size > 1000000,
      file,
    );
  }
}
console.log(
  'Manual review remains necessary for permissions, device behavior, signing identities, disclosures and provider rights.',
);
if (blockers) process.exitCode = 1;
