import React from 'react';
import {
  View,
  Text,
  Pressable,
  ScrollView,
  TextInput,
  Switch,
  StyleSheet,
  Alert,
  Image,
} from 'react-native';
import type { Fix } from '../store';
export const ink = '#102935',
  mint = '#abf5cd',
  green = '#006958',
  paper = '#f2f6f5';
export const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: paper },
  pad: { padding: 18, gap: 14, paddingBottom: 50 },
  card: { backgroundColor: 'white', padding: 16, borderRadius: 20, gap: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 9, flexWrap: 'wrap' },
  title: { fontWeight: '800', fontSize: 25, color: ink, letterSpacing: -0.8 },
  text: { color: ink, fontSize: 15, lineHeight: 21 },
  muted: { color: '#536b75', fontSize: 13 },
  button: {
    paddingHorizontal: 15,
    paddingVertical: 13,
    borderRadius: 16,
    backgroundColor: ink,
    alignItems: 'center',
  },
  input: {
    padding: 14,
    color: ink,
    borderRadius: 14,
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#cedcd9',
  },
});
export function Page({ children }: React.PropsWithChildren) {
  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      style={styles.page}
      contentContainerStyle={styles.pad}
    >
      {children}
    </ScrollView>
  );
}
export function Button({
  label,
  on,
  active = false,
}: {
  label: string;
  on: () => void;
  active?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={on}
      style={({ pressed }) => [
        styles.button,
        active && { backgroundColor: mint },
        pressed && { opacity: 0.65 },
      ]}
    >
      <Text style={{ color: active ? ink : 'white', fontWeight: '700' }}>
        {label}
      </Text>
    </Pressable>
  );
}
export function Toggle({
  label,
  value,
  on,
}: {
  label: string;
  value: boolean;
  on: (v: boolean) => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={[styles.text, { flex: 1 }]}>{label}</Text>
      <Switch trackColor={{ true: green }} value={value} onValueChange={on} />
    </View>
  );
}
export function Input({
  label,
  value,
  on,
}: {
  label: string;
  value: string;
  on: (v: string) => void;
}) {
  return (
    <TextInput
      maxLength={140}
      placeholderTextColor="#667981"
      accessibilityLabel={label}
      placeholder={label}
      value={value}
      onChangeText={on}
      style={styles.input}
    />
  );
}
export function MapTile({ f, size = 86 }: { f?: Fix; size?: number }) {
  const [missing, failed] = React.useState<string>();
  return (
    <View
      style={{
        width: size,
        height: size,
        backgroundColor: '#435862',
        overflow: 'hidden',
        borderRadius: 8,
        justifyContent: 'center',
      }}
    >
      {f?.map && f.map !== missing ? (
        <>
          <Image
            onError={() => failed(f.map)}
            style={StyleSheet.absoluteFill}
            source={{ uri: f.map }}
          />
          <View
            style={{
              position: 'absolute',
              top: size * (f.y ?? 0.5) - 6,
              left: size * (f.x ?? 0.5) - 6,
              width: 12,
              height: 12,
              borderRadius: 6,
              backgroundColor: '#ec453d',
              borderWidth: 2,
              borderColor: 'white',
            }}
          />
          {!!f.credit && (
            <Text
              style={{
                position: 'absolute',
                bottom: 0,
                color: ink,
                backgroundColor: 'white',
                fontSize: size / 14,
              }}
            >
              {f.credit}
            </Text>
          )}
        </>
      ) : (
        <Text style={{ textAlign: 'center', color: 'white', fontSize: 11 }}>
          Map offline
        </Text>
      )}
    </View>
  );
}
export const attempt = async (
  fn: () => Promise<unknown>,
  msg = 'Please try again.',
) => {
  try {
    await fn();
  } catch {
    Alert.alert('Could not finish', msg);
  }
};
