/**
 * 사운드 & 햅틱 피드백 매니저
 * expo-av로 효과음, expo-haptics로 진동 처리
 */

import * as Haptics from 'expo-haptics';
import { Audio } from 'expo-av';

// --- 사운드 캐시 ---
let soundPlace: Audio.Sound | null = null;
let soundClear: Audio.Sound | null = null;
let soundCombo: Audio.Sound | null = null;
let soundGameOver: Audio.Sound | null = null;

/** 앱 시작 시 사운드 프리로드 */
export async function preloadSounds(): Promise<void> {
  try {
    const [p, cl, co, go] = await Promise.all([
      Audio.Sound.createAsync(require('../assets/sounds/place.mp3')),
      Audio.Sound.createAsync(require('../assets/sounds/clear.mp3')),
      Audio.Sound.createAsync(require('../assets/sounds/combo.mp3')),
      Audio.Sound.createAsync(require('../assets/sounds/gameover.mp3')),
    ]);
    soundPlace = p.sound;
    soundClear = cl.sound;
    soundCombo = co.sound;
    soundGameOver = go.sound;
  } catch {}
}

/** 사운드 재생 (처음부터 다시) */
async function play(sound: Audio.Sound | null): Promise<void> {
  if (!sound) return;
  try {
    await sound.setPositionAsync(0);
    await sound.playAsync();
  } catch {}
}

// --- 사운드 재생 ---

/** 블록 배치 효과음 */
export async function playPlace(): Promise<void> {
  await play(soundPlace);
}

/** 줄 클리어 효과음 */
export async function playClear(): Promise<void> {
  await play(soundClear);
}

/** 콤보 효과음 */
export async function playCombo(): Promise<void> {
  await play(soundCombo);
}

/** 게임 오버 효과음 */
export async function playGameOver(): Promise<void> {
  await play(soundGameOver);
}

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
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  } catch {}
}

/** 게임 오버 시 에러 진동 */
export async function hapticGameOver(): Promise<void> {
  try {
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
  } catch {}
}
