import {
  choices,
  supportsSatellite,
  missingProvider,
} from '../../config/providers';
import React, { useState } from 'react';
import { View, Text, Alert, Image, Linking } from 'react-native';
import FS from 'react-native-fs';
import { launchImageLibrary } from 'react-native-image-picker';
import {
  Button,
  Page,
  Toggle,
  styles as a,
  Input,
  attempt,
} from '../components/ui';
import { change, useLocal, root, uri, remove } from '../store';
import { APP_CONFIG as C } from '../../config/app.config';
import { clearCache } from '../services/location/LocationService';
import { templates, Stamp } from '../templates';
import { privacy } from '../services/ads/AdsService';
function Choice({
  label,
  v,
  data,
  on,
}: {
  label: string;
  v: any;
  data: any[];
  on: (x: any) => void;
}) {
  return (
    <>
      <Text style={a.muted}>{label}</Text>
      <View style={a.row}>
        {data.map(x => (
          <Button key={x} label={String(x)} active={v === x} on={() => on(x)} />
        ))}
      </View>
    </>
  );
}
export function Templates({ navigation: n }: any) {
  const s = useLocal(v => v.s);
  return (
    <Page>
      {s.templates.map((t, i) => (
        <View key={i} style={[a.card, { backgroundColor: t.background }]}>
          <Text style={[a.title, { color: t.color }]}>{t.name}</Text>
          <Text style={{ color: t.color }}>
            {['address', 'coordinates', 'date', 'weather', 'heading', 'map']
              .filter(k => t[k as keyof Stamp])
              .join(' · ')}
          </Text>
          {t.satellite && !supportsSatellite(s) && (
            <Text style={{ color: t.color }}>
              Street map fallback. Satellite needs a configured satellite
              provider.
            </Text>
          )}
          <View style={a.row}>
            <Button
              active={i === s.active}
              label={i === s.active ? '✓ Selected' : 'Use template'}
              on={() => {
                change({ active: i });
                n.goBack();
              }}
            />
            <Button label="Customize" on={() => n.navigate('Editor', { i })} />
          </View>
        </View>
      ))}
    </Page>
  );
}
export function Editor({ route, navigation: n }: any) {
  const s = useLocal(v => v.s),
    i = route.params.i,
    [t, set] = useState<Stamp>({
      ...s.templates[i],
      name:
        i < templates.length
          ? 'My ' + s.templates[i].name
          : s.templates[i].name,
    });
  function patch(p: Partial<Stamp>) {
    set({ ...t, ...p });
  }
  async function logo() {
    const r = await launchImageLibrary({
      mediaType: 'photo',
      maxHeight: 600,
      maxWidth: 600,
    });
    if (r.didCancel) return;
    const file = r.assets?.[0]?.uri;
    if (!file) throw Error();
    const name = 'logo-' + Date.now() + '.jpg';
    await FS.copyFile(file, root + name);
    patch({ logo: name });
  }
  return (
    <Page>
      <Input
        label="Template name"
        value={t.name}
        on={name => patch({ name })}
      />
      <Input
        label="Company or custom footer"
        value={t.text}
        on={text => patch({ text })}
      />
      <View
        style={[a.card, { backgroundColor: t.background, opacity: t.opacity }]}
      >
        {!!t.logo && (
          <Image
            resizeMode="contain"
            source={{ uri: uri(t.logo) }}
            style={{
              width: t.logoSize * 4,
              height: 65,
              opacity: t.logoOpacity,
              alignSelf: t.logoRight ? 'flex-end' : 'flex-start',
            }}
          />
        )}
        <Text style={{ fontSize: 16 * t.size, color: t.color }}>
          {t.name}
          {'\n'}
          {t.text || new Date().toLocaleString()}
        </Text>
      </View>
      {(
        [
          'address',
          'coordinates',
          'date',
          'heading',
          'weather',
          'map',
          'top',
        ] as const
      ).map(k => (
        <Toggle
          key={k}
          label={k === 'top' ? 'Position at top' : k}
          value={t[k]}
          on={v => patch({ [k]: v })}
        />
      ))}
      <Choice
        label="Text"
        v={t.color}
        data={['#ffffff', '#aaf8cc', '#ffdb71']}
        on={color => patch({ color })}
      />
      <Choice
        label="Panel"
        v={t.background}
        data={['#101d29', '#163960', '#075954', '#532743']}
        on={background => patch({ background })}
      />
      <Choice
        label="Font scale"
        v={t.size}
        data={[0.85, 1, 1.15, 1.3]}
        on={size => patch({ size })}
      />
      <Choice
        label="Panel opacity"
        v={t.opacity}
        data={[0.35, 0.6, 0.8, 1]}
        on={opacity => patch({ opacity })}
      />
      {C.features.customLogo && (
        <Button label="Choose logo" on={() => attempt(logo)} />
      )}
      {!!t.logo && (
        <>
          <Button label="Remove logo" on={() => patch({ logo: '' })} />
          <Toggle
            label="Logo on right"
            value={t.logoRight}
            on={logoRight => patch({ logoRight })}
          />
          <Choice
            label="Logo size"
            v={t.logoSize}
            data={[10, 16, 24]}
            on={logoSize => patch({ logoSize })}
          />
          <Choice
            label="Logo opacity"
            v={t.logoOpacity}
            data={[0.4, 0.7, 1]}
            on={logoOpacity => patch({ logoOpacity })}
          />
        </>
      )}
      <Button
        label="Save and use"
        active
        on={() => {
          const list = s.templates.slice(),
            active = i < templates.length ? list.length : i;
          list[active] = t;
          change({ templates: list, active });
          n.goBack();
        }}
      />
    </Page>
  );
}
export function SettingsScreen({ navigation: n }: any) {
  const s = useLocal(v => v.s),
    photos = useLocal(v => v.photos);
  function field(k: keyof typeof s, label: string, data?: any[]) {
    return data ? (
      <Choice label={label} data={data} v={s[k]} on={v => change({ [k]: v })} />
    ) : (
      <Toggle label={label} value={!!s[k]} on={v => change({ [k]: v })} />
    );
  }
  return (
    <Page>
      <Text style={a.title}>Camera</Text>
      <View style={a.card}>
        {field('front', 'Start with selfie camera')}
        {field('grid', 'Rule of thirds')}
        {field('flash', 'Flash', ['auto', 'off', 'on'])}
        {field('quality', 'JPEG quality', [80, 90, 95, 100])}
        {field('stamp', 'Show and apply stamp')}
        {field('original', 'Keep original')}
        {field('stamped', 'Save stamped copy')}
        <Text style={a.muted}>
          When stamping is off, the original is always saved.
        </Text>
      </View>
      <Button
        label={'Stamp · ' + s.templates[s.active].name}
        on={() => n.navigate('Templates')}
      />
      <Text style={a.title}>Location & time</Text>
      <View style={a.card}>
        {field('accurate', 'High accuracy')}
        {field('offline', 'Reuse last fix and cached data')}
        {field('dms', 'Degrees, minutes and seconds')}
        {field('iso', 'YYYY-MM-DD')}
        {field('h24', '24-hour clock')}
        {field('online', 'Online lookups')}
        <Text style={a.muted}>
          Online lookups share coordinates or map area with selected providers.
        </Text>
        {field('geo', 'Address', choices.geo)}
        {field('showMap', 'Map preview')}
        {field('mapProvider', 'Tiles', choices.map)}
        {field('zoomLevel', 'Map zoom', [12, 15, 17])}
        {field('showWeather', 'Weather')}
        {field('weatherProvider', 'Forecast', choices.weather)}
        {field('celsius', 'Celsius')}
        {missingProvider(s) && (
          <Text style={a.text}>
            Missing key or endpoint. Configure it in config/ before using this
            provider. GPS still works.
          </Text>
        )}
      </View>
      <Button label="Advertising" on={() => n.navigate('Advertising')} />
      <Button label="About & privacy" on={() => n.navigate('About')} />
      <Button
        label="Clear location & map cache"
        on={() =>
          attempt(async () => {
            await clearCache();
            Alert.alert('Cache cleared');
          })
        }
      />
      <Button
        label="Delete local data"
        on={() =>
          Alert.alert(
            'Remove all photos, stamps and location data?',
            'This cannot be undone.',
            [
              { text: 'Cancel' },
              {
                text: 'Delete',
                style: 'destructive',
                onPress: () =>
                  attempt(async () => {
                    await remove(photos);
                    await clearCache();
                    for (const f of await FS.readDir(root))
                      if (/^logo-\d+\.jpg$/.test(f.name))
                        await FS.unlink(f.path);
                    change({
                      templates,
                      active: 0,
                      started: false,
                      online: false,
                      advertise: false,
                    });
                    n.popToTop();
                  }),
              },
            ],
          )
        }
      />
    </Page>
  );
}
export function Advertising() {
  const s = useLocal(v => v.s);
  return (
    <Page>
      <Text style={a.title}>Advertising</Text>
      {!C.features.ads ? (
        <Text style={a.text}>
          Disabled for this build. Configure native IDs and enable ads in
          features.config.ts.
        </Text>
      ) : (
        <>
          <Toggle
            label="Allow ads"
            value={s.advertise}
            on={advertise => change({ advertise })}
          />
          {!__DEV__ && (
            <Toggle
              label="Test units"
              value={s.test}
              on={test => change({ test })}
            />
          )}
          {Object.entries(s.placements).map(([k, v]) => (
            <Toggle
              key={k}
              label={k}
              value={v}
              on={b => change({ placements: { ...s.placements, [k]: b } })}
            />
          ))}
          <Choice
            label="Interstitial interval (ms)"
            v={s.interval}
            data={[180000, 300000, 600000]}
            on={interval => change({ interval })}
          />
          <Choice
            label="App open interval (ms)"
            v={s.openInterval}
            data={[240000, 600000]}
            on={openInterval => change({ openInterval })}
          />
          <Button label="Privacy choices" on={() => attempt(privacy)} />
        </>
      )}
    </Page>
  );
}
export function About() {
  return (
    <Page>
      <Text style={a.title}>
        {C.name} · {C.version}
      </Text>
      <Text style={a.text}>
        Photos and coordinates stay in local app storage until shared or
        deleted. Online services receive your location to find addresses,
        weather and map tiles. Accuracy varies with GPS reception. Shared photos
        and reports can disclose your location.
      </Text>
      <Text style={a.text}>
        {C.maps.credit} · {C.api.weather.default}
      </Text>
      <Button label="Map credits" on={() => Linking.openURL(C.maps.license)} />
      {!!C.privacy && (
        <Button label="Privacy policy" on={() => Linking.openURL(C.privacy)} />
      )}
    </Page>
  );
}
