/**
 * 루트 레이아웃 - expo-router 진입점
 * 전역 상태 초기화 + 네비게이션 설정 + GestureHandler 래핑
 */

import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useGameStore } from '../stores/gameStore';
import { preloadSounds } from '../lib/sounds';

export default function RootLayout() {
  const loadSavedData = useGameStore((s) => s.loadSavedData);
  const theme = useGameStore((s) => s.settings.theme);

  useEffect(() => {
    loadSavedData();
    preloadSounds();
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          animation: 'fade',
          contentStyle: {
            backgroundColor: theme === 'dark' ? '#0a0a1a' : '#F5F5F5',
          },
        }}
      />
    </GestureHandlerRootView>
  );
}
