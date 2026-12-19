import React from 'react';
import { View, Image, Text, StyleSheet, ViewStyle } from 'react-native';
import { Play } from 'lucide-react-native';
import { Photo, uri } from '../store';
import { elapsed } from '../services/video/controls';
export function Thumbnail({ item, style }: { item: Photo; style: ViewStyle }) {
  return (
    <View style={[{ backgroundColor: '#173335', overflow: 'hidden' }, style]}>
      {!!item.thumb && (
        <Image
          source={{ uri: uri(item.thumb) }}
          style={StyleSheet.absoluteFill}
        />
      )}
      {item.kind === 'video' && (
        <View
          style={{
            position: 'absolute',
            bottom: 5,
            left: 4,
            borderRadius: 9,
            backgroundColor: '#000b',
            padding: 4,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 2,
          }}
        >
          <Play size={11} color="white" fill="white" />
          <Text style={{ fontSize: 10, fontWeight: '700', color: 'white' }}>
            {elapsed(item.duration ?? 0)}
          </Text>
        </View>
      )}
    </View>
  );
}
