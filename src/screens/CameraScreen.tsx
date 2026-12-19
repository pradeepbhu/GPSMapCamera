import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  AppState,
  type GestureResponderEvent,
  Text,
  Image,
  Pressable,
  Alert,
  Linking,
  StyleSheet,
  ActivityIndicator,
  BackHandler,
  useWindowDimensions,
} from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  useCameraFormat,
  useMicrophonePermission,
} from 'react-native-vision-camera';
import { useIsFocused } from '@react-navigation/native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  SwitchCamera,
  Layers,
  Flashlight,
  Mic,
  MicOff,
  Pause,
  Play,
  Video,
  Settings,
  Images,
  Zap,
  ZapOff,
  X,
  LocateFixed,
  Grid3X3,
  ShieldCheck,
  Camera as CameraIcon,
} from 'lucide-react-native';
import FS from 'react-native-fs';
import { storage } from '../../config/storage.config';
import { change } from '../store';
import { features } from '../../config/features.config';
import { useLocal, uri } from '../store';
import { CaptureNotice, resolveIssue } from '../components/CaptureNotice';
import { mapForCapture } from '../services/location/LocationService';
import { currentFix } from '../services/location/availability';
import { readAvailability, useFix } from '../services/location/useFix';
import { saveToGallery } from '../services/photo/gallery';
import { save } from '../services/photo/PhotoComposer';
import { lines } from '../services/format';
import { IconButton, Scene, Mark, StampBrand } from '../components/design';
import { Button, MapTile, ink, mint, styles } from '../components/ui';
import { poster, saveClip } from '../services/video/capture';
import { elapsed, pinchZoom } from '../services/video/controls';
export function CameraScreen({ navigation: n }: any) {
  const { width, height } = useWindowDimensions(),
    wide = width > height;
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
  const [video, mode] = useState(false);
  const format = useCameraFormat(
    device,
    video
      ? [{ videoResolution: { width: 1920, height: 1080 } }, { fps: 30 }]
      : [{ photoResolution: 'max' }],
  );
  const { fix, direction, status, refresh, issue, offline } = useFix(
    active,
    s,
    now,
  );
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
  const [sound, mic] = useState(false),
    [torch, light] = useState(false);
  const audio = useMicrophonePermission();
  const [phase, setPhase] = useState<
    'idle' | 'recording' | 'paused' | 'saving'
  >('idle');
  const [exporting, setExporting] = useState(false);
  const recording = phase === 'recording' || phase === 'paused';
  const clock = useRef({ start: 0, paused: 0 }),
    changing = useRef(false);
  const pinch = useRef({ distance: 0, zoom: 1, multi: false });
  function touch(e: GestureResponderEvent) {
    const touches = e.nativeEvent.touches,
      g = pinch.current;
    if (touches.length < 2 || !device || !s.zoom) return;
    const [a, b] = touches;
    const distance = Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
    if (!g.distance) {
      pinch.current = { distance, zoom, multi: true };
      mark(undefined);
      return;
    }
    setZoom(
      pinchZoom(
        g.zoom,
        distance / g.distance,
        device.minZoom / device.neutralZoom,
        Math.min(20, device.maxZoom / device.neutralZoom),
      ),
    );
  }
  async function toggleSound() {
    if (sound && audio.hasPermission) {
      setReady(false);
      mic(false);
      return;
    }
    if (audio.hasPermission || (await audio.requestPermission())) {
      setReady(false);
      mic(true);
    } else
      Alert.alert('Microphone off', 'You can still record silent video.', [
        { text: 'OK' },
        { text: 'Settings', onPress: () => Linking.openSettings() },
      ]);
  }
  const stopping = useRef(false);
  const stop = React.useCallback(async () => {
    if (stopping.current || !cam.current) return;
    stopping.current = true;
    setPhase('saving');
    setBusy(true);
    try {
      await cam.current.stopRecording();
    } catch {
      if (stopping.current) {
        stopping.current = false;
        setBusy(false);
        setPhase(clock.current.paused ? 'paused' : 'recording');
        Alert.alert('Could not stop recording', 'Try stopping again.');
      }
    }
  }, []);
  useEffect(() => {
    if (!active) {
      light(false);
      if (recording) stop();
    }
  }, [active, recording, stop]);
  async function pause() {
    if (!cam.current || changing.current || stopping.current) return;
    changing.current = true;
    try {
      if (phase === 'paused') {
        await cam.current.resumeRecording();
        clock.current.start += Date.now() - clock.current.paused;
        clock.current.paused = 0;
        if (lock.current && !stopping.current) setPhase('recording');
      } else {
        await cam.current.pauseRecording();
        clock.current.paused = Date.now();
        if (lock.current && !stopping.current) setPhase('paused');
      }
      tick(Date.now());
    } catch {
      Alert.alert(
        'Recording control unavailable',
        'Use the square button to finish recording.',
      );
    } finally {
      changing.current = false;
    }
  }
  function reset() {
    lock.current = false;
    stopping.current = false;
    setExporting(false);
    setPhase('idle');
    setBusy(false);
  }
  const snapshot = useRef<{
    time: number;
    fix: typeof fix;
    heading: typeof direction;
  } | null>(null);
  const frozen = phase !== 'idle' ? snapshot.current : null;
  const stampFix = frozen ? frozen.fix : fix;
  function record(
    camera: Camera,
    time: number,
    captured: typeof fix,
    mapped: Promise<typeof fix>,
  ) {
    const start = { time, fix: captured, heading: direction };
    snapshot.current = start;
    mapped.then(point => {
      if (snapshot.current === start && point?.map && !start.fix?.map) {
        snapshot.current = { ...start, fix: point };
        tick(Date.now());
      }
    });
    clock.current = { start: time, paused: 0 };
    tick(time);
    let preview = Promise.resolve('');
    camera.startRecording({
      fileType: 'mp4',
      videoCodec: 'h264',
      onRecordingError: async error => {
        reset();
        const temp = await preview;
        if (temp) await FS.unlink(temp).catch(() => {});
        Alert.alert('Recording failed', error.message);
      },
      onRecordingFinished: async file => {
        setExporting(true);
        light(false);
        setBusy(true);
        setPhase('saving');
        try {
          const { id, warning } = await saveClip(file, preview, s, {
            ...start,
            fix: await mapped,
            hasAudio: sound && audio.hasPermission,
          });
          if (warning)
            Alert.alert(
              'Original video saved',
              'Stamp export failed. This video has no visible stamp.',
            );
          if (n.isFocused() && AppState.currentState === 'active')
            n.navigate('Preview', { id });
        } catch {
          Alert.alert('Cannot save video', 'Check available storage.');
        } finally {
          reset();
        }
      },
    });
    preview = poster(camera).catch(() => '');
    setPhase('recording');
    setBusy(false);
  }
  async function shoot() {
    if (!active || !ready || !cam.current || lock.current) return;
    lock.current = true;
    setBusy(true);
    let started = false;
    try {
      const [disk, services] = await Promise.all([
        FS.getFSInfo().catch(() => undefined),
        readAvailability(),
      ]);
      if (disk && disk.freeSpace < storage.reserveBytes) {
        Alert.alert('Storage almost full', 'Free some space before capturing.');
        return;
      }
      if (!cam.current || AppState.currentState !== 'active' || !n.isFocused())
        return;
      const time = Date.now();
      const captured =
        services.location === false ? undefined : currentFix(fix, time);
      const mapped = mapForCapture(captured, s, services.internet === true);
      if (video) {
        record(cam.current, time, captured, mapped);
        started = true;
        return;
      }
      const file = await cam.current.takePhoto({
        flash: !torch && device?.hasFlash ? flash : 'off',
      });
      const r = await save(file, s, time, await mapped, direction);
      if (r.warning)
        Alert.alert(
          'Original saved',
          'Stamp failed. Check free space and memory.',
        );
      if (s.saveToGallery && !r.warning) await saveToGallery(r.final, true);
      n.navigate('Preview', { id: r.id });
    } catch {
      Alert.alert(
        video ? 'Cannot record video' : 'Cannot save photo',
        'Check camera availability and free storage, then try again.',
      );
    } finally {
      if (!started) reset();
    }
  }
  if (!hasPermission || !device)
    return (
      <SafeAreaView style={{ flex: 1, backgroundColor: ink }}>
        <Scene />
        <View style={{ flex: 1, justifyContent: 'space-between', padding: 20 }}>
          <View style={[styles.row, { justifyContent: 'space-between' }]}>
            <Mark />
            <IconButton
              dark
              label="Close camera"
              icon={X}
              on={() => n.goBack()}
            />
          </View>
          <View style={[styles.card, { padding: 21, gap: 15 }]}>
            <View style={styles.row}>
              <ShieldCheck size={25} color={ink} />
              <Text style={[styles.title, { fontSize: 21, flex: 1 }]}>
                {hasPermission ? 'Camera unavailable' : 'Camera access'}
              </Text>
            </View>
            <Text style={styles.text}>
              {hasPermission
                ? 'Try another lens or check whether another app is using the camera.'
                : 'Allow camera access to take photos and record videos. You can add GPS details or continue without location access.'}
            </Text>
            {hasPermission ? (
              <Button
                active
                icon={SwitchCamera}
                label="Switch camera"
                on={() => flip(!front)}
              />
            ) : (
              <Button
                active
                icon={CameraIcon}
                label="Allow camera"
                on={() =>
                  requestPermission().then(ok => {
                    if (!ok) Linking.openSettings();
                  })
                }
              />
            )}
          </View>
        </View>
      </SafeAreaView>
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
  const zooms = [1, 2, 3, 5].filter(
    v => v <= device.maxZoom / device.neutralZoom,
  );
  const controls = (
    <View
      style={{
        backgroundColor: '#071819f5',
        alignItems: 'center',
        paddingVertical: wide ? 10 : 18,
        paddingHorizontal: wide ? 12 : 32,
        flexDirection: wide ? 'column' : 'row',
        justifyContent: 'space-between',
      }}
    >
      {recording ? (
        <IconButton
          dark
          icon={phase === 'paused' ? Play : Pause}
          label={phase === 'paused' ? 'Resume recording' : 'Pause recording'}
          on={pause}
        />
      ) : (
        <Pressable
          accessibilityLabel="Gallery"
          onPress={() => n.navigate(features.gallery ? 'Gallery' : 'History')}
          style={{
            alignItems: 'center',
            justifyContent: 'center',
            width: 48,
            height: 48,
            borderRadius: 15,
            borderWidth: 2,
            borderColor: '#ffffff80',
            overflow: 'hidden',
          }}
        >
          {last?.kind === 'video' ? (
            <Video color={mint} size={22} />
          ) : last?.thumb ? (
            <Image
              source={{ uri: uri(last.thumb) }}
              style={{ width: 48, height: 48 }}
            />
          ) : (
            <Images color="white" size={23} />
          )}
        </Pressable>
      )}
      <Pressable
        accessibilityLabel={
          recording ? 'Stop recording' : video ? 'Record video' : 'Take photo'
        }
        accessibilityRole="button"
        disabled={(!ready && !recording) || busy}
        onPress={recording ? stop : shoot}
        style={({ pressed }) => ({
          width: 78,
          height: 78,
          borderRadius: 40,
          borderWidth: 3,
          borderColor: mint,
          padding: 5,
          transform: [{ scale: pressed ? 0.91 : 1 }],
        })}
      >
        <View
          style={{
            flex: 1,
            borderRadius: recording ? 7 : 40,
            margin: recording ? 13 : 0,
            backgroundColor: video ? '#ff484f' : ready ? 'white' : '#97a1a3',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {busy && <ActivityIndicator color={ink} />}
        </View>
      </Pressable>
      {recording ? (
        <View style={{ width: 48, alignItems: 'center' }}>
          {sound && audio.hasPermission ? (
            <Mic color={mint} />
          ) : (
            <MicOff color="white" />
          )}
        </View>
      ) : (
        <IconButton
          icon={SwitchCamera}
          dark
          label="Switch camera"
          on={() => {
            setReady(false);
            light(false);
            flip(!front);
            setZoom(1);
          }}
        />
      )}
    </View>
  );
  return (
    <View style={{ flex: 1, backgroundColor: 'black' }}>
      {focused && (
        <Camera
          ref={cam}
          style={StyleSheet.absoluteFill}
          device={device}
          format={format}
          key={
            String(video) +
            String(front) +
            String(video && sound && audio.hasPermission)
          }
          video={video}
          photo={!video}
          audio={video && sound && audio.hasPermission}
          torch={active && torch && device.hasTorch ? 'on' : 'off'}
          photoQualityBalance="quality"
          outputOrientation="device"
          isActive={active && !exporting}
          zoom={Math.max(
            device.minZoom,
            Math.min(zoom * device.neutralZoom, device.maxZoom),
          )}
          onInitialized={() => setReady(true)}
          onStarted={() => setReady(true)}
          onError={() =>
            Alert.alert(
              'Camera unavailable',
              'Close other camera apps and retry.',
            )
          }
        />
      )}
      <SafeAreaView
        style={{ flex: 1, flexDirection: wide ? 'row' : 'column' }}
        pointerEvents={busy ? 'none' : 'auto'}
      >
        <View style={{ flex: 1 }}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 3,
              paddingHorizontal: 10,
              paddingVertical: wide ? 4 : 11,
              backgroundColor: '#06151999',
            }}
          >
            {!recording && (
              <IconButton
                dark
                label="Close camera"
                icon={X}
                on={() => n.goBack()}
              />
            )}
            {device.hasTorch && (
              <Pressable
                accessibilityLabel="Flashlight"
                accessibilityState={{ selected: torch }}
                style={{ padding: 10 }}
                onPress={() => light(!torch)}
              >
                <Flashlight
                  size={21}
                  color={torch ? mint : 'white'}
                  fill={torch ? mint : 'transparent'}
                />
              </Pressable>
            )}
            {video && !recording && (
              <Pressable
                accessibilityLabel={
                  sound && audio.hasPermission
                    ? 'Mute microphone'
                    : 'Enable microphone'
                }
                onPress={toggleSound}
                style={{ padding: 10 }}
              >
                {sound && audio.hasPermission ? (
                  <Mic color={mint} size={21} />
                ) : (
                  <MicOff color="white" size={21} />
                )}
              </Pressable>
            )}
            {!video && !torch && device.hasFlash && (
              <Pressable
                accessibilityLabel={'Flash ' + flash}
                onPress={() =>
                  setFlash(
                    flash === 'off' ? 'auto' : flash === 'auto' ? 'on' : 'off',
                  )
                }
                style={{
                  width: 44,
                  height: 44,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {flash === 'off' ? (
                  <ZapOff size={21} color="white" />
                ) : (
                  <Zap size={21} fill={mint} color={mint} />
                )}
                {flash === 'auto' && (
                  <Text style={{ fontSize: 9, color: mint }}>AUTO</Text>
                )}
              </Pressable>
            )}
            <Pressable
              disabled={recording}
              accessibilityLabel="Refresh GPS"
              onPress={() =>
                resolveIssue(issue === 'offline' ? undefined : issue, refresh)
              }
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 5,
                backgroundColor: '#07191cd9',
                borderRadius: 22,
                paddingVertical: 10,
                paddingHorizontal: 12,
                flexShrink: 1,
              }}
            >
              <LocateFixed
                size={15}
                color={
                  fix && !fix.cached && fix.accuracy <= 100 ? mint : '#ffda98'
                }
              />
              <Text
                numberOfLines={1}
                style={{
                  color: 'white',
                  fontWeight: '700',
                  flexShrink: 1,
                  fontSize: 12,
                }}
              >
                {status === 'GPS denied' ? 'Enable GPS' : status}
              </Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Toggle grid"
              accessibilityState={{ selected: s.grid }}
              onPress={() => change({ grid: !s.grid })}
              style={{
                width: 42,
                height: 44,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Grid3X3 size={20} color={s.grid ? mint : 'white'} />
            </Pressable>
            {!recording && (
              <IconButton
                dark
                label="Settings"
                icon={Settings}
                on={() => n.navigate('Settings')}
              />
            )}
          </View>
          {issue && !recording && !busy && (
            <CaptureNotice
              issue={issue}
              offline={offline}
              online={s.online}
              refresh={refresh}
            />
          )}
          <View style={{ flex: 1 }}>
            <Pressable
              style={StyleSheet.absoluteFill}
              onTouchStart={e => {
                if (e.nativeEvent.touches.length === 1)
                  pinch.current = { distance: 0, zoom, multi: false };
                touch(e);
              }}
              onTouchMove={touch}
              onTouchEnd={() => {
                pinch.current.distance = 0;
              }}
              onPress={e => {
                if (pinch.current.multi) return;
                const p = {
                  x: e.nativeEvent.locationX,
                  y: e.nativeEvent.locationY,
                };
                if (device.supportsFocus) {
                  mark(p);
                  cam.current
                    ?.focus({ x: e.nativeEvent.pageX, y: e.nativeEvent.pageY })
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
                  { position: 'absolute', left: 12, right: 12 },
                  t.top ? { top: 10 } : { bottom: 10 },
                ]}
              >
                <StampBrand />
                <View
                  style={[
                    styles.row,
                    {
                      borderRadius: 15,
                      borderTopRightRadius: 0,
                      padding: 12,
                      backgroundColor:
                        t.background +
                        Math.round(t.opacity * 255)
                          .toString(16)
                          .padStart(2, '0'),
                    },
                  ]}
                >
                  {features.maps && t.map && s.showMap && (
                    <MapTile f={stampFix} size={wide ? 54 : 70} />
                  )}
                  {!t.logoRight && logo}
                  <Text
                    style={{ flex: 1, color: t.color, fontSize: 12 * t.size }}
                  >
                    {lines(
                      s,
                      t,
                      frozen?.time ?? now,
                      stampFix,
                      frozen ? frozen.heading : direction,
                    ).join('\n')}
                  </Text>
                  {t.logoRight && logo}
                </View>
              </View>
            )}
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              padding: 10,
              backgroundColor: '#051718a0',
            }}
          >
            {video && phase !== 'idle' ? (
              <View style={[styles.row, { flexShrink: 1 }]}>
                <Video color={recording ? '#ff565e' : mint} size={18} />
                <Text
                  numberOfLines={1}
                  style={{ color: 'white', fontWeight: '700', flexShrink: 1 }}
                >
                  {recording
                    ? (phase === 'paused' ? 'Paused ' : 'REC ') +
                      elapsed(
                        ((clock.current.paused || now) - clock.current.start) /
                          1000,
                      )
                    : s.stamp && s.stamped
                    ? 'Applying stamp…'
                    : 'Saving…'}
                </Text>
              </View>
            ) : (
              <Pressable
                accessibilityLabel="Choose stamp"
                onPress={() => n.navigate('Templates')}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 7,
                  padding: 11,
                  borderRadius: 25,
                  backgroundColor: '#051617bb',
                  flexShrink: 1,
                }}
              >
                <Layers color={mint} size={17} />
                <Text
                  numberOfLines={1}
                  style={{
                    color: 'white',
                    fontSize: 12,
                    fontWeight: '700',
                    flexShrink: 1,
                  }}
                >
                  {s.stamp && s.stamped ? t.name : 'Stamp off'}
                </Text>
              </Pressable>
            )}
            {s.zoom && device.maxZoom > device.minZoom && (
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: '#061619d9',
                  padding: 4,
                  borderRadius: 25,
                }}
              >
                {!zooms.includes(zoom) && (
                  <Text
                    style={{
                      color: mint,
                      alignSelf: 'center',
                      paddingHorizontal: 5,
                      fontWeight: '700',
                    }}
                  >
                    {zoom.toFixed(1)}×
                  </Text>
                )}
                {zooms.map(v => (
                  <Pressable
                    key={v}
                    accessibilityLabel={v + ' times zoom'}
                    onPress={() => setZoom(v)}
                    style={{
                      height: 36,
                      width: 36,
                      borderRadius: 20,
                      backgroundColor: v === zoom ? mint : 'transparent',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}
                  >
                    <Text
                      style={{
                        color: v === zoom ? ink : 'white',
                        fontWeight: '700',
                        fontSize: 12,
                      }}
                    >
                      {v}×
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        </View>
        {!recording && (
          <View
            style={{
              backgroundColor: '#071819',
              flexDirection: wide ? 'column' : 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            {[false, true].map(v => (
              <Pressable
                key={String(v)}
                accessibilityRole="button"
                accessibilityState={{ selected: v === video }}
                onPress={() => {
                  if (video !== v && !lock.current) {
                    mode(v);
                    setReady(false);
                    mic(false);
                  }
                }}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 10,
                  borderRadius: 22,
                  backgroundColor: v === video ? '#24443f' : 'transparent',
                }}
              >
                <Text
                  style={{
                    fontWeight: '800',
                    color: v === video ? mint : 'white',
                    letterSpacing: 1,
                    fontSize: 12,
                  }}
                >
                  {v ? 'VIDEO' : 'PHOTO'}
                </Text>
              </Pressable>
            ))}
          </View>
        )}
        {controls}
        {exporting && (
          <View
            style={[
              StyleSheet.absoluteFill,
              {
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: '#041316ed',
                padding: 32,
                gap: 14,
              },
            ]}
          >
            <ActivityIndicator color={mint} size="large" />
            <Text
              accessibilityLiveRegion="polite"
              style={{ color: 'white', fontSize: 18, fontWeight: '700' }}
            >
              {s.stamp && s.stamped ? 'Applying video stamp…' : 'Saving video…'}
            </Text>
            <Text style={{ color: '#cededa', textAlign: 'center' }}>
              Keep the app open until your video is ready.
            </Text>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}
