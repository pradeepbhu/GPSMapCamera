import { Thumbnail } from '../components/Thumbnail';
import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  useWindowDimensions,
  ActivityIndicator,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import {
  Camera,
  Settings,
  ArrowUpRight,
  Check,
  LocateFixed,
  Images,
  ShieldCheck,
  ChevronRight,
  Layers,
  Mountain,
  MapPin,
} from 'lucide-react-native';
import {
  Scene,
  Mark,
  Dock,
  Section,
  StampExample,
  IconButton,
} from '../components/design';
import { styles as a, Button, ink, mint, green } from '../components/ui';
import { APP_CONFIG as C } from '../../config/app.config';
import { useLocal, change } from '../store';
import { AdSlot } from '../components/ads/AdBanner';
function Welcome({ n }: { n: any }) {
  const { height } = useWindowDimensions(),
    insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: 'white' }}
      contentContainerStyle={{ flexGrow: 1 }}
    >
      <View
        style={{
          minHeight: Math.max(300, height * 0.46),
          paddingHorizontal: 24,
          paddingTop: insets.top + 18,
          paddingBottom: 45,
          justifyContent: 'space-between',
          flex: 1,
        }}
      >
        <Scene />
        <View style={a.row}>
          <Mark />
          <Text
            style={{
              fontWeight: '800',
              color: 'white',
              fontSize: 20,
              letterSpacing: -0.6,
              textShadowColor: '#0c252977',
              textShadowRadius: 5,
            }}
          >
            {C.name}
          </Text>
        </View>
        <View>
          <View style={[a.row, { marginBottom: 8 }]}>
            <Mountain color={mint} size={17} />
            <Text
              style={{
                fontWeight: '700',
                color: mint,
                fontSize: 11,
                letterSpacing: 2,
              }}
            >
              GPS PHOTOGRAPHY
            </Text>
          </View>
          <Text
            style={{
              color: 'white',
              fontSize: 37,
              fontWeight: '800',
              letterSpacing: -1.25,
            }}
          >
            Keep the place{'\n'}in the picture.
          </Text>
        </View>
      </View>
      <View
        style={{
          backgroundColor: 'white',
          paddingHorizontal: 24,
          paddingTop: 26,
          gap: 18,
          marginTop: -21,
          borderTopLeftRadius: 26,
          borderTopRightRadius: 26,
          paddingBottom: insets.bottom + 16,
        }}
      >
        {[
          {
            Icon: MapPin,
            title: 'Automatic GPS stamps',
            copy: 'GPS works offline. With location access, the app automatically checks online for stamp details when connected.',
          },
          {
            Icon: ShieldCheck,
            title: 'Privacy & storage',
            copy: 'Online providers may receive your coordinates. Gallery copies may sync to the cloud. Both options can be turned off in Settings.',
          },
        ].map(({ Icon, title, copy }) => (
          <View
            key={title}
            style={[a.row, { alignItems: 'flex-start', gap: 13 }]}
          >
            <View
              style={{
                padding: 11,
                backgroundColor: '#e4f6ef',
                borderRadius: 14,
              }}
            >
              <Icon color={green} size={21} />
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[a.text, { fontSize: 16, fontWeight: '800' }]}>
                {title}
              </Text>
              <Text style={a.muted}>{copy}</Text>
            </View>
          </View>
        ))}
        <Button
          active
          icon={ChevronRight}
          label="Get started"
          on={() => change({ started: true, online: true })}
        />
        <Text
          onPress={() => n.navigate('About')}
          style={{
            textAlign: 'center',
            color: green,
            fontSize: 13,
            fontWeight: '600',
          }}
        >
          Privacy policy
        </Text>
      </View>
    </ScrollView>
  );
}
export function Home({ navigation: n }: any) {
  const photos = useLocal(v => v.photos),
    s = useLocal(v => v.s),
    f = C.features,
    { width, height } = useWindowDimensions();
  const [splash, set] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => set(false), 520);
    return () => clearTimeout(timer);
  }, []);
  if (splash)
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: ink,
          alignItems: 'center',
          justifyContent: 'center',
          gap: 18,
        }}
      >
        <Scene />
        <Mark size={76} />
        <Text style={[a.title, { color: 'white' }]}>{C.name}</Text>
        <ActivityIndicator color={mint} />
      </View>
    );
  if (!s.started) return <Welcome n={n} />;
  const shoot = () => n.navigate('Camera'),
    active = s.templates[s.active],
    enabled = s.stamp && s.stamped;
  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={a.page}>
      <View style={[a.row, { paddingHorizontal: 18, paddingVertical: 13 }]}>
        <Mark size={39} />
        <Text style={[a.title, { flex: 1, fontSize: 21 }]}>{C.name}</Text>
        <IconButton
          icon={Settings}
          label="Settings"
          on={() => n.navigate('Settings')}
        />
      </View>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          a.pad,
          { paddingTop: 5, paddingBottom: 22, gap: 14 },
        ]}
      >
        {f.camera && (
          <Pressable
            onPress={shoot}
            accessibilityRole="button"
            accessibilityLabel="Open camera"
            style={({ pressed }) => ({
              height: Math.max(205, Math.min(height * 0.3, 282)),
              backgroundColor: ink,
              borderRadius: 24,
              overflow: 'hidden',
              padding: 19,
              justifyContent: 'space-between',
              opacity: pressed ? 0.88 : 1,
            })}
          >
            <Scene />
            <View
              style={[
                a.row,
                {
                  backgroundColor: '#081c22aa',
                  borderRadius: 28,
                  alignSelf: 'flex-start',
                  paddingHorizontal: 11,
                  paddingVertical: 7,
                  gap: 6,
                },
              ]}
            >
              <LocateFixed size={15} color={mint} />
              <Text style={{ color: 'white', fontSize: 12, fontWeight: '700' }}>
                {s.online ? 'Auto GPS' : 'Offline GPS'}
              </Text>
            </View>
            <View style={[a.row, { alignItems: 'center' }]}>
              <View style={{ flex: 1, gap: 6 }}>
                <Text
                  style={{
                    fontSize: 29,
                    fontWeight: '800',
                    letterSpacing: -1,
                    color: 'white',
                  }}
                >
                  Open camera
                </Text>
                <View style={a.row}>
                  <Layers size={16} color={mint} />
                  <Text
                    numberOfLines={1}
                    style={{ fontSize: 14, color: 'white', flexShrink: 1 }}
                  >
                    {enabled ? active.name : 'Original only'}
                  </Text>
                </View>
              </View>
              <View
                style={{ backgroundColor: mint, padding: 17, borderRadius: 35 }}
              >
                <Camera size={28} color={ink} />
              </View>
            </View>
          </Pressable>
        )}
        <Section
          title="Stamp styles"
          action="View all"
          on={() => n.navigate('Templates')}
        />
        <ScrollView
          key={s.templates.length}
          contentOffset={{
            x:
              Math.max(0, s.active - 1) *
              (Math.min(185, Math.max(135, width * 0.38)) + 10),
            y: 0,
          }}
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -18 }}
          contentContainerStyle={{ paddingHorizontal: 18, gap: 10 }}
        >
          {s.templates.map((t, i) => (
            <Pressable
              key={i}
              style={{
                width: Math.min(185, Math.max(135, width * 0.38)),
                gap: 7,
              }}
              onPress={() => change({ active: i, stamp: true, stamped: true })}
              accessibilityState={{ selected: i === s.active && enabled }}
            >
              <View
                style={{
                  borderRadius: 18,
                  borderWidth: 2,
                  borderColor:
                    i === s.active && enabled ? green : 'transparent',
                  padding: 2,
                }}
              >
                <StampExample small t={t} index={i} />
                {i === s.active && enabled && (
                  <View
                    style={{
                      position: 'absolute',
                      right: 9,
                      top: 9,
                      padding: 3,
                      borderRadius: 16,
                      backgroundColor: green,
                      borderWidth: 1.4,
                      borderColor: 'white',
                    }}
                  >
                    <Check size={13} strokeWidth={3} color="white" />
                  </View>
                )}
              </View>
              <Text
                numberOfLines={1}
                style={{
                  fontWeight: '700',
                  color: i === s.active && enabled ? green : ink,
                  fontSize: 14,
                  paddingLeft: 4,
                }}
              >
                {t.name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
        {f.gallery && (
          <>
            <Section
              title="Recent captures"
              action="Gallery"
              on={() => n.navigate('Gallery')}
            />
            {photos.length ? (
              <View style={a.row}>
                {photos.slice(0, 3).map(p => (
                  <Pressable
                    key={p.id}
                    onPress={() => n.navigate('Details', { id: p.id })}
                    style={{
                      width: '31.4%',
                      borderRadius: 15,
                      overflow: 'hidden',
                      aspectRatio: 1,
                    }}
                  >
                    <Thumbnail
                      item={p}
                      style={{ height: '100%', width: '100%' }}
                    />
                    <View
                      style={{
                        position: 'absolute',
                        bottom: 6,
                        right: 6,
                        borderRadius: 12,
                        padding: 4,
                        backgroundColor: '#0008',
                      }}
                    >
                      <ArrowUpRight color="white" size={14} />
                    </View>
                  </Pressable>
                ))}
              </View>
            ) : (
              <Pressable
                onPress={f.camera ? shoot : () => n.navigate('Gallery')}
                style={[a.card, a.row]}
              >
                <View
                  style={{
                    padding: 12,
                    borderRadius: 15,
                    backgroundColor: '#e1f5ef',
                  }}
                >
                  <Images color={green} />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[a.text, { fontWeight: '700' }]}>
                    No captures yet
                  </Text>
                  <Text style={a.muted}>
                    Your first capture will appear here.
                  </Text>
                </View>
                <ChevronRight color={green} size={18} />
              </Pressable>
            )}
          </>
        )}
        <AdSlot />
      </ScrollView>
      <Dock current="Home" />
    </SafeAreaView>
  );
}
