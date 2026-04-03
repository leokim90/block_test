/**
 * 점수 시스템 유틸리티
 * AsyncStorage를 사용한 최고 점수 영속화
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

const HIGH_SCORE_KEY = '@blockpop_high_score';

/** 최고 점수 저장 */
export async function saveHighScore(score: number): Promise<void> {
  try {
    await AsyncStorage.setItem(HIGH_SCORE_KEY, String(score));
  } catch (e) {
    console.warn('최고 점수 저장 실패:', e);
  }
}

/** 최고 점수 불러오기 */
export async function loadHighScore(): Promise<number> {
  try {
    const value = await AsyncStorage.getItem(HIGH_SCORE_KEY);
    return value ? parseInt(value, 10) : 0;
  } catch (e) {
    console.warn('최고 점수 불러오기 실패:', e);
    return 0;
  }
}
