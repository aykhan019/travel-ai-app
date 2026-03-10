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
  // Listen for system appearance changes so 'system' mode stays in sync
  Appearance.addChangeListener(() => {
    const {mode} = get();
    if (mode === 'system') {
      set({isDark: resolveIsDark('system')});
    }
  });

  return {
    mode: 'system',
    isDark: resolveIsDark('system'),
    setMode: (mode) => set({mode, isDark: resolveIsDark(mode)}),
  };
});

export default useThemeStore;
