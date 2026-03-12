import React, {useEffect} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {RootStackParamList} from '../types/navigation';
import useAuthStore from '../store/useAuthStore';
import {Theme} from '../config/theme';

export const ONBOARDING_KEY = 'travel_ai_onboarding_completed';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Gate'>;

export default function GateScreen() {
  const navigation = useNavigation<Nav>();
  const hydrateSession = useAuthStore(s => s.hydrateSession);
  const isHydrated = useAuthStore(s => s.isHydrated);
  const isLoggedIn = useAuthStore(s => s.isLoggedIn);

  useEffect(() => {
    (async () => {
      await hydrateSession();
    })();
  }, [hydrateSession]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    (async () => {
      if (isLoggedIn) {
        navigation.reset({index: 0, routes: [{name: 'Home'}]});
        return;
      }

      // Logged-out users should always see onboarding first.
      await AsyncStorage.removeItem(ONBOARDING_KEY);
      navigation.reset({index: 0, routes: [{name: 'Description'}]});
    })();
  }, [isHydrated, isLoggedIn, navigation]);

  return (
    <View style={styles.root}>
      <ActivityIndicator size="large" color={Theme.primary} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: Theme.bg,
  },
});
