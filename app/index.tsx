/**
 * 홈 화면 - 게임 시작점
 * 네온 스타일 로고 + 플레이 버튼 + 최고 점수
 */

import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useRouter } from 'expo-router';
import { useGameStore } from '../stores/gameStore';
import { DARK_THEME, LIGHT_THEME } from '../constants/theme';

export default function HomeScreen() {
  const router = useRouter();
  const { highScore, startGame, settings } = useGameStore();
  const colors = settings.theme === 'dark' ? DARK_THEME : LIGHT_THEME;

  // 게임 시작 후 게임 화면으로 이동
  const handlePlay = () => {
    startGame();
    router.push('/game');
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* 로고 */}
      <View style={styles.logoContainer}>
        <Text style={[styles.logo, { color: colors.accent }]}>BLOCK</Text>
        <Text style={[styles.logoPop, { color: '#FF6B6B' }]}>POP</Text>
      </View>
      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        블록을 맞추고 줄을 터뜨려라
      </Text>

      {/* 최고 점수 */}
      {highScore > 0 && (
        <View style={styles.highScoreBox}>
          <Text style={[styles.highScoreLabel, { color: colors.textSecondary }]}>
            BEST
          </Text>
          <Text style={[styles.highScoreValue, { color: colors.comboGlow }]}>
            {highScore.toLocaleString()}
          </Text>
        </View>
      )}

      {/* 플레이 버튼 */}
      <Pressable
        style={[styles.playButton, { backgroundColor: colors.accent }]}
        onPress={handlePlay}
      >
        <Text style={styles.playButtonText}>PLAY</Text>
      </Pressable>

      {/* 설정 버튼 */}
      <Pressable
        style={styles.settingsButton}
        onPress={() => router.push('/settings')}
      >
        <Text style={[styles.settingsText, { color: colors.textSecondary }]}>
          설정
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  logo: {
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: 4,
  },
  logoPop: {
    fontSize: 56,
    fontWeight: '900',
    letterSpacing: 2,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 48,
  },
  highScoreBox: {
    alignItems: 'center',
    marginBottom: 40,
  },
  highScoreLabel: {
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 2,
  },
  highScoreValue: {
    fontSize: 36,
    fontWeight: '800',
    marginTop: 4,
  },
  playButton: {
    paddingHorizontal: 64,
    paddingVertical: 18,
    borderRadius: 16,
    marginBottom: 24,
  },
  playButtonText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '800',
    letterSpacing: 4,
  },
  settingsButton: {
    padding: 12,
  },
  settingsText: {
    fontSize: 16,
  },
});
