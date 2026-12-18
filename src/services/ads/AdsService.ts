import { AppState, Platform } from 'react-native';
import { APP_CONFIG as C } from '../../../config/app.config';
import { db, Settings, store } from '../../store';
type Unit = keyof typeof C.ads.android;
type Full = Exclude<Unit, 'native' | 'banner'>;
export const sdk = () =>
  require('react-native-google-mobile-ads') as typeof import('react-native-google-mobile-ads');
const platform = Platform.OS === 'ios' ? 'ios' : 'android';
const ids = require('../../../app.json')['react-native-google-mobile-ads'];
export function unit(k: Unit, s: Settings) {
  if (
    !C.features.ads ||
    !s.advertise ||
    C.ads.provider !== 'admob' ||
    !ids?.[platform + '_app_id']?.trim()
  )
    return '';
  if (!__DEV__ && !s.test)
    return ids[platform + '_app_id'].startsWith('ca-app-pub-3940256099942544~')
      ? ''
      : C.ads[platform][k].trim();
  const T = sdk().TestIds;
  return {
    banner: T.BANNER,
    interstitial: T.INTERSTITIAL,
    rewarded: T.REWARDED,
    rewardedInterstitial: T.REWARDED_INTERSTITIAL,
    native: T.NATIVE,
    appOpen: T.APP_OPEN,
  }[k];
}
let startup: Promise<boolean> | undefined;
export function init() {
  return (startup ??= (async () => {
    const a = sdk();
    if (!(await a.AdsConsent.gatherConsent()).canRequestAds) return false;
    await a.default().initialize();
    return true;
  })().catch(() => false));
}
export async function privacy() {
  await sdk().AdsConsent.showPrivacyOptionsForm();
  startup = undefined;
}
let loading = false;
export async function display(k: Full, safe: () => boolean) {
  const s = store.getState().s;
  if (
    (db.getNumber('quietUntil') || 0) > Date.now() ||
    !s.placements[k] ||
    loading ||
    !safe()
  )
    return;
  const id = unit(k, s),
    key = k === 'appOpen' ? 'lastOpen' : 'lastAd';
  if (
    !id ||
    Date.now() - (db.getNumber(key) || 0) <
      (k === 'appOpen' ? s.openInterval : s.interval)
  )
    return;
  loading = true;
  try {
    if (!(await init()) || !safe()) return;
    const a = sdk(),
      ad = {
        appOpen: a.AppOpenAd,
        interstitial: a.InterstitialAd,
        rewarded: a.RewardedAd,
        rewardedInterstitial: a.RewardedInterstitialAd,
      }[k].createForAdRequest(id);
    await new Promise<void>(resolve => {
      const listen = ad.addAdEventListener.bind(ad) as (
        event: string,
        callback: () => void,
      ) => () => void;
      const done = () => {
        clearTimeout(timer);
        ad.removeAllListeners();
        resolve();
      };
      const timer = setTimeout(done, 12000);
      listen(a.AdEventType.ERROR, done);
      listen(a.AdEventType.CLOSED, done);
      const rewarded = k.startsWith('rewarded');
      if (rewarded)
        listen(a.RewardedAdEventType.EARNED_REWARD, () =>
          db.set('quietUntil', Date.now() + 3600000),
        );
      listen(
        rewarded ? a.RewardedAdEventType.LOADED : a.AdEventType.LOADED,
        () => {
          if (
            !safe() ||
            AppState.currentState !== 'active' ||
            !unit(k, store.getState().s)
          ) {
            done();
            return;
          }
          clearTimeout(timer);
          db.set(key, Date.now());
          ad.show().catch(done);
        },
      );
      ad.load();
    });
  } catch {
  } finally {
    loading = false;
  }
}
