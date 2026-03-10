/**
 * useThemeStore — manages the app's color scheme preference.
 *
 * mode:
 *   'light'  → always light
 *   'dark'   → always dark
 *   'system' → follow the device setting (default)
 *
 * isDark is the resolved boolean used by UI components.
 */
import {create} from 'zustand';
import {Appearance} from 'react-native';

export type ThemeMode = 'light' | 'dark' | 'system';

interface ThemeState {
  mode: ThemeMode;
  isDark: boolean;
  setMode: (mode: ThemeMode) => void;
}

function resolveIsDark(mode: ThemeMode): boolean {
  if (mode === 'light') return false;
  if (mode === 'dark') return true;
  return Appearance.getColorScheme() === 'dark';
}

const useThemeStore = create<ThemeState>((set, get) => {
  // Set up system appearance listener once
  const unsubscribe = Appearance.addChangeListener(() => {
    const state = get();
    // Only update if in 'system' mode
    if (state.mode === 'system') {
      const newIsDark = Appearance.getColorScheme() === 'dark';
      if (newIsDark !== state.isDark) {
        set({isDark: newIsDark});
      }
    }
  });

  return {
    mode: 'system',
    isDark: resolveIsDark('system'),
    setMode: (mode: ThemeMode) => {
      const newIsDark = resolveIsDark(mode);
      set({mode, isDark: newIsDark});
    },
  };
});

export default useThemeStore;
