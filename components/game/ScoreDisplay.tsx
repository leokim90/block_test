/**
 * 점수 표시 컴포넌트
 * 현재 점수, 최고 점수, 콤보 배지를 표시한다.
 */

import { View, Text, StyleSheet } from 'react-native';
import type { ThemeColors } from '../../constants/theme';

interface ScoreDisplayProps {
  score: number;
  highScore: number;
  combo: number;
  colors: ThemeColors;
}

/** 점수 + 최고 기록 + 콤보 배지 */
export default function ScoreDisplay({
  score,
  highScore,
  combo,
  colors,
}: ScoreDisplayProps) {
  return (
    <View>
      {/* 점수 행 */}
      <View style={styles.row}>
        <View style={styles.box}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>SCORE</Text>
          <Text style={[styles.value, { color: colors.text }]}>
            {score.toLocaleString()}
          </Text>
        </View>
        <View style={styles.box}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>BEST</Text>
          <Text style={[styles.value, { color: colors.comboGlow }]}>
            {highScore.toLocaleString()}
          </Text>
        </View>
      </View>

      {/* 콤보 배지 */}
      {combo >= 2 && (
        <Text style={[styles.combo, { color: colors.comboGlow }]}>
          COMBO x{combo}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  box: { alignItems: 'center' },
  label: { fontSize: 12, fontWeight: '600', letterSpacing: 2 },
  value: { fontSize: 24, fontWeight: '800' },
  combo: {
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 8,
    letterSpacing: 2,
  },
});
