import React, {useEffect} from 'react';
import {ActivityIndicator, StyleSheet, View} from 'react-native';
import {useNavigation} from '@react-navigation/native';
import type {NativeStackNavigationProp} from '@react-navigation/native-stack';
import type {RootStackParamList} from '../types/navigation';
import useAuthStore from '../store/useAuthStore';

export const ONBOARDING_KEY = 'travel_ai_onboarding_completed';

type Nav = NativeStackNavigationProp<RootStackParamList, 'Gate'>;

export default function GateScreen() {
  const navigation = useNavigation<Nav>();
  const isLoggedIn = useAuthStore(s => s.isLoggedIn);

  useEffect(() => {
    let cancelled = false;

    if (isLoggedIn) {
      navigation.reset({index: 0, routes: [{name: 'Main'}]});
    } else {
      navigation.reset({index: 0, routes: [{name: 'Description'}]});
    }

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, navigation]);

  return (
    <View style={styles.root}>
      <ActivityIndicator size="large" color="#3B82F6" />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
});
