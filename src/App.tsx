import React, {useEffect} from 'react';
import {ActivityIndicator, Linking, StyleSheet, Text, View} from 'react-native';
import {GestureHandlerRootView} from 'react-native-gesture-handler';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {NavigationContainer} from '@react-navigation/native';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import Mapbox from '@rnmapbox/maps';
import Ionicons from 'react-native-vector-icons/Ionicons';
import type {RootStackParamList} from './types/navigation';
import {Theme} from './config/theme';
import useAuthStore from './store/useAuthStore';
import {supabase} from './lib/supabase';
import {MAPBOX_TOKEN} from './config/constants';

// Initialise Mapbox access token before any map renders
Mapbox.setAccessToken(MAPBOX_TOKEN);
Ionicons.loadFont();
import GateScreen from './screens/GateScreen';
import DescriptionScreen from './screens/DescriptionScreen';
import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App(): React.JSX.Element {
  const isLoggedIn = useAuthStore(s => s.isLoggedIn);
  const isLoading = useAuthStore(s => s.isLoading);
  const initialize = useAuthStore(s => s.initialize);

  useEffect(() => {
    const unsubscribe = initialize();
    return unsubscribe;
  }, [initialize]);

  useEffect(() => {
    const handleDeepLink = async ({url}: {url: string}) => {
      if (!url.includes('auth/callback')) return;
      const hash = url.split('#')[1];
      if (!hash) return;

      const params = new URLSearchParams(hash);
      const accessToken = params.get('access_token');
      const refreshToken = params.get('refresh_token');

      if (accessToken && refreshToken) {
        await supabase.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });
      }
    };

    const sub = Linking.addEventListener('url', handleDeepLink);
    Linking.getInitialURL().then(url => {
      if (url) handleDeepLink({url});
    });

    return () => sub.remove();
  }, []);

  if (isLoading) {
    return (
      <GestureHandlerRootView style={styles.flex}>
        <SafeAreaProvider>
          <View style={styles.loadingScreen}>
            <Text style={styles.loadingEmoji}>🗺️</Text>
            <Text style={styles.loadingTitle}>Travide</Text>
            <ActivityIndicator size="large" color={Theme.primary} style={styles.spinner} />
            <Text style={styles.loadingText}>Loading…</Text>
          </View>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    );
  }

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <NavigationContainer>
          <Stack.Navigator
            initialRouteName="Gate"
            screenOptions={{headerShown: false}}>
            <Stack.Screen name="Gate" component={GateScreen} />
            <Stack.Screen name="Description" component={DescriptionScreen} />
            <Stack.Screen name="Login" component={LoginScreen} />
            <Stack.Screen
              name="Home"
              component={HomeScreen}
              options={{gestureEnabled: false}}
            />
          </Stack.Navigator>
        </NavigationContainer>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  flex: {flex: 1},
  loadingScreen: {
    flex: 1,
    backgroundColor: '#F2F2F7',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingEmoji: {fontSize: 56, marginBottom: 12},
  loadingTitle: {
    fontSize: 28,
    fontWeight: '800',
    color: '#1C1C1E',
    marginBottom: 32,
  },
  spinner: {marginBottom: 12},
  loadingText: {fontSize: 15, color: '#6C6C70'},
});
