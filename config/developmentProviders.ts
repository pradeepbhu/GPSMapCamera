import { NativeModules } from 'react-native';
// Gradle compiles the offline debug snapshot with __DEV__ set to false.
export const developmentProviders =
  __DEV__ || NativeModules.MediaExport?.debugBuild === true;
