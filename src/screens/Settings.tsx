import {
  Check,
  Camera,
  MapPin,
  ShieldCheck,
  Trash2,
  Brush,
  Paintbrush,
  Layers,
  ImagePlus,
  SlidersHorizontal,
  Save,
  HardDrive,
  Settings2,
  ChevronRight,
  ExternalLink,
  Megaphone,
} from 'lucide-react-native';
import { Section, Scene, StampExample, Dock, Mark } from '../components/design';
import policy from '../../config/privacy.json';
import {
  choices,
  supportsSatellite,
  missingProvider,
} from '../../config/providers';
import React, { useState } from 'react';
import {
  View,
  Text,
  Alert,
  Pressable,
  Linking,
  useWindowDimensions,
} from 'react-native';
import FS from 'react-native-fs';
import { launchImageLibrary } from 'react-native-image-picker';
import {
  Button,
  Page,
  Toggle,
  styles as a,
  green,
  paper,
  ink,
  Input,
  attempt,
} from '../components/ui';
import { reset, change, useLocal, root, remove } from '../store';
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
  const color = String(data[0]).startsWith('#');
  return (
    <View style={{ gap: 9 }}>
      <View style={a.row}>
        <Text style={[a.text, { fontWeight: '600', flex: 1 }]}>{label}</Text>
        {color && <Text style={a.muted}>{String(v).toUpperCase()}</Text>}
      </View>
      <View style={[a.row, { gap: 7 }]}>
        {data.map(x =>
          color ? (
            <Pressable
              key={x}
              accessibilityLabel={label + ' ' + x}
              accessibilityState={{ selected: v === x }}
              onPress={() => on(x)}
              style={{
                padding: 3,
                borderRadius: 25,
                borderWidth: 2,
                borderColor: x === v ? green : '#dbe7e6',
              }}
            >
              <View
                style={{
                  width: 34,
                  height: 34,
                  backgroundColor: x,
                  borderRadius: 20,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {v === x && (
                  <Check size={18} color={label === 'Text' ? ink : 'white'} />
                )}
              </View>
            </Pressable>
          ) : (
            <Pressable
              key={x}
              onPress={() => on(x)}
              accessibilityRole="button"
              accessibilityState={{ selected: v === x }}
              style={{
                flexGrow: 1,
                paddingHorizontal: 10,
                paddingVertical: 12,
                backgroundColor: v === x ? '#daf3e9' : '#eff3f4',
                borderRadius: 12,
                borderColor: v === x ? '#8bcebc' : 'transparent',
                borderWidth: 1,
              }}
            >
              <Text
                style={{
                  fontWeight: '700',
                  textAlign: 'center',
                  color: v === x ? green : ink,
                  textTransform: 'capitalize',
                  fontSize: 13,
                }}
              >
                {label.includes('opacity')
                  ? Math.round(x * 100) + '%'
                  : label.includes('interval')
                  ? x / 60000 + ' min'
                  : label === 'Font scale'
                  ? x + '×'
                  : String(x)}
              </Text>
            </Pressable>
          ),
        )}
      </View>
    </View>
  );
}
const available = (k: string) =>
  k === 'map' ? C.features.maps : k === 'weather' ? C.features.weather : true;
export function Templates({ navigation: n }: any) {
  const s = useLocal(v => v.s);
  return (
    <View style={a.page}>
      <Page>
        <Text style={a.muted}>
          Sample photos show how each stamp looks. Customize a style to save
          your own version.
        </Text>
        {s.templates.map((t, i) => {
          const selected = i === s.active && s.stamp && s.stamped;
          return (
            <View
              key={i}
              style={[
                a.card,
                { padding: 10, gap: 12 },
                selected && { borderColor: green, borderWidth: 1.5 },
              ]}
            >
              <Pressable onPress={() => n.navigate('Editor', { i })}>
                <StampExample t={t} index={i} />
              </Pressable>
              <View style={[a.row, { paddingHorizontal: 4 }]}>
                <Text style={[a.title, { fontSize: 18, flex: 1 }]}>
                  {t.name}
                </Text>
                {selected && (
                  <View style={[a.row, { gap: 4 }]}>
                    <Check size={16} color={green} />
                    <Text style={{ fontWeight: '700', color: green }}>
                      Active
                    </Text>
                  </View>
                )}
              </View>
              {t.satellite && !supportsSatellite(s) && (
                <Text style={a.muted}>
                  {C.features.maps
                    ? 'Standard map shown without satellite coverage.'
                    : 'Map imagery is unavailable in this edition.'}
                </Text>
              )}
              <View style={[a.row, { padding: 2 }]}>
                <View style={{ flex: 1 }}>
                  <Button
                    icon={Brush}
                    label="Customize"
                    on={() => n.navigate('Editor', { i })}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Button
                    active
                    icon={selected ? Check : Layers}
                    label={selected ? 'Done' : 'Use style'}
                    on={() => {
                      change({ active: i, stamp: true, stamped: true });
                      n.goBack();
                    }}
                  />
                </View>
              </View>
            </View>
          );
        })}
      </Page>
      {n.getState().routes[n.getState().index - 1]?.name === 'Home' && (
        <Dock current="Templates" />
      )}
    </View>
  );
}
export function Editor({ route, navigation: n }: any) {
  const s = useLocal(v => v.s),
    { height } = useWindowDimensions(),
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
    <Page sticky={height > 680}>
      <View style={{ backgroundColor: paper, paddingBottom: 9, gap: 6 }}>
        <StampExample t={t} index={i} />
        <Text style={a.muted}>
          Sample preview · Your location is added at capture.
        </Text>
      </View>
      <Section title="Stamp details" icon={Layers} />
      <View style={a.card}>
        <Text style={a.muted}>Style name</Text>
        <Input
          label="Template name"
          value={t.name}
          on={name => patch({ name })}
        />
        <Text style={a.muted}>Watermark</Text>
        <Input
          label="Company or custom footer"
          value={t.text}
          on={text => patch({ text })}
        />
      </View>
      <Section title="Visible fields" icon={SlidersHorizontal} />
      <View style={a.card}>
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
        )
          .filter(available)
          .map(k => (
            <Toggle
              key={k}
              label={
                {
                  date: 'Date and time',
                  coordinates: 'Coordinates',
                  heading: 'Compass heading',
                  weather: 'Weather',
                  address: 'Address',
                  map: 'Map preview',
                  top: 'Position at top',
                }[k]
              }
              value={t[k]}
              on={v => patch({ [k]: v })}
            />
          ))}
      </View>
      <Section title="Appearance" icon={Paintbrush} />
      <View style={a.card}>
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
      </View>
      {C.features.customLogo && <Section title="Logo" icon={ImagePlus} />}
      {C.features.customLogo && (
        <Button icon={ImagePlus} label="Choose logo" on={() => attempt(logo)} />
      )}
      {!!t.logo && (
        <>
          <Button
            danger
            icon={Trash2}
            label="Remove logo"
            on={() => patch({ logo: '' })}
          />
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
        icon={Save}
        label="Save and use"
        active
        on={() => {
          if (!t.name.trim()) {
            Alert.alert('Enter a style name');
            return;
          }
          const list = s.templates.slice(),
            active = i < templates.length ? list.length : i;
          list[active] = t;
          change({ templates: list, active, stamp: true, stamped: true });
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
      <Pressable
        onPress={() => n.navigate('Templates')}
        style={{
          padding: 18,
          borderRadius: 19,
          overflow: 'hidden',
          minHeight: 135,
          justifyContent: 'flex-end',
        }}
      >
        <Scene />
        <View style={a.row}>
          <Layers size={19} color="white" />
          <Text
            style={{
              fontWeight: '700',
              color: 'white',
              fontSize: 12,
              letterSpacing: 1.2,
            }}
          >
            ACTIVE STAMP
          </Text>
        </View>
        <View style={[a.row, { marginTop: 5 }]}>
          <Text style={[a.title, { color: 'white', flex: 1 }]}>
            {s.stamp && s.stamped
              ? s.templates[s.active].name
              : 'Original only'}
          </Text>
          <ChevronRight color="white" />
        </View>
      </Pressable>
      <Section title="Camera" icon={Camera} />
      <View style={a.card}>
        {field('front', 'Start with selfie camera')}
        {field('grid', 'Rule of thirds')}
        {field('flash', 'Flash', ['auto', 'off', 'on'])}
        {field('quality', 'JPEG quality', [80, 90, 95, 100])}
        {field('stamp', 'Show and apply stamp')}
      </View>
      <Section title="Storage" icon={HardDrive} />
      <View style={a.card}>
        {field('saveToGallery', 'Save photos to phone gallery')}
        <Text style={a.muted}>
          Gallery copies can include GPS stamps and may sync to your cloud
          account. Deleting an app photo keeps the gallery copy.
        </Text>
        {field('original', 'Keep original')}
        {field('stamped', 'Save stamped copy')}
        <Text style={a.muted}>
          When stamping is off, the original is always saved.
        </Text>
      </View>
      <Section title="Location & time" icon={MapPin} />
      <View style={a.card}>
        {field('accurate', 'High accuracy')}
        {field('offline', 'Reuse last fix and cached data')}
        {field('dms', 'Degrees, minutes and seconds')}
        {field('iso', 'YYYY-MM-DD')}
        {field('h24', '24-hour clock')}
        {field('online', 'Automatic online lookups')}
        <Text style={a.muted}>
          GPS works offline. When connected, the app can fill in additional
          stamp details. Turn this off to stay offline. {C.lookupDescription}
        </Text>
        {field('geo', 'Address', choices.geo)}
        {C.features.maps && (
          <>
            {field('showMap', 'Map preview')}
            {field('mapProvider', 'Tiles', choices.map)}
            {field('zoomLevel', 'Map zoom', [12, 15, 17])}
          </>
        )}
        {C.features.weather && (
          <>
            {field('showWeather', 'Weather')}
            {field('weatherProvider', 'Forecast', choices.weather)}
            {field('celsius', 'Celsius')}
          </>
        )}
        {missingProvider(s) && (
          <Text style={a.text}>
            Missing key or endpoint. Configure it in config/ before using this
            provider. GPS still works.
          </Text>
        )}
      </View>
      {C.features.ads && (
        <Button
          icon={Megaphone}
          label="Advertising"
          on={() => n.navigate('Advertising')}
        />
      )}
      <Section title="App & data" icon={Settings2} />
      <Button
        icon={ShieldCheck}
        label="About & privacy"
        on={() => n.navigate('About')}
      />
      <Button
        icon={Brush}
        label="Clear location & map cache"
        on={() =>
          attempt(async () => {
            await clearCache();
            Alert.alert('Cache cleared');
          })
        }
      />
      <Button
        danger
        icon={Trash2}
        label="Delete local data"
        on={() =>
          Alert.alert(
            'Remove all photos, videos, stamps and location data?',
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
                      if (
                        /^(logo-)?\d+(-original|-small)?\.(jpg|mp4)$/.test(
                          f.name,
                        )
                      )
                        await FS.unlink(f.path);
                    reset();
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
      <Section title="Ad preferences" icon={Megaphone} />
      {!C.features.ads ? (
        <Text style={a.text}>This edition is ad-free.</Text>
      ) : (
        <>
          <View style={a.card}>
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
          </View>
          <Section title="Placements" icon={Layers} />
          <View style={a.card}>
            {Object.entries(s.placements).map(([k, v]) => (
              <Toggle
                key={k}
                label={k
                  .replace(/([A-Z])/g, ' $1')
                  .replace(/^./, x => x.toUpperCase())}
                value={v}
                on={b => change({ placements: { ...s.placements, [k]: b } })}
              />
            ))}
          </View>
          <Section title="Frequency" icon={SlidersHorizontal} />
          <View style={a.card}>
            <Choice
              label="Interstitial interval"
              v={s.interval}
              data={[180000, 300000, 600000]}
              on={interval => change({ interval })}
            />
            <Choice
              label="App open interval"
              v={s.openInterval}
              data={[240000, 600000]}
              on={openInterval => change({ openInterval })}
            />
          </View>
          <Button
            icon={ShieldCheck}
            label="Privacy choices"
            on={() => attempt(privacy)}
          />
        </>
      )}
    </Page>
  );
}
export function About() {
  return (
    <Page>
      <View
        style={{
          borderRadius: 22,
          overflow: 'hidden',
          padding: 20,
          gap: 14,
          minHeight: 195,
          justifyContent: 'flex-end',
        }}
      >
        <Scene />
        <Mark size={49} />
        <View>
          <Text style={[a.title, { color: 'white' }]}>{C.name}</Text>
          <Text style={{ color: 'white', marginTop: 3 }}>
            Version {C.version}
          </Text>
        </View>
      </View>
      <Section title="Privacy policy" icon={ShieldCheck} />
      {policy.map(([title, description], i) =>
        C.features.ads && i === policy.length - 1 ? null : (
          <View key={title} style={a.card}>
            <Text style={[a.text, { fontWeight: '700' }]}>{title}</Text>
            <Text style={a.text}>{description}</Text>
          </View>
        ),
      )}
      {C.features.maps && (
        <Button
          label={C.maps.credit}
          on={() => attempt(() => Linking.openURL(C.maps.license))}
        />
      )}
      <Button
        icon={ExternalLink}
        label="Support · public issue tracker"
        on={() => attempt(() => Linking.openURL(C.supportUrl))}
      />
      {!!C.support && (
        <Button
          label="Contact support"
          on={() => attempt(() => Linking.openURL('mailto:' + C.support))}
        />
      )}
      {!!C.privacy && (
        <Button
          label="Online privacy policy"
          on={() => attempt(() => Linking.openURL(C.privacy))}
        />
      )}
    </Page>
  );
}
