import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { Colors } from '@/constants/theme';

// Load Vercel Web Analytics on web only (same tracker as Klar/NOFXLAND).
// Injected at runtime because Expo's single-output HTML template ignores +html.tsx.
function useVercelAnalytics() {
  useEffect(() => {
    if (Platform.OS !== 'web' || typeof document === 'undefined') return;
    if (document.getElementById('vercel-analytics')) return;
    const script = document.createElement('script');
    script.id = 'vercel-analytics';
    script.defer = true;
    script.src = '/_vercel/insights/script.js';
    document.head.appendChild(script);
  }, []);
}

export default function RootLayout() {
  useVercelAnalytics();
  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: Colors.background },
          animation: 'fade',
        }}
      />
    </>
  );
}
