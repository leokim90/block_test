/**
 * 설정 화면 - 사운드, 진동, 테마 토글
 */

import { View, Text, Pressable, Switch, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useGameStore } from '../stores/gameStore';
import { DARK_THEME, LIGHT_THEME } from '../constants/theme';

export default function SettingsScreen() {
  const router = useRouter();
  const { settings, toggleSound, toggleHaptic, toggleTheme } = useGameStore();
  const colors = settings.theme === 'dark' ? DARK_THEME : LIGHT_THEME;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* 헤더 */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <Text style={[styles.backText, { color: colors.textSecondary }]}>
            {'<'} 뒤로
          </Text>
        </Pressable>
        <Text style={[styles.title, { color: colors.text }]}>설정</Text>
        <View style={{ width: 60 }} />
      </View>

      {/* 설정 항목 */}
      <View style={[styles.section, { backgroundColor: colors.surface }]}>
        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.text }]}>사운드</Text>
          <Switch
            value={settings.soundEnabled}
            onValueChange={toggleSound}
            trackColor={{ true: colors.accent }}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.cellBorder }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.text }]}>진동</Text>
          <Switch
            value={settings.hapticEnabled}
            onValueChange={toggleHaptic}
            trackColor={{ true: colors.accent }}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.cellBorder }]} />

        <View style={styles.row}>
          <Text style={[styles.label, { color: colors.text }]}>
            다크 모드
          </Text>
          <Switch
            value={settings.theme === 'dark'}
            onValueChange={toggleTheme}
            trackColor={{ true: colors.accent }}
          />
        </View>
      </View>

      {/* 버전 정보 */}
      <Text style={[styles.version, { color: colors.textSecondary }]}>
        BlockPop v1.0.0
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: 60,
    paddingHorizontal: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 32,
  },
  backButton: {
    padding: 8,
  },
  backText: {
    fontSize: 16,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
  },
  section: {
    borderRadius: 16,
    padding: 4,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
  },
  divider: {
    height: 1,
    marginHorizontal: 20,
  },
  version: {
    textAlign: 'center',
    marginTop: 40,
    fontSize: 14,
  },
});
