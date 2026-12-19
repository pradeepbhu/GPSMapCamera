import React from 'react';
import { Alert, Linking, Platform, Pressable, Text } from 'react-native';
import { MapPinOff, WifiOff, LocateFixed } from 'lucide-react-native';
import type { Problem } from '../services/location/availability';

const prompts = {
  off: ['Location is off', 'Turn on'],
  denied: ['Location permission denied', 'Settings'],
  timeout: ['GPS timed out. Try outdoors.', 'Retry'],
  unavailable: ['GPS signal unavailable', 'Retry'],
  stale: ['Using last known location', 'Refresh'],
  weak: ['Low GPS accuracy', 'Refresh'],
  offline: ['No internet. Live lookups paused.', 'Connect'],
};
export function resolveIssue(issue: Problem | undefined, refresh: () => void) {
  const failure = () =>
    Alert.alert(
      'Open Settings',
      'Check location permissions or your network in device settings.',
    );
  if (issue === 'denied') return Linking.openSettings().catch(failure);
  if (issue === 'off' || issue === 'offline') {
    if (Platform.OS === 'android')
      return Linking.sendIntent(
        issue === 'off'
          ? 'android.settings.LOCATION_SOURCE_SETTINGS'
          : 'android.settings.WIRELESS_SETTINGS',
      ).catch(failure);
    return Alert.alert(
      issue === 'off' ? 'Location is off' : 'No internet',
      issue === 'off'
        ? 'Open Settings → Privacy & Security → Location Services and turn it on.'
        : 'Check Wi-Fi or cellular data in Settings. You can still capture offline.',
      [{ text: 'OK' }, { text: 'Retry', onPress: refresh }],
    );
  }
  refresh();
}
export function CaptureNotice({
  issue,
  offline,
  online,
  refresh,
}: {
  issue: Problem;
  offline: boolean;
  online: boolean;
  refresh: () => void;
}) {
  const Icon =
    issue === 'offline'
      ? WifiOff
      : issue === 'denied' || issue === 'off'
      ? MapPinOff
      : LocateFixed;
  const [message, action] = prompts[issue];
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => resolveIssue(issue, refresh)}
      style={{
        backgroundColor: '#302719',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 9,
        paddingHorizontal: 14,
        minHeight: 44,
        paddingVertical: 7,
      }}
    >
      <Icon size={18} color="#ffcb75" />
      <Text
        accessibilityLiveRegion="polite"
        style={{ color: '#fff3da', flex: 1, fontSize: 13, fontWeight: '600' }}
      >
        {issue === 'offline' && !online
          ? 'No internet. Offline capture available.'
          : message}
        {offline && issue !== 'offline' ? ' · Offline' : ''}
      </Text>
      <Text style={{ color: '#ffcf80', fontWeight: '800', fontSize: 13 }}>
        {action}
      </Text>
    </Pressable>
  );
}
