/**
 * useSettingsStore — persists user preferences.
 *
 * Stored under @app_settings in AsyncStorage.
 */
import {create} from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type {TravelMode} from '../config/constants';

const STORAGE_KEY = '@app_settings';

export type DistanceUnit = 'km' | 'mi';
export type MapStyle = 'streets' | 'satellite' | 'outdoors';

interface SettingsState {
  /* Navigation */
  defaultTravelMode: TravelMode;
  distanceUnit: DistanceUnit;
  avoidHighways: boolean;
  avoidTolls: boolean;

  /* Map */
  mapStyle: MapStyle;
  showTraffic: boolean;

  /* Notifications */
  arrivalAlerts: boolean;
  tripReminders: boolean;

  /* Privacy */
  saveSearchHistory: boolean;

  /* Hydration */
  _hydrated: boolean;

  /* Actions */
  load: () => Promise<void>;
  set: <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => void;
  reset: () => void;
}

const DEFAULTS: Omit<SettingsState, 'load' | 'set' | 'reset' | '_hydrated'> = {
  defaultTravelMode: 'walking',
  distanceUnit: 'km',
  avoidHighways: false,
  avoidTolls: false,
  mapStyle: 'streets',
  showTraffic: false,
  arrivalAlerts: true,
  tripReminders: true,
  saveSearchHistory: true,
};

const useSettingsStore = create<SettingsState>((setState, getState) => ({
  ...DEFAULTS,
  _hydrated: false,

  load: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        setState({...parsed, _hydrated: true});
      } else {
        setState({_hydrated: true});
      }
    } catch {
      setState({_hydrated: true});
    }
  },

  set: (key, value) => {
    setState({[key]: value} as any);
    // Persist after update
    const state = getState();
    const toSave: Record<string, any> = {};
    for (const k of Object.keys(DEFAULTS)) {
      toSave[k] = (state as any)[k];
    }
    toSave[key as string] = value;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(toSave)).catch(() => {});
  },

  reset: () => {
    setState(DEFAULTS);
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULTS)).catch(() => {});
  },
}));

export default useSettingsStore;
