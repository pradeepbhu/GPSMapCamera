import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  AppState,
  Text,
  Image,
  Pressable,
  Alert,
  Linking,
  StyleSheet,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useCameraFormat,
} from 'react-native-vision-camera';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  SwitchCamera,
  Layers,
  Settings,
  Images,
  Zap,
} from 'lucide-react-native';
import { features } from '../../config/features.config';
import { useLocal, uri } from '../store';
import { useFix } from '../services/location/useFix';
import { save } from '../services/photo/PhotoComposer';
import { lines } from '../services/format';
import { Button, MapTile, ink, mint, styles } from '../components/ui';
export function CameraScreen({ navigation: n }: any) {
  const s = useLocal(v => v.s),
    last = useLocal(v => v.photos[0]),
    t = s.templates[s.active];
  const [front, flip] = useState(s.front),
    [flash, setFlash] = useState(s.flash),
    [zoom, setZoom] = useState(1),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false),
    [now, tick] = useState(Date.now),
    [fg, setFg] = useState(AppState.currentState === 'active'),
    [focus, mark] = useState<{ x: number; y: number }>();
  const lock = useRef(false),
    cam = useRef<Camera>(null),
    { hasPermission, requestPermission } = useCameraPermission(),
    device = useCameraDevice(front ? 'front' : 'back'),
    focused = useIsFocused(),
    active = focused && fg && hasPermission;
  const format = useCameraFormat(device, [{ photoResolution: 'max' }]);
  const { fix, direction, status, refresh } = useFix(active, s);
  useEffect(() => {
    const sub = AppState.addEventListener('change', v => setFg(v === 'active')),
      back = BackHandler.addEventListener(
        'hardwareBackPress',
        () => lock.current,
      );
    return () => {
      sub.remove();
      back.remove();
    };
  }, []);
  useEffect(() => {
    if (!active) return;
    const i = setInterval(() => tick(Date.now()), 1000);
    return () => clearInterval(i);
  }, [active]);
  useEffect(() => {
    if (!focus) return;
    const i = setTimeout(() => mark(undefined), 900);
    return () => clearTimeout(i);
  }, [focus]);
  async function shoot() {
    if (!ready || !cam.current || lock.current) return;
    lock.current = true;
    setBusy(true);
    try {
      const time = Date.now();
      const file = await cam.current.takePhoto({
        flash: device?.hasFlash ? flash : 'off',
      });
      const r = await save(
        file,
        s,
        time,
        fix && { ...fix, cached: fix.cached || time - fix.time > 60000 },
        direction,
      );
      if (r.warning)
        Alert.alert(
          'Original saved',
          'Stamp failed. Check free space and memory.',
        );
      n.navigate('Preview', { id: r.id });
    } catch {
      Alert.alert(
        'Cannot save photo',
        'Check camera availability and free storage, then try again.',
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  if (!hasPermission)
    return (
      <View style={[styles.pad, { flex: 1, justifyContent: 'center' }]}>
        <Text style={styles.title}>Camera access</Text>
        <Text style={styles.text}>
          Allow the camera to take photos. Location is optional and only used
          while shooting.
        </Text>
        <Button
          label="Allow camera"
          on={() =>
            requestPermission().then(ok => {
              if (!ok) Linking.openSettings();
            })
          }
        />
        <Button label="Back" on={() => n.goBack()} />
      </View>
    );
  if (!device)
    return (
      <View style={styles.pad}>
        <Text style={styles.title}>Camera unavailable</Text>
        <Button label="Switch camera" on={() => flip(!front)} />
        <Button label="Back" on={() => n.goBack()} />
      </View>
    );
  const logo = !!t.logo && (
    <Image
      resizeMode="contain"
      style={{
        width: t.logoSize * 3,
        height: 58,
        opacity: t.logoOpacity,
      }}
      source={{ uri: uri(t.logo) }}
    />
  );
  const row = [
    styles.row,
    {
      justifyContent: 'space-between' as const,
      padding: 14,
      backgroundColor: '#071920b5',
    },
  ];
  return (
    <View style={{ flex: 1, backgroundColor: 'black' }}>
      {focused && (
        <Camera
          ref={cam}
          style={StyleSheet.absoluteFill}
          device={device}
          format={format}
          photo
          photoQualityBalance="quality"
          outputOrientation="device"
          isActive={active}
          zoom={Math.max(
            device.minZoom,
            Math.min(zoom * device.neutralZoom, device.maxZoom),
          )}
          onInitialized={() => setReady(true)}
          onError={() =>
            Alert.alert(
              'Camera unavailable',
              'Close other camera apps and retry.',
            )
          }
        />
      )}
      <SafeAreaView
        style={{ flex: 1, paddingVertical: 8 }}
        pointerEvents={busy ? 'none' : 'auto'}
      >
        <View style={row}>
          <Button label="‹" on={() => n.goBack()} />
          <Pressable
            onPress={() =>
              setFlash(
                flash === 'off' ? 'auto' : flash === 'auto' ? 'on' : 'off',
              )
            }
          >
            <Zap size={20} color="white" />
            <Text style={{ color: 'white' }}>
              {device.hasFlash ? flash : '—'}
            </Text>
          </Pressable>
          <Text
            accessibilityLabel="Refresh GPS"
            onPress={() =>
              status === 'GPS denied' ? Linking.openSettings() : refresh()
            }
            style={{ color: mint }}
          >
            ◎ {status}
          </Text>
          <SwitchCamera
            color="white"
            onPress={() => {
              setReady(false);
              flip(!front);
              setZoom(1);
            }}
          />
          <Settings color="white" onPress={() => n.navigate('Settings')} />
        </View>
        <View style={{ flex: 1 }}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={e => {
              const p = {
                x: e.nativeEvent.locationX,
                y: e.nativeEvent.locationY,
              };
              if (device.supportsFocus) {
                mark(p);
                cam.current
                  ?.focus({ x: p.x, y: e.nativeEvent.pageY })
                  .catch(() => {});
              }
            }}
          >
            {s.grid &&
              [1, 2].map(i => (
                <View
                  key={i}
                  pointerEvents="none"
                  style={StyleSheet.absoluteFill}
                >
                  <View
                    style={{
                      top: i === 1 ? '33%' : '66%',
                      height: 1,
                      backgroundColor: '#ffffff66',
                    }}
                  />
                  <View
                    style={{
                      left: i === 1 ? '33%' : '66%',
                      width: 1,
                      height: '100%',
                      backgroundColor: '#ffffff66',
                    }}
                  />
                </View>
              ))}
            {focus && (
              <View
                style={{
                  position: 'absolute',
                  left: focus.x - 32,
                  top: focus.y - 32,
                  width: 64,
                  height: 64,
                  borderWidth: 2,
                  borderColor: mint,
                }}
              />
            )}
          </Pressable>
          {s.stamp && s.stamped && (
            <View
              pointerEvents="none"
              style={[
                styles.row,
                {
                  position: 'absolute',
                  width: '100%',
                  padding: 9,
                  backgroundColor:
                    t.background +
                    Math.round(t.opacity * 255)
                      .toString(16)
                      .padStart(2, '0'),
                },
                t.top ? { top: 0 } : { bottom: 0 },
              ]}
            >
              {features.maps && t.map && s.showMap && <MapTile f={fix} />}
              {!t.logoRight && logo}
              <Text style={{ flex: 1, color: t.color, fontSize: 12 * t.size }}>
                {lines(s, t, now, fix, direction).join('\n')}
              </Text>
              {t.logoRight && logo}
            </View>
          )}
        </View>
        {s.zoom && (
          <View style={[styles.row, { justifyContent: 'center' }]}>
            {[1, 2, 3, 5]
              .filter(v => v <= device.maxZoom / device.neutralZoom)
              .map(v => (
                <Button
                  key={v}
                  label={v + '×'}
                  on={() => setZoom(v)}
                  active={zoom === v}
                />
              ))}
          </View>
        )}
        <View style={row}>
          <Pressable
            accessibilityLabel="Gallery"
            onPress={() => n.navigate(features.gallery ? 'Gallery' : 'History')}
          >
            {last ? (
              <Image
                source={{ uri: uri(last.thumb) }}
                style={{ width: 48, height: 48, borderRadius: 12 }}
              />
            ) : (
              <Images color="white" size={34} />
            )}
          </Pressable>
          <Pressable
            accessibilityLabel="Take photo"
            onPress={shoot}
            style={{
              padding: 5,
              borderRadius: 44,
              borderWidth: 3,
              borderColor: mint,
            }}
          >
            <View
              style={{
                width: 62,
                height: 62,
                borderRadius: 32,
                backgroundColor: ready ? 'white' : 'gray',
                justifyContent: 'center',
              }}
            >
              {busy && <ActivityIndicator color={ink} />}
            </View>
          </Pressable>
          <Layers
            size={34}
            color="white"
            onPress={() => n.navigate('Templates')}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}
