const units = {
  banner: '',
  interstitial: '',
  rewarded: '',
  rewardedInterstitial: '',
  appOpen: '',
  native: '',
};
export const ads = {
  provider: 'admob',
  android: { ...units },
  ios: { ...units },
  test: __DEV__,
  interval: 180000,
  openInterval: 240000,
  placements: {
    homeBanner: false,
    galleryBanner: false,
    native: false,
    interstitial: false,
    rewarded: false,
    rewardedInterstitial: false,
    appOpen: false,
  },
};
