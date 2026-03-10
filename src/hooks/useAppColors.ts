/**
 * useAppColors — returns the current resolved color palette.
 *
 * Usage:
 *   const C = useAppColors();
 *   <View style={{backgroundColor: C.bg}} />
 */
import useThemeStore from '../store/useThemeStore';
import {LightColors, DarkColors, type AppColors} from '../config/theme';

export default function useAppColors(): AppColors {
  const isDark = useThemeStore((s) => s.isDark);
  return isDark ? DarkColors : LightColors;
}
