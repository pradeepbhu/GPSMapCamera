import {
  Alert,
  Linking,
  NativeModules,
  PermissionsAndroid,
  Platform,
} from 'react-native';
import { root } from '../../store';

export async function saveToGallery(name: string, automatic = false) {
  try {
    if (Platform.OS === 'android' && Platform.Version < 29) {
      const permission = PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE;
      if (
        !(await PermissionsAndroid.check(permission)) &&
        (await PermissionsAndroid.request(permission)) !==
          PermissionsAndroid.RESULTS.GRANTED
      ) {
        throw Object.assign(new Error(), { code: 'permission' });
      }
    }
    await NativeModules.MediaExport.savePhoto(root + name);
    if (!automatic)
      Alert.alert(
        'Photo saved',
        Platform.OS === 'ios'
          ? 'Added to Photos.'
          : 'Added to your phone gallery.',
      );
  } catch (error) {
    if ((error as { code?: string })?.code === 'permission') {
      Alert.alert(
        'Gallery access needed',
        'The photo is in the app. Allow photo saving in Settings to add a copy to your gallery.',
        [
          { text: 'Cancel' },
          { text: 'Settings', onPress: () => Linking.openSettings() },
        ],
      );
    } else
      Alert.alert(
        'Gallery copy failed',
        'Your photo is still in the app. Check free space and try Save to gallery again.',
      );
  }
}
