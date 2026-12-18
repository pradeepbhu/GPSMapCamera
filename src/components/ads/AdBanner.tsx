import React, { useEffect, useState } from 'react';
import { View, Text, AppState } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { db, useLocal } from '../../store';
import { display, init, sdk, unit } from '../../services/ads/AdsService';
import { Button } from '../ui';
import type { NativeAd } from 'react-native-google-mobile-ads';
function NativeAdCard({ id }: { id: string }) {
  const [ad, set] = useState<NativeAd>();
  const { NativeAdView, NativeAsset, NativeAssetType, NativeMediaView } = sdk();
  useEffect(() => {
    let live = true,
      created: NativeAd | undefined;
    sdk()
      .NativeAd.createForAdRequest(id)
      .then(v => {
        if (live) {
          created = v;
          set(v);
        } else v.destroy();
      })
      .catch(() => {});
    return () => {
      live = false;
      created?.destroy();
    };
  }, [id]);
  return ad ? (
    <NativeAdView nativeAd={ad}>
      <Text>Advertisement</Text>
      <NativeMediaView style={{ height: 140 }} />
      <NativeAsset assetType={NativeAssetType.HEADLINE}>
        <Text>{ad.headline}</Text>
      </NativeAsset>
    </NativeAdView>
  ) : null;
}
export function AdSlot({ gallery = false }: { gallery?: boolean }) {
  const s = useLocal(v => v.s),
    p = s.placements,
    n = useNavigation(),
    focused = useIsFocused(),
    [ok, set] = useState(false);
  const banner =
      (gallery ? p.galleryBanner : p.homeBanner) && unit('banner', s),
    native = gallery && p.native && unit('native', s);
  useEffect(() => {
    if (!focused || !s.advertise) return;
    if (banner || native) init().then(set);
    const sub = AppState.addEventListener('change', v => {
      if (v === 'active' && !gallery) display('appOpen', () => n.isFocused());
    });
    return () => sub.remove();
  }, [banner, native, focused, gallery, n, s.advertise]);
  if (
    !focused ||
    !s.advertise ||
    (db.getNumber('quietUntil') || 0) > Date.now()
  )
    return null;
  const reward = p.rewarded ? 'rewarded' : 'rewardedInterstitial';
  return (
    <View>
      {ok &&
        banner &&
        React.createElement(sdk().BannerAd, {
          unitId: banner,
          size: sdk().BannerAdSize.BANNER,
        })}
      {ok && native && <NativeAdCard id={native} />}
      {!gallery && p[reward] && !!unit(reward, s) && (
        <Button
          label="Watch ad for 1 hour without ads"
          on={() => display(reward, () => n.isFocused())}
        />
      )}
    </View>
  );
}
