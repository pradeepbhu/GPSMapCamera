import React, { useState, useEffect } from 'react';
import { Pressable, Text, View, Image, Platform } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  NavigationContainer,
  createNavigationContainerRef,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Provider } from 'react-redux';
import {
  Aperture,
  ArrowUpRight,
  Camera,
  Images,
  Layers,
  MapPin,
  Settings,
  Compass,
} from 'lucide-react-native';
import { store, useLocal, change, uri } from './src/store';
import {
  styles as a,
  Page,
  Button,
  ink,
  mint,
  green,
  paper,
} from './src/components/ui';
import { CameraScreen } from './src/screens/CameraScreen';
import { Gallery, History, Detail } from './src/screens/Library';
import {
  SettingsScreen,
  Templates,
  Editor,
  About,
  Advertising,
} from './src/screens/Settings';
import { APP_CONFIG as C } from './config/app.config';
import { AdSlot } from './src/components/ads/AdBanner';
import { display } from './src/services/ads/AdsService';
const Stack = createNativeStackNavigator(),
  nav = createNavigationContainerRef<Record<string, object | undefined>>();
function Home({ navigation: n }: any) {
  const photos = useLocal(v => v.photos),
    s = useLocal(v => v.s),
    f = C.features;
  const [splash, set] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => set(false), 500);
    return () => clearTimeout(timer);
  }, []);
  if (splash)
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: ink,
        }}
      >
        <Aperture color={mint} size={78} />
      </View>
    );
  if (!s.started)
    return (
      <SafeAreaView style={a.page}>
        <Page>
          <View
            style={[a.card, { backgroundColor: ink, padding: 28, gap: 25 }]}
          >
            <Compass color={mint} size={80} />
            <Text style={[a.title, { color: 'white', fontSize: 36 }]}>
              Keep the place{'\n'}in the picture.
            </Text>
            <Text style={[a.text, { color: mint }]}>
              Capture coordinates, time and direction directly on your photos.
            </Text>
          </View>
          <Text style={a.title}>Your location, your choice</Text>
          <Text style={a.text}>
            Camera and foreground location access are requested when you open
            the camera. Photos stay on your device unless you share them.
          </Text>
          <Text style={a.text}>
            Online lookups send your coordinates or map area to the configured
            address, weather and map services. You can change this later in
            Settings.
          </Text>
          <Button
            label="Continue with online lookups"
            on={() => change({ started: true, online: true })}
          />
          <Button
            active
            label="Use offline GPS"
            on={() => change({ started: true, online: false })}
          />
        </Page>
      </SafeAreaView>
    );
  return (
    <SafeAreaView style={a.page}>
      <Page>
        <View style={[a.row, { justifyContent: 'space-between' }]}>
          <View style={a.row}>
            <Aperture color={green} size={30} />
            <Text style={[a.title, { fontSize: 21 }]}>{C.name}</Text>
          </View>
          <Pressable
            accessibilityLabel="Settings"
            onPress={() => n.navigate('Settings')}
          >
            <Settings color={ink} />
          </Pressable>
        </View>
        {f.camera && (
          <Pressable
            onPress={() => n.navigate('Camera')}
            style={{
              backgroundColor: ink,
              borderRadius: 27,
              overflow: 'hidden',
              padding: 24,
              gap: 20,
            }}
          >
            <View
              style={{
                position: 'absolute',
                right: -68,
                top: -28,
                transform: [{ rotate: '20deg' }],
              }}
            >
              <Compass size={270} strokeWidth={0.45} color="#28505b" />
            </View>
            <Text
              style={{
                color: mint,
                letterSpacing: 2,
                fontSize: 11,
                fontWeight: '800',
              }}
            >
              {s.online ? 'ONLINE LOOKUPS' : 'OFFLINE GPS'}
            </Text>
            <Text
              style={{
                color: 'white',
                fontSize: 34,
                fontWeight: '800',
                letterSpacing: -1,
              }}
            >
              Start camera
            </Text>
            <Text style={{ color: '#cfdfdf' }}>
              {s.stamp && s.stamped
                ? s.templates[s.active].name
                : 'Original only'}
            </Text>
            <View
              style={[
                a.row,
                {
                  backgroundColor: mint,
                  padding: 15,
                  borderRadius: 18,
                  alignSelf: 'flex-start',
                },
              ]}
            >
              <Camera color={ink} />
              <Text style={{ color: ink, fontWeight: '800' }}>
                Take a photo
              </Text>
            </View>
          </Pressable>
        )}
        <View style={a.row}>
          {[
            {
              label: 'Gallery',
              Icon: Images,
              hint: photos.length + ' photos',
              show: f.gallery,
            },
            {
              label: 'History',
              Icon: MapPin,
              hint: 'By place & date',
              show: f.history,
            },
            {
              label: 'Templates',
              Icon: Layers,
              hint: s.templates.length + ' styles',
              show: true,
            },
            {
              label: 'Settings',
              Icon: Settings,
              hint: 'Preferences',
              show: true,
            },
          ]
            .filter(v => v.show)
            .map(({ label, Icon, hint }) => (
              <Pressable
                key={label}
                onPress={() => n.navigate(label)}
                style={[a.card, { width: '48%', flexGrow: 1 }]}
              >
                <View style={[a.row, { justifyContent: 'space-between' }]}>
                  <Icon color={green} />
                  <ArrowUpRight size={17} color="#82959a" />
                </View>
                <Text style={[a.title, { fontSize: 18 }]}>{label}</Text>
                <Text style={a.muted}>{hint}</Text>
              </Pressable>
            ))}
        </View>
        {f.gallery && photos.length > 0 && (
          <>
            <Text style={[a.title, { fontSize: 18 }]}>Recent captures</Text>
            <View style={a.row}>
              {photos.slice(0, 3).map(p => (
                <Pressable
                  style={{ width: '31%' }}
                  key={p.id}
                  onPress={() => n.navigate('Details', { id: p.id })}
                >
                  <Image
                    source={{ uri: uri(p.thumb) }}
                    style={{ aspectRatio: 1, borderRadius: 16 }}
                  />
                </Pressable>
              ))}
            </View>
          </>
        )}
        <AdSlot />
      </Page>
    </SafeAreaView>
  );
}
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
