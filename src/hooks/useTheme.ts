import { useEffect } from 'react';
import { readableOn } from '@/lib/format';
import { useUi } from '@/store/ui';
import { useSettings } from './useSettings';

/** Applies light/dark mode. Also used on the sign-in pages, which have no settings to read. */
export function useColorScheme(): void {
  const theme = useUi((s) => s.theme);
  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () => document.documentElement.classList.toggle('dark', theme === 'dark' || (theme === 'system' && media.matches));
    apply();
    media.addEventListener('change', apply);
    return () => media.removeEventListener('change', apply);
  }, [theme]);
}

/** Applies light/dark mode and the agency's brand colour (CSS variables, never hard-coded colours). */
export function useThemeEffects(): void {
  useColorScheme();
  const { data: settings } = useSettings();
  const brand = settings?.brandColor;

  useEffect(() => {
    const root = document.documentElement;
    if (brand && /^#[0-9a-f]{6}$/i.test(brand)) {
      root.style.setProperty('--brand', brand);
      root.style.setProperty('--brand-foreground', readableOn(brand));
    } else {
      root.style.removeProperty('--brand');
      root.style.removeProperty('--brand-foreground');
    }
  }, [brand]);
}
