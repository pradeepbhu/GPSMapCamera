// Keep the native ad provider out of builds without a configured app ID.
const ads = require('./app.json')['react-native-google-mobile-ads'] || {};
const platforms = {};
for (const platform of ['ios', 'android']) {
  if (
    !require('./config/release.json').ads ||
    !ads[platform + '_app_id']?.trim()
  )
    platforms[platform] = null;
}
module.exports = {
  dependencies: {
    'react-native-google-mobile-ads': { platforms },
  },
};
