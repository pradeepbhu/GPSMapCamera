import React from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Provider } from 'react-redux';
import { store } from './src/store';
import { ink, paper } from './src/components/ui';
import { Header } from './src/components/design';
import { Home } from './src/screens/Home';
import { CameraScreen } from './src/screens/CameraScreen';
import { Gallery, History, Detail } from './src/screens/Library';
import {
  SettingsScreen,
  Templates,
  Editor,
  About,
  Advertising,
} from './src/screens/Settings';
import { display } from './src/services/ads/AdsService';
const Stack = createNativeStackNavigator(),
  nav = createNavigationContainerRef<Record<string, object | undefined>>();
let last = 'Home';
export default function App() {
  return (
    <Provider store={store}>
      <SafeAreaProvider>
        <NavigationContainer
          ref={nav}
          onStateChange={() => {
            const current = nav.getCurrentRoute()?.name || '';
            if (last === 'Gallery' && current === 'Home')
              display(
                'interstitial',
                () => nav.getCurrentRoute()?.name === 'Home',
              );
            last = current;
          }}
        >
          <Stack.Navigator
            screenOptions={{
              statusBarStyle: Platform.OS === 'android' ? 'dark' : undefined,
              header: Header,
              headerTintColor: ink,
              headerStyle: { backgroundColor: paper },
              headerShadowVisible: false,
              contentStyle: { backgroundColor: paper },
            }}
          >
            <Stack.Screen
              name="Home"
              component={Home}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Camera"
              component={CameraScreen}
              options={{
                headerShown: false,
                gestureEnabled: false,
                statusBarStyle: Platform.OS === 'android' ? 'light' : undefined,
              }}
            />
            {Object.entries({
              Preview: Detail,
              Gallery,
              Details: Detail,
              History,
              Templates,
              Editor,
              Settings: SettingsScreen,
              Advertising,
              About,
            }).map(([name, component]) => (
              <Stack.Screen key={name} name={name} component={component} />
            ))}
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </Provider>
  );
}
