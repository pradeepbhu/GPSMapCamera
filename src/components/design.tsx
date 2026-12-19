import stampIcon from '../../config/stampIcon.json';
import { APP_CONFIG as brand } from '../../config/app.config';
import React from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  ImageSourcePropType,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Svg, {
  Defs,
  LinearGradient,
  Stop,
  Rect,
  Path,
  Circle,
} from 'react-native-svg';
import {
  House,
  Images,
  Camera,
  MapPinned,
  Layers,
  ArrowLeft,
  ChevronRight,
  MapPin,
  Navigation2,
  type LucideIcon,
} from 'lucide-react-native';
import { features } from '../../config/features.config';
import { styles as a, ink, green, paper, muted, Button } from './ui';
import type { Stamp } from '../templates';
import { uri } from '../store';
export const pictures = [
  require('../../assets/alpine.jpg'),
  require('../../assets/coast.jpg'),
  require('../../assets/palace.jpg'),
];
export function Mark({ size = 38 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 48 48">
      <Rect width={48} height={48} rx={15} fill={green} />
      <Path
        fill="#fff"
        d="M24 7a13.5 13.5 0 0 0-13.5 13.5C10.5 30 24 41 24 41s13.5-11 13.5-20.5A13.5 13.5 0 0 0 24 7Z"
      />
      <Circle cx={24} cy={21} r={9.5} fill={green} />
      <Circle cx={24} cy={21} r={6} fill="#94ffcd" />
      <Circle cx={27} cy={18} r={2.5} fill="#fff" />
    </Svg>
  );
}
export function Scene({
  source = pictures[0],
  children,
}: {
  source?: ImageSourcePropType;
  children?: React.ReactNode;
}) {
  return (
    <View
      style={{ ...StyleSheet.absoluteFillObject, backgroundColor: ink }}
      pointerEvents="none"
    >
      <Image source={source} style={{ width: '100%', height: '100%' }} />
      <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
        <Defs>
          <LinearGradient id="shadow" x1="0" y1="0" x2="0%" y2="100%">
            <Stop offset="0" stopColor="#032422" stopOpacity={0.17} />
            <Stop offset="33%" stopColor="#08161c" stopOpacity={0.02} />
            <Stop offset="100%" stopColor="#021b1b" stopOpacity={0.93} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#shadow)" />
      </Svg>
      {children}
    </View>
  );
}
export function IconButton({
  icon: Icon,
  on,
  label,
  dark = false,
}: {
  icon: LucideIcon;
  on: () => void;
  label: string;
  dark?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={on}
      style={({ pressed }) => ({
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: dark ? '#08172095' : '#e8f0ef',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: pressed ? 0.55 : 1,
      })}
    >
      <Icon size={21} color={dark ? 'white' : ink} />
    </Pressable>
  );
}
export function Header({ navigation, route }: any) {
  const { top } = useSafeAreaInsets();
  const names: Record<string, string> = {
    Preview: 'Preview',
    Details: 'Details',
    Editor: 'Edit stamp',
    About: 'About & privacy',
    History: 'Location history',
    Templates: 'Stamp templates',
  };
  return (
    <View
      style={{
        backgroundColor: paper,
        paddingTop: top + 6,
        paddingHorizontal: 18,
        paddingBottom: 8,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 14,
      }}
    >
      <IconButton
        icon={ArrowLeft}
        label="Go back"
        on={() => navigation.goBack()}
      />
      <Text numberOfLines={1} style={[a.title, { flex: 1, fontSize: 22 }]}>
        {names[route.name] || route.name}
      </Text>
    </View>
  );
}
const tabs = [
  { key: 'Home', icon: House, label: 'Home' },
  { key: 'Gallery', icon: Images, label: 'Gallery' },
  { key: 'Camera', icon: Camera, label: 'Camera' },
  { key: 'History', icon: MapPinned, label: 'History' },
  { key: 'Templates', icon: Layers, label: 'Stamps' },
];
export function Dock({ current }: { current: string }) {
  const { bottom } = useSafeAreaInsets(),
    n = useNavigation<any>();
  return (
    <View
      style={{
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#e3eae9',
        flexDirection: 'row',
        paddingBottom: Math.max(9, bottom),
        paddingTop: 8,
      }}
    >
      {tabs
        .filter(
          t =>
            !(
              (t.key === 'Camera' && !features.camera) ||
              (t.key === 'Gallery' && !features.gallery) ||
              (t.key === 'History' && !features.history)
            ),
        )
        .map(({ key, icon: Icon, label }) => {
          const active = current === key,
            shot = key === 'Camera',
            color = active ? green : muted;
          return (
            <Pressable
              key={key}
              accessibilityLabel={label}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              onPress={() => {
                if (active) return;
                if (key === 'Home') n.popToTop();
                else if (shot || current === 'Home') n.navigate(key);
                else n.replace(key);
              }}
              style={({ pressed }) => ({
                alignItems: 'center',
                flex: 1,
                justifyContent: 'center',
                gap: 4,
                opacity: pressed ? 0.55 : 1,
              })}
            >
              <View
                style={
                  shot
                    ? { backgroundColor: green, padding: 14, borderRadius: 30 }
                    : undefined
                }
              >
                <Icon
                  size={shot ? 25 : 22}
                  strokeWidth={active ? 2.5 : 1.9}
                  color={shot ? 'white' : color}
                />
              </View>
              {!shot && (
                <Text
                  style={{
                    fontSize: 11,
                    fontWeight: active ? '800' : '600',
                    color,
                  }}
                >
                  {label}
                </Text>
              )}
            </Pressable>
          );
        })}
    </View>
  );
}
export function Section({
  title,
  icon: Icon,
  action,
  on,
}: {
  title: string;
  icon?: LucideIcon;
  action?: string;
  on?: () => void;
}) {
  return (
    <View style={[a.row, { marginTop: 5 }]}>
      {Icon && <Icon size={20} color={green} />}
      <Text style={[a.title, { flex: 1, fontSize: 19, letterSpacing: -0.55 }]}>
        {title}
      </Text>
      {on && (
        <Pressable hitSlop={8} style={[a.row, { gap: 2 }]} onPress={on}>
          <Text style={{ fontWeight: '700', fontSize: 13, color: green }}>
            {action}
          </Text>
          <ChevronRight color={green} size={15} />
        </Pressable>
      )}
    </View>
  );
}
export function Empty({
  icon: Icon,
  title,
  hint,
  action,
  on,
}: {
  icon: LucideIcon;
  title: string;
  hint: string;
  action: string;
  on: () => void;
}) {
  return (
    <View
      style={[a.card, { alignItems: 'center', paddingVertical: 30, gap: 13 }]}
    >
      <View
        style={{ borderRadius: 32, padding: 16, backgroundColor: '#e3f6ef' }}
      >
        <Icon size={30} color={green} />
      </View>
      <Text style={[a.title, { fontSize: 19 }]}>{title}</Text>
      <Text style={[a.muted, { textAlign: 'center', maxWidth: 270 }]}>
        {hint}
      </Text>
      <Button label={action} active on={on} />
    </View>
  );
}
export function StampBrand({ small = false }: { small?: boolean }) {
  const size = small ? 10 : 16;
  return (
    <View
      style={{
        alignSelf: 'flex-end',
        flexDirection: 'row',
        alignItems: 'center',
        gap: small ? 3 : 5,
        backgroundColor: '#080c10cc',
        paddingHorizontal: small ? 4 : 7,
        paddingVertical: small ? 2 : 4,
        borderTopLeftRadius: 7,
        borderTopRightRadius: 7,
      }}
    >
      <Image
        source={{ uri: 'data:image/png;base64,' + stampIcon.png }}
        style={{ width: size, height: size, borderRadius: size / 5 }}
      />
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.2}
        style={{ fontSize: small ? 7 : 11, color: 'white', fontWeight: '500' }}
      >
        {brand.name}
      </Text>
    </View>
  );
}
export function StampExample({
  t,
  index,
  small = false,
}: {
  t: Stamp;
  index: number;
  small?: boolean;
}) {
  const id = index % 3;
  const logo = !!t.logo && (
    <Image
      source={{ uri: uri(t.logo) }}
      style={{
        width: small ? 22 : t.logoSize * 2.5,
        height: small ? 23 : 47,
        opacity: t.logoOpacity,
      }}
      resizeMode="contain"
    />
  );
  const sz = small ? 7.5 : 12 * t.size;
  const tint =
    t.background +
    Math.round(t.opacity * 255)
      .toString(16)
      .padStart(2, '0');
  return (
    <View
      style={{
        overflow: 'hidden',
        borderRadius: small ? 13 : 19,
        height: small ? 96 : 200,
        backgroundColor: ink,
        justifyContent: t.top ? 'flex-start' : 'flex-end',
      }}
    >
      <Image
        source={pictures[id]}
        style={{
          ...StyleSheet.absoluteFillObject,
          width: '100%',
          height: '100%',
        }}
      />
      <StampBrand small={small} />
      <View
        style={{
          padding: small ? 6 : 12,
          backgroundColor: tint,
          flexDirection: 'row',
          alignItems: 'center',
          gap: small ? 5 : 9,
        }}
      >
        {!t.logoRight && logo}
        {t.map && features.maps && (
          <View
            style={{
              padding: small ? 5 : 10,
              backgroundColor: '#def7ea',
              borderRadius: 7,
            }}
          >
            <MapPin color={green} size={small ? 13 : 24} />
          </View>
        )}
        <View style={{ flex: 1, gap: 1 }}>
          {t.address && (
            <Text
              numberOfLines={1}
              style={{ fontSize: sz + 1, color: t.color, fontWeight: '800' }}
            >
              {['Himalayas, India', 'Pacific Coast, USA', 'Jaipur, India'][id]}
            </Text>
          )}
          {t.coordinates && (
            <Text numberOfLines={1} style={{ fontSize: sz, color: t.color }}>
              {
                [
                  '32.24° N   77.18° E',
                  '36.27° N   121.81° W',
                  '26.92° N   75.82° E',
                ][id]
              }
            </Text>
          )}
          {t.date && !small && (
            <Text style={{ fontSize: sz, color: t.color }}>
              {new Date().toLocaleDateString()} 08:24 AM
            </Text>
          )}
          {!small && (t.heading || (t.weather && features.weather)) && (
            <View style={[a.row, { gap: 4 }]}>
              {t.heading && <Navigation2 size={12} color={t.color} />}
              <Text style={{ color: t.color, fontSize: sz }}>
                {t.heading ? 'NE 45°  ' : ''}
                {features.weather && t.weather ? 'Sunny · 24°C' : ''}
              </Text>
            </View>
          )}
          {!!t.text && (
            <Text
              numberOfLines={2}
              style={{ color: t.color, fontSize: sz, fontWeight: '700' }}
            >
              {t.text}
            </Text>
          )}
        </View>
        {t.logoRight && logo}
      </View>
    </View>
  );
}
