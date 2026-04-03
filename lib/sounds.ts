/**
 * 사운드 & 햅틱 피드백 매니저
 * expo-av로 효과음, expo-haptics로 진동 처리
 */

import * as Haptics from 'expo-haptics';

// --- 햅틱 피드백 ---

/** 블록 배치 시 가벼운 진동 */
export async function hapticPlace(): Promise<void> {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  } catch {}
}

/** 줄 클리어 시 중간 진동 */
export async function hapticClear(): Promise<void> {
  try {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  } catch {}
}

/** 콤보 달성 시 강한 진동 */
export async function hapticCombo(): Promise<void> {
  try {
    await Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Success
    );
  } catch {}
}

/** 게임 오버 시 에러 진동 */
export async function hapticGameOver(): Promise<void> {
  try {
    await Haptics.notificationAsync(
      Haptics.NotificationFeedbackType.Error
    );
  } catch {}
}

// --- 사운드 함수 stub (Task 4에서 expo-av 실제 구현으로 교체) ---

/** 블록 배치 효과음 */
export async function playPlace(): Promise<void> {}

/** 줄 클리어 효과음 */
export async function playClear(): Promise<void> {}

/** 콤보 달성 효과음 */
export async function playCombo(): Promise<void> {}

/** 게임 오버 효과음 */
export async function playGameOver(): Promise<void> {}
