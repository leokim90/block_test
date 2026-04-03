# BlockPop MVP 폴리싱 구현 플랜

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** game.tsx 컴포넌트 분리, 줄 클리어 애니메이션, 효과음, 테스트를 추가하여 Google Play 출시 품질로 완성한다.

**Architecture:** game.tsx(409줄)를 Board, BlockPiece, ScoreDisplay 컴포넌트 + useGameDrag 훅으로 분리. gameStore에 clearingCells 상태를 추가하여 애니메이션 타이밍 제어. lib/sounds.ts에 expo-av 프리로드 추가.

**Tech Stack:** React Native (Expo SDK 54), TypeScript, Zustand, react-native-reanimated, react-native-gesture-handler, expo-av, expo-haptics, Jest + ts-jest

---

## 파일 구조

### 생성할 파일
| 파일 | 책임 |
|------|------|
| `components/game/Board.tsx` | 8x8 그리드 렌더링, 고스트 프리뷰, 클리어 애니메이션 |
| `components/game/BlockPiece.tsx` | 트레이 블록 1개 렌더링 + Pan 제스처 |
| `components/game/ScoreDisplay.tsx` | SCORE + BEST + 콤보 배지 |
| `hooks/useGameDrag.ts` | 드래그 좌표→보드 좌표 변환, canPlace, place 호출 |
| `__tests__/engine.test.ts` | engine.ts 순수 함수 13개 테스트 |
| `jest.config.js` | Jest 설정 |
| `assets/sounds/place.mp3` | 배치 효과음 |
| `assets/sounds/clear.mp3` | 줄 클리어 효과음 |
| `assets/sounds/combo.mp3` | 콤보 효과음 |
| `assets/sounds/gameover.mp3` | 게임 오버 효과음 |

### 수정할 파일
| 파일 | 변경 내용 |
|------|----------|
| `app/game.tsx` | 컴포넌트 임포트로 교체, ~150줄로 축소 |
| `stores/gameStore.ts` | `clearingCells` 상태 추가, place() 애니메이션 타이밍 분리 |
| `constants/theme.ts` | `FLOAT_OFFSET_Y`, `PIECE_CELL`, `BOARD_MARGIN_H`, `BOARD_PAD` 상수 추가 |
| `lib/sounds.ts` | expo-av 사운드 프리로드 + 재생 함수 추가 |
| `app/_layout.tsx` | 사운드 프리로드 호출 추가 |
| `package.json` | jest, ts-jest, @types/jest devDependencies 추가 |
| `types/game.ts` | `ClearingState` 타입 추가 |

### 삭제할 파일
| 파일 | 이유 |
|------|------|
| `App.tsx` | expo-router에서 미사용 레거시 |

---

## Task 1: 상수 통일 및 레거시 정리

**Files:**
- Modify: `constants/theme.ts:1-61`
- Modify: `app/game.tsx:22-32` (이후 태스크에서 전면 재작성)
- Delete: `App.tsx`

- [ ] **Step 1: constants/theme.ts에 레이아웃 상수 추가**

`constants/theme.ts` 파일 끝에 추가:

```typescript
// --- 레이아웃 상수 ---

/** 보드 좌우 여백 */
export const BOARD_MARGIN_H = 16;
/** 보드 내부 패딩 */
export const BOARD_PAD = 4;
/** 드래그 시 손가락 위 오프셋 */
export const FLOAT_OFFSET_Y = -80;
/** 트레이 블록 셀 크기 */
export const PIECE_CELL = 16;
```

- [ ] **Step 2: App.tsx 삭제**

```bash
rm /Users/leokim/workspace/block_pop/App.tsx
```

- [ ] **Step 3: 커밋**

```bash
git add constants/theme.ts
git rm App.tsx
git commit -m "정리: 레이아웃 상수 통합 및 레거시 App.tsx 삭제"
```

---

## Task 2: 테스트 인프라 구축 + engine.ts 테스트

**Files:**
- Create: `jest.config.js`
- Create: `__tests__/engine.test.ts`
- Modify: `package.json` (devDependencies)

- [ ] **Step 1: Jest 의존성 설치**

```bash
cd /Users/leokim/workspace/block_pop
npm install --save-dev jest ts-jest @types/jest
```

- [ ] **Step 2: jest.config.js 작성**

```javascript
/** @type {import('jest').Config} */
module.exports = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  roots: ['<rootDir>/__tests__'],
  moduleFileExtensions: ['ts', 'tsx', 'js'],
  transform: {
    '^.+\\.tsx?$': 'ts-jest',
  },
};
```

- [ ] **Step 3: engine.test.ts 작성 — 13개 테스트**

```typescript
/**
 * 게임 엔진 단위 테스트
 * lib/engine.ts의 순수 함수를 검증한다.
 */

import {
  createEmptyBoard,
  canPlace,
  placePiece,
  findCompletedLines,
  clearLines,
  calculateScore,
  isGameOver,
} from '../lib/engine';
import type { Board, BlockPiece } from '../types/game';

// --- 테스트용 헬퍼 ---

/** 2x2 정사각형 블록 생성 */
function makeSquarePiece(colorId = 1): BlockPiece {
  return {
    id: 'test_square',
    shape: [
      [true, true],
      [true, true],
    ],
    colorId,
    width: 2,
    height: 2,
  };
}

/** 가로 3칸 블록 생성 */
function makeH3Piece(colorId = 2): BlockPiece {
  return {
    id: 'test_h3',
    shape: [[true, true, true]],
    colorId,
    width: 3,
    height: 1,
  };
}

/** 1x1 단일 블록 생성 */
function makeDotPiece(colorId = 3): BlockPiece {
  return {
    id: 'test_dot',
    shape: [[true]],
    colorId,
    width: 1,
    height: 1,
  };
}

/** 특정 행을 colorId로 채운 보드 반환 */
function fillRow(board: Board, row: number, colorId = 1): Board {
  const b = board.map((r) => [...r]);
  for (let c = 0; c < 8; c++) {
    b[row][c] = colorId;
  }
  return b;
}

/** 특정 열을 colorId로 채운 보드 반환 */
function fillCol(board: Board, col: number, colorId = 1): Board {
  const b = board.map((r) => [...r]);
  for (let r = 0; r < 8; r++) {
    b[r][col] = colorId;
  }
  return b;
}

// --- canPlace ---

describe('canPlace', () => {
  test('빈 보드에 정상 배치 → true', () => {
    const board = createEmptyBoard();
    const piece = makeSquarePiece();
    expect(canPlace(board, piece, { row: 0, col: 0 })).toBe(true);
  });

  test('보드 범위 초과 → false', () => {
    const board = createEmptyBoard();
    const piece = makeSquarePiece();
    // 2x2 블록을 (7,7)에 놓으면 범위 초과
    expect(canPlace(board, piece, { row: 7, col: 7 })).toBe(false);
  });

  test('기존 블록과 겹침 → false', () => {
    let board = createEmptyBoard();
    // (0,0)에 블록을 미리 배치
    board[0][0] = 1;
    const piece = makeSquarePiece();
    expect(canPlace(board, piece, { row: 0, col: 0 })).toBe(false);
  });
});

// --- placePiece ---

describe('placePiece', () => {
  test('배치 후 보드에 colorId 반영', () => {
    const board = createEmptyBoard();
    const piece = makeSquarePiece(5);
    const newBoard = placePiece(board, piece, { row: 3, col: 3 });

    expect(newBoard[3][3]).toBe(5);
    expect(newBoard[3][4]).toBe(5);
    expect(newBoard[4][3]).toBe(5);
    expect(newBoard[4][4]).toBe(5);
  });

  test('원본 보드 불변성 유지', () => {
    const board = createEmptyBoard();
    const piece = makeDotPiece(1);
    const newBoard = placePiece(board, piece, { row: 0, col: 0 });

    // 원본 보드는 변경되지 않아야 함
    expect(board[0][0]).toBe(0);
    expect(newBoard[0][0]).toBe(1);
  });
});

// --- findCompletedLines ---

describe('findCompletedLines', () => {
  test('가로 1줄 완성 감지', () => {
    const board = fillRow(createEmptyBoard(), 3);
    const { rows, cols } = findCompletedLines(board);

    expect(rows).toEqual([3]);
    expect(cols).toEqual([]);
  });

  test('세로 1줄 완성 감지', () => {
    const board = fillCol(createEmptyBoard(), 5);
    const { rows, cols } = findCompletedLines(board);

    expect(rows).toEqual([]);
    expect(cols).toEqual([5]);
  });

  test('가로+세로 동시 완성 감지', () => {
    let board = fillRow(createEmptyBoard(), 2);
    board = fillCol(board, 4);
    const { rows, cols } = findCompletedLines(board);

    expect(rows).toEqual([2]);
    expect(cols).toEqual([4]);
  });
});

// --- clearLines ---

describe('clearLines', () => {
  test('완성 줄 제거 후 해당 셀 0', () => {
    const board = fillRow(createEmptyBoard(), 0);
    const newBoard = clearLines(board, [0], []);

    // 클리어된 행은 모두 0
    expect(newBoard[0].every((c) => c === 0)).toBe(true);
  });
});

// --- calculateScore ---

describe('calculateScore', () => {
  test('기본 점수 (배치만, 클리어 없음)', () => {
    // 4칸 블록 배치, 줄 클리어 없음
    const piece = makeSquarePiece();
    const event = calculateScore(piece, 0, 0);

    // 4칸 × 10 = 40, 콤보 미적용 (클리어 없으므로)
    expect(event.placementScore).toBe(40);
    expect(event.clearScore).toBe(0);
    expect(event.total).toBe(40);
  });

  test('콤보 배율 적용 확인', () => {
    // 3칸 블록 + 2줄 클리어 + 콤보 2회
    const piece = makeH3Piece();
    const event = calculateScore(piece, 2, 2);

    // 배치: 3×10=30, 클리어: 2×100=200, 콤보: 1.5x
    // total = floor((30 + 200) × 1.5) = 345
    expect(event.placementScore).toBe(30);
    expect(event.clearScore).toBe(200);
    expect(event.comboMultiplier).toBe(1.5);
    expect(event.total).toBe(345);
  });
});

// --- isGameOver ---

describe('isGameOver', () => {
  test('배치 가능한 블록 있음 → false', () => {
    const board = createEmptyBoard();
    const pieces = [makeSquarePiece(), null, null];
    expect(isGameOver(board, pieces)).toBe(false);
  });

  test('모든 블록 배치 불가 → true', () => {
    // 보드를 거의 가득 채움 (dot 블록만 남기고)
    const board = createEmptyBoard();
    // 모든 셀을 채움
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        board[r][c] = 1;
      }
    }
    // 2x2 블록은 어디에도 놓을 수 없음
    const pieces = [makeSquarePiece(), null, null];
    expect(isGameOver(board, pieces)).toBe(true);
  });
});
```

- [ ] **Step 4: 테스트 실행 및 통과 확인**

```bash
npx jest --verbose
```

Expected: 13개 전체 PASS

- [ ] **Step 5: package.json에 test 스크립트 추가**

package.json의 "scripts"에 추가:
```json
"test": "jest --verbose"
```

- [ ] **Step 6: 커밋**

```bash
git add jest.config.js __tests__/engine.test.ts package.json package-lock.json
git commit -m "테스트: engine.ts 순수 함수 13개 단위 테스트 추가"
```

---

## Task 3: 타입 확장 + gameStore 클리어 애니메이션 상태 추가

**Files:**
- Modify: `types/game.ts:1-79`
- Modify: `stores/gameStore.ts:1-162`

- [ ] **Step 1: types/game.ts에 ClearingState 타입 추가**

파일 끝에 추가:

```typescript
// --- 클리어 애니메이션 ---

/** 클리어 애니메이션 진행 중인 셀들 */
export interface ClearingState {
  /** 클리어 중인 셀 좌표 목록 */
  cells: Position[];
  /** 클리어 이후 적용할 보드 */
  boardAfterClear: Board;
}
```

- [ ] **Step 2: gameStore.ts 수정 — clearingState 상태 + 애니메이션 분리**

`stores/gameStore.ts` 전체를 다음으로 교체:

```typescript
/**
 * Zustand 게임 상태 관리 스토어
 * 게임의 모든 상태와 액션을 중앙 관리한다.
 */

import { create } from 'zustand';
import {
  Board,
  BlockPiece,
  GamePhase,
  Position,
  Settings,
  ClearingState,
} from '../types/game';
import {
  createEmptyBoard,
  canPlace,
  placePiece,
  findCompletedLines,
  clearLines,
  calculateScore,
  isGameOver,
} from '../lib/engine';
import { createPieceSet } from '../lib/blocks';
import { saveHighScore, loadHighScore } from '../lib/scoring';
import {
  hapticPlace,
  hapticClear,
  hapticCombo,
  hapticGameOver,
  playPlace,
  playClear,
  playCombo,
  playGameOver,
} from '../lib/sounds';

interface GameStore {
  // 상태
  board: Board;
  currentPieces: (BlockPiece | null)[];
  score: number;
  highScore: number;
  combo: number;
  phase: GamePhase;
  settings: Settings;
  /** 줄 클리어 애니메이션 중인 상태 (null이면 애니메이션 없음) */
  clearingState: ClearingState | null;

  // 액션
  startGame: () => void;
  place: (pieceIndex: number, pos: Position) => void;
  /** 클리어 애니메이션 완료 후 호출 — 실제 보드 갱신 */
  finishClearing: () => void;
  loadSavedData: () => Promise<void>;
  toggleSound: () => void;
  toggleHaptic: () => void;
  toggleTheme: () => void;
}

export const useGameStore = create<GameStore>((set, get) => ({
  // --- 초기 상태 ---
  board: createEmptyBoard(),
  currentPieces: [null, null, null],
  score: 0,
  highScore: 0,
  combo: 0,
  phase: 'idle',
  settings: {
    soundEnabled: true,
    hapticEnabled: true,
    theme: 'dark',
  },
  clearingState: null,

  // --- 게임 시작 ---
  startGame: () => {
    const pieces = createPieceSet();
    set({
      board: createEmptyBoard(),
      currentPieces: pieces,
      score: 0,
      combo: 0,
      phase: 'playing',
      clearingState: null,
    });
  },

  // --- 블록 배치 ---
  place: (pieceIndex: number, pos: Position) => {
    const { board, currentPieces, score, highScore, combo, settings } = get();
    const piece = currentPieces[pieceIndex];
    if (!piece || !canPlace(board, piece, pos)) return;

    // 블록 배치
    const boardAfterPlace = placePiece(board, piece, pos);

    // 피드백: 배치
    if (settings.hapticEnabled) hapticPlace();
    if (settings.soundEnabled) playPlace();

    // 줄 클리어 체크
    const { rows, cols } = findCompletedLines(boardAfterPlace);
    const linesCleared = rows.length + cols.length;
    const newCombo = linesCleared > 0 ? combo + 1 : 0;

    // 점수 계산
    const scoreEvent = calculateScore(piece, linesCleared, newCombo);
    const newScore = score + scoreEvent.total;
    const newHighScore = Math.max(newScore, highScore);

    if (newHighScore > highScore) {
      saveHighScore(newHighScore);
    }

    // 배치한 블록 제거
    const newPieces = [...currentPieces];
    newPieces[pieceIndex] = null;
    const allUsed = newPieces.every((p) => p === null);
    const finalPieces = allUsed ? createPieceSet() : newPieces;

    if (linesCleared > 0) {
      // 클리어할 셀 좌표 수집
      const clearCells: Position[] = [];
      for (const r of rows) {
        for (let c = 0; c < 8; c++) {
          clearCells.push({ row: r, col: c });
        }
      }
      for (const c of cols) {
        for (let r = 0; r < 8; r++) {
          // 가로/세로 교차점 중복 방지
          if (!rows.includes(r)) {
            clearCells.push({ row: r, col: c });
          }
        }
      }

      const boardAfterClear = clearLines(boardAfterPlace, rows, cols);

      // 피드백: 클리어
      if (settings.hapticEnabled) {
        if (newCombo >= 2) hapticCombo();
        else hapticClear();
      }
      if (settings.soundEnabled) {
        if (newCombo >= 2) playCombo();
        else playClear();
      }

      // 애니메이션 상태로 전환 (보드는 아직 클리어 전 상태 유지)
      set({
        board: boardAfterPlace,
        currentPieces: finalPieces,
        score: newScore,
        highScore: newHighScore,
        combo: newCombo,
        clearingState: { cells: clearCells, boardAfterClear },
      });
    } else {
      // 클리어 없음 — 즉시 게임오버 판정
      const gameOver = isGameOver(boardAfterPlace, finalPieces);
      if (gameOver) {
        if (settings.hapticEnabled) hapticGameOver();
        if (settings.soundEnabled) playGameOver();
      }

      set({
        board: boardAfterPlace,
        currentPieces: finalPieces,
        score: newScore,
        highScore: newHighScore,
        combo: newCombo,
        phase: gameOver ? 'gameover' : 'playing',
        clearingState: null,
      });
    }
  },

  // --- 클리어 애니메이션 완료 후 호출 ---
  finishClearing: () => {
    const { clearingState, currentPieces, settings } = get();
    if (!clearingState) return;

    const gameOver = isGameOver(clearingState.boardAfterClear, currentPieces);
    if (gameOver) {
      if (settings.hapticEnabled) hapticGameOver();
      if (settings.soundEnabled) playGameOver();
    }

    set({
      board: clearingState.boardAfterClear,
      clearingState: null,
      phase: gameOver ? 'gameover' : 'playing',
    });
  },

  // --- 저장 데이터 불러오기 ---
  loadSavedData: async () => {
    const highScore = await loadHighScore();
    set({ highScore });
  },

  // --- 설정 토글 ---
  toggleSound: () =>
    set((state) => ({
      settings: { ...state.settings, soundEnabled: !state.settings.soundEnabled },
    })),

  toggleHaptic: () =>
    set((state) => ({
      settings: { ...state.settings, hapticEnabled: !state.settings.hapticEnabled },
    })),

  toggleTheme: () =>
    set((state) => ({
      settings: {
        ...state.settings,
        theme: state.settings.theme === 'dark' ? 'light' : 'dark',
      },
    })),
}));
```

- [ ] **Step 3: 커밋**

```bash
git add types/game.ts stores/gameStore.ts
git commit -m "기능: clearingState 상태 추가 및 place() 애니메이션 타이밍 분리"
```

---

## Task 4: 효과음 구현 (lib/sounds.ts + 에셋)

**Files:**
- Modify: `lib/sounds.ts:1-40`
- Modify: `app/_layout.tsx:1-34`
- Create: `assets/sounds/place.mp3`
- Create: `assets/sounds/clear.mp3`
- Create: `assets/sounds/combo.mp3`
- Create: `assets/sounds/gameover.mp3`

- [ ] **Step 1: 무료 효과음 다운로드**

freesound.org에서 CC0 라이선스 사운드 4개를 다운로드하여 `assets/sounds/`에 저장한다.
- `place.mp3` — 짧은 팝/클릭 (~0.1s)
- `clear.mp3` — 스위프 (~0.3s)
- `combo.mp3` — 상승 차임 (~0.4s)
- `gameover.mp3` — 낮은 종료음 (~0.5s)

> 이 단계는 수동으로 에셋을 준비해야 한다. 에셋이 없으면 빈 mp3 파일로 대체 후 나중에 교체 가능.

- [ ] **Step 2: lib/sounds.ts 전체 교체**

```typescript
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
```

- [ ] **Step 3: app/_layout.tsx에 사운드 프리로드 추가**

```typescript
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
```

- [ ] **Step 4: 앱 실행하여 사운드 재생 확인**

```bash
cd /Users/leokim/workspace/block_pop && npm start
```

블록 배치, 줄 클리어, 콤보, 게임 오버 시 효과음이 재생되는지 확인.

- [ ] **Step 5: 커밋**

```bash
git add lib/sounds.ts app/_layout.tsx assets/sounds/
git commit -m "기능: expo-av 효과음 4종 프리로드 및 재생 구현"
```

---

## Task 5: ScoreDisplay 컴포넌트 추출

**Files:**
- Create: `components/game/ScoreDisplay.tsx`

- [ ] **Step 1: ScoreDisplay.tsx 작성**

```typescript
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
```

- [ ] **Step 2: 커밋**

```bash
git add components/game/ScoreDisplay.tsx
git commit -m "리팩토링: ScoreDisplay 컴포넌트 추출"
```

---

## Task 6: Board 컴포넌트 추출 (클리어 애니메이션 포함)

**Files:**
- Create: `components/game/Board.tsx`

- [ ] **Step 1: Board.tsx 작성**

```typescript
/**
 * 8x8 게임 보드 렌더링 컴포넌트
 * 셀 색상, 고스트 프리뷰, 줄 클리어 애니메이션을 처리한다.
 */

import { View, StyleSheet } from 'react-native';
import { useCallback, useEffect } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSequence,
  withTiming,
  withDelay,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import type { Board as BoardType, Position } from '../../types/game';
import type { ThemeColors } from '../../constants/theme';
import { BOARD_SIZE, CELL_GAP, BOARD_PAD } from '../../constants/theme';

interface BoardProps {
  board: BoardType;
  blockColors: readonly string[];
  colors: ThemeColors;
  cellSize: number;
  cellSpan: number;
  /** 고스트 프리뷰 셀 판별 함수 */
  isGhost: (row: number, col: number) => boolean;
  /** 고스트가 유효한 배치 위치인지 */
  ghostValid: boolean;
  /** 드래그 중인 블록의 colorId */
  ghostColorId: number | null;
  /** 클리어 애니메이션 중인 셀 좌표 */
  clearingCells: Position[];
  /** 클리어 애니메이션 완료 콜백 */
  onClearAnimationDone: () => void;
  /** 보드 View ref (좌표 측정용) */
  boardViewRef: React.RefObject<View>;
  /** 레이아웃 변경 시 좌표 재측정 */
  onLayout: () => void;
}

/** 클리어 애니메이션 총 시간 (ms) */
const CLEAR_FLASH_MS = 150;
const CLEAR_SHRINK_MS = 200;
const CLEAR_TOTAL_MS = CLEAR_FLASH_MS + CLEAR_SHRINK_MS;

/** 배치 바운스 시간 (ms) */
const PLACE_BOUNCE_MS = 150;

/** 개별 셀 (애니메이션 가능) */
function AnimatedCell({
  filled,
  isClearing,
  bgColor,
  cellSize,
  borderColor,
  shadowColor,
  onAnimDone,
  isFirstClearing,
}: {
  filled: boolean;
  isClearing: boolean;
  bgColor: string;
  cellSize: number;
  borderColor: string;
  shadowColor: string;
  onAnimDone: (() => void) | null;
  isFirstClearing: boolean;
}) {
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);
  const bg = useSharedValue(0);

  // 클리어 애니메이션
  useEffect(() => {
    if (!isClearing) return;

    // flash(흰색 번쩍) → shrink(축소+페이드)
    bg.value = withSequence(
      withTiming(1, { duration: CLEAR_FLASH_MS }),
      withTiming(0, { duration: CLEAR_SHRINK_MS }),
    );
    scale.value = withDelay(
      CLEAR_FLASH_MS,
      withTiming(0, { duration: CLEAR_SHRINK_MS, easing: Easing.in(Easing.ease) }),
    );
    opacity.value = withDelay(
      CLEAR_FLASH_MS,
      withTiming(0, {
        duration: CLEAR_SHRINK_MS,
      }),
    );

    // 첫 번째 클리어 셀에서만 완료 콜백 발동 (중복 방지)
    if (isFirstClearing && onAnimDone) {
      const timer = setTimeout(onAnimDone, CLEAR_TOTAL_MS + 30);
      return () => clearTimeout(timer);
    }
  }, [isClearing]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[
        styles.cell,
        {
          width: cellSize,
          height: cellSize,
          backgroundColor: bgColor,
          borderColor,
          ...(filled && {
            shadowColor,
            shadowOpacity: 0.6,
            shadowRadius: 4,
            shadowOffset: { width: 0, height: 0 },
            elevation: 3,
          }),
        },
        isClearing && animStyle,
      ]}
    />
  );
}

/** 8x8 게임 보드 */
export default function Board({
  board,
  blockColors,
  colors,
  cellSize,
  cellSpan,
  isGhost,
  ghostValid,
  ghostColorId,
  clearingCells,
  onClearAnimationDone,
  boardViewRef,
  onLayout,
}: BoardProps) {
  // 클리어 셀 빠른 조회용 Set
  const clearingSet = new Set(
    clearingCells.map((p) => `${p.row},${p.col}`),
  );

  let isFirstClearing = true;

  return (
    <View
      ref={boardViewRef}
      onLayout={onLayout}
      style={[styles.board, { backgroundColor: colors.boardBg }]}
    >
      {board.map((row, r) => (
        <View key={r} style={styles.bRow}>
          {row.map((cell, c) => {
            const ghost = isGhost(r, c);
            const filled = cell !== 0;
            const clearing = clearingSet.has(`${r},${c}`);

            let bg: string = colors.cellEmpty;
            if (filled) {
              bg = blockColors[cell] as string;
            } else if (ghost) {
              bg = ghostValid
                ? `${blockColors[ghostColorId ?? 1]}50`
                : 'rgba(255,80,80,0.3)';
            }

            let firstFlag = false;
            if (clearing && isFirstClearing) {
              firstFlag = true;
              isFirstClearing = false;
            }

            return (
              <AnimatedCell
                key={`${r}-${c}`}
                filled={filled}
                isClearing={clearing}
                bgColor={bg}
                cellSize={cellSize}
                borderColor={colors.cellBorder}
                shadowColor={filled ? (blockColors[cell] as string) : 'transparent'}
                onAnimDone={onClearAnimationDone}
                isFirstClearing={firstFlag}
              />
            );
          })}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  board: { alignSelf: 'center', borderRadius: 12, padding: BOARD_PAD },
  bRow: { flexDirection: 'row' },
  cell: { borderWidth: 0.5, borderRadius: 4, margin: CELL_GAP },
});
```

- [ ] **Step 2: 커밋**

```bash
git add components/game/Board.tsx
git commit -m "리팩토링: Board 컴포넌트 추출 + 줄 클리어 애니메이션 구현"
```

---

## Task 7: BlockPiece 컴포넌트 추출

**Files:**
- Create: `components/game/BlockPiece.tsx`

- [ ] **Step 1: BlockPiece.tsx 작성**

```typescript
/**
 * 트레이 블록 조각 컴포넌트
 * 하단 트레이에서 블록을 렌더링하고, Pan 제스처를 소유한다.
 */

import { View, StyleSheet } from 'react-native';
import { useMemo } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import type { BlockPiece as BlockPieceType } from '../../types/game';
import { PIECE_CELL, FLOAT_OFFSET_Y } from '../../constants/theme';

interface BlockPieceProps {
  piece: BlockPieceType;
  index: number;
  isDragging: boolean;
  blockColors: readonly string[];
  cellSize: number;
  cellSpan: number;
  /** 드래그 시작 시 보드 좌표 측정 요청 */
  onMeasure: () => void;
  onDragStart: (index: number) => void;
  onDragMove: (absoluteX: number, absoluteY: number, index: number) => void;
  onDragEnd: (absoluteX: number, absoluteY: number, index: number) => void;
  onDragCancel: () => void;
  /** 플로팅 블록 위치 업데이트용 shared values */
  floatX: Animated.SharedValue<number>;
  floatY: Animated.SharedValue<number>;
  floatOpacity: Animated.SharedValue<number>;
}

/** 트레이의 블록 조각 1개 */
export default function BlockPiece({
  piece,
  index,
  isDragging,
  blockColors,
  cellSize,
  cellSpan,
  onMeasure,
  onDragStart,
  onDragMove,
  onDragEnd,
  onDragCancel,
  floatX,
  floatY,
  floatOpacity,
}: BlockPieceProps) {
  const gesture = useMemo(
    () =>
      Gesture.Pan()
        .onBegin((e) => {
          floatX.value = e.absoluteX;
          floatY.value = e.absoluteY + FLOAT_OFFSET_Y;
          floatOpacity.value = withTiming(1, { duration: 80 });
          runOnJS(onMeasure)();
          runOnJS(onDragStart)(index);
        })
        .onUpdate((e) => {
          floatX.value = e.absoluteX;
          floatY.value = e.absoluteY + FLOAT_OFFSET_Y;
          runOnJS(onDragMove)(e.absoluteX, e.absoluteY, index);
        })
        .onEnd((e) => {
          floatOpacity.value = withTiming(0, { duration: 120 });
          runOnJS(onDragEnd)(e.absoluteX, e.absoluteY, index);
        })
        .onFinalize(() => {
          floatOpacity.value = withTiming(0, { duration: 120 });
          runOnJS(onDragCancel)();
        })
        .minDistance(5),
    [piece.id],
  );

  return (
    <GestureDetector gesture={gesture}>
      <Animated.View style={[styles.slot, isDragging && { opacity: 0.3 }]}>
        {piece.shape.map((row, r) => (
          <View key={r} style={styles.pRow}>
            {row.map((cell, c) => (
              <View
                key={c}
                style={[
                  styles.pCell,
                  {
                    backgroundColor: cell
                      ? (blockColors[piece.colorId] as string)
                      : 'transparent',
                  },
                ]}
              />
            ))}
          </View>
        ))}
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  slot: {
    minWidth: 80,
    minHeight: 80,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 8,
    borderRadius: 12,
  },
  pRow: { flexDirection: 'row' },
  pCell: { width: PIECE_CELL, height: PIECE_CELL, borderRadius: 3, margin: 1 },
});
```

- [ ] **Step 2: 커밋**

```bash
git add components/game/BlockPiece.tsx
git commit -m "리팩토링: BlockPiece 컴포넌트 추출 (Pan 제스처 포함)"
```

---

## Task 8: useGameDrag 훅 추출

**Files:**
- Create: `hooks/useGameDrag.ts`

- [ ] **Step 1: useGameDrag.ts 작성**

```typescript
/**
 * 드래그&드롭 게임 로직 훅
 * 드래그 좌표 → 보드 좌표 변환, canPlace 검증, 고스트 프리뷰 관리
 */

import { useCallback, useRef, useState } from 'react';
import type { View } from 'react-native';
import { useSharedValue } from 'react-native-reanimated';
import { useGameStore } from '../stores/gameStore';
import { canPlace } from '../lib/engine';
import type { Position, BlockPiece } from '../types/game';
import { FLOAT_OFFSET_Y, BOARD_PAD } from '../constants/theme';

interface UseGameDragResult {
  /** 현재 드래그 중인 블록 인덱스 (null이면 없음) */
  dragIdx: number | null;
  /** 고스트 프리뷰 보드 좌표 */
  ghostPos: Position | null;
  /** 고스트 위치가 유효한 배치 위치인지 */
  ghostValid: boolean;
  /** 플로팅 블록 X 위치 (shared value) */
  floatX: ReturnType<typeof useSharedValue<number>>;
  /** 플로팅 블록 Y 위치 (shared value) */
  floatY: ReturnType<typeof useSharedValue<number>>;
  /** 플로팅 블록 투명도 (shared value) */
  floatOpacity: ReturnType<typeof useSharedValue<number>>;
  /** 보드 View ref */
  boardViewRef: React.RefObject<View>;
  /** 보드 좌표 측정 */
  measure: () => void;
  /** 드래그 시작 */
  onDragStart: (index: number) => void;
  /** 드래그 이동 */
  onDragMove: (absoluteX: number, absoluteY: number, index: number) => void;
  /** 드래그 종료 (배치 시도) */
  onDragEnd: (absoluteX: number, absoluteY: number, index: number) => void;
  /** 드래그 취소 */
  onDragCancel: () => void;
}

/** 드래그&드롭 블록 배치 훅 */
export function useGameDrag(cellSpan: number): UseGameDragResult {
  const board = useGameStore((s) => s.board);
  const currentPieces = useGameStore((s) => s.currentPieces);
  const place = useGameStore((s) => s.place);

  // Refs: gesture worklet → JS 콜백에서 최신 값 접근용
  const boardRef = useRef(board);
  boardRef.current = board;
  const piecesRef = useRef(currentPieces);
  piecesRef.current = currentPieces;
  const placeRef = useRef(place);
  placeRef.current = place;

  // 보드 절대 좌표
  const boardPos = useRef({ x: 0, y: 0 });
  const boardViewRef = useRef<View>(null);

  // 드래그 UI 상태
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [ghostPos, setGhostPos] = useState<Position | null>(null);
  const [ghostValid, setGhostValid] = useState(false);

  // Shared values (UI thread)
  const floatX = useSharedValue(0);
  const floatY = useSharedValue(0);
  const floatOpacity = useSharedValue(0);

  // 보드 위치 측정
  const measure = useCallback(() => {
    boardViewRef.current?.measureInWindow((x, y) => {
      boardPos.current = { x: x + BOARD_PAD, y: y + BOARD_PAD };
    });
  }, []);

  // 절대 좌표 → 보드 셀 좌표 변환
  const toCell = useCallback(
    (ax: number, ay: number, p: BlockPiece): Position => {
      const { x, y } = boardPos.current;
      return {
        row: Math.round((ay + FLOAT_OFFSET_Y - y) / cellSpan - p.height / 2),
        col: Math.round((ax - x) / cellSpan - p.width / 2),
      };
    },
    [cellSpan],
  );

  const onDragStart = useCallback((i: number) => {
    setDragIdx(i);
    setGhostPos(null);
  }, []);

  const onDragMove = useCallback(
    (ax: number, ay: number, i: number) => {
      const p = piecesRef.current[i];
      if (!p) return;
      const pos = toCell(ax, ay, p);
      setGhostPos(pos);
      setGhostValid(canPlace(boardRef.current, p, pos));
    },
    [toCell],
  );

  const onDragEnd = useCallback(
    (ax: number, ay: number, i: number) => {
      const p = piecesRef.current[i];
      if (!p) return;
      const pos = toCell(ax, ay, p);
      if (canPlace(boardRef.current, p, pos)) {
        placeRef.current(i, pos);
      }
      setDragIdx(null);
      setGhostPos(null);
    },
    [toCell],
  );

  const onDragCancel = useCallback(() => {
    setDragIdx(null);
    setGhostPos(null);
  }, []);

  return {
    dragIdx,
    ghostPos,
    ghostValid,
    floatX,
    floatY,
    floatOpacity,
    boardViewRef,
    measure,
    onDragStart,
    onDragMove,
    onDragEnd,
    onDragCancel,
  };
}
```

- [ ] **Step 2: 커밋**

```bash
git add hooks/useGameDrag.ts
git commit -m "리팩토링: useGameDrag 훅 추출 (드래그 로직 분리)"
```

---

## Task 9: game.tsx 재작성 (컴포넌트 조합)

**Files:**
- Modify: `app/game.tsx:1-409` (전체 교체)

- [ ] **Step 1: game.tsx 전체 교체**

```typescript
/**
 * 게임 화면 - 컴포넌트 조합
 * Board, BlockPiece, ScoreDisplay를 조합하고 게임오버 UI를 렌더링한다.
 */

import { View, Text, Pressable, StyleSheet, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useCallback, useEffect } from 'react';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { useGameStore } from '../stores/gameStore';
import {
  DARK_THEME,
  LIGHT_THEME,
  BOARD_SIZE,
  BLOCK_COLORS,
  BOARD_MARGIN_H,
  CELL_GAP,
} from '../constants/theme';
import Board from '../components/game/Board';
import BlockPiece from '../components/game/BlockPiece';
import ScoreDisplay from '../components/game/ScoreDisplay';
import { useGameDrag } from '../hooks/useGameDrag';

// --- 레이아웃 계산 ---
const { width: SCREEN_W } = Dimensions.get('window');
const BOARD_INNER_W = SCREEN_W - BOARD_MARGIN_H * 2;
const CELL_SPAN = Math.floor(BOARD_INNER_W / BOARD_SIZE);
const CELL_SIZE = CELL_SPAN - CELL_GAP * 2;

export default function GameScreen() {
  const router = useRouter();
  const {
    board,
    currentPieces,
    score,
    highScore,
    combo,
    phase,
    startGame,
    settings,
    clearingState,
    finishClearing,
  } = useGameStore();
  const colors = settings.theme === 'dark' ? DARK_THEME : LIGHT_THEME;
  const blockColors = settings.theme === 'dark' ? BLOCK_COLORS.dark : BLOCK_COLORS.light;

  const {
    dragIdx,
    ghostPos,
    ghostValid,
    floatX,
    floatY,
    floatOpacity,
    boardViewRef,
    measure,
    onDragStart,
    onDragMove,
    onDragEnd,
    onDragCancel,
  } = useGameDrag(CELL_SPAN);

  // 고스트 프리뷰 판별
  const isGhost = useCallback(
    (r: number, c: number): boolean => {
      if (!ghostPos || dragIdx === null) return false;
      const p = currentPieces[dragIdx];
      if (!p) return false;
      const pr = r - ghostPos.row;
      const pc = c - ghostPos.col;
      return pr >= 0 && pr < p.height && pc >= 0 && pc < p.width && p.shape[pr][pc];
    },
    [ghostPos, dragIdx, currentPieces],
  );

  // 보드 좌표 측정 (게임 시작 시)
  useEffect(() => {
    if (phase === 'playing') {
      const t = setTimeout(measure, 100);
      return () => clearTimeout(t);
    }
  }, [phase, measure]);

  // 다시 하기
  const handleRestart = useCallback(() => {
    startGame();
  }, [startGame]);

  // 드래그 중인 블록
  const dp = dragIdx !== null ? currentPieces[dragIdx] : null;
  const fw = (dp?.width ?? 1) * CELL_SPAN;
  const fh = (dp?.height ?? 1) * CELL_SPAN;

  const floatStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: floatX.value - fw / 2 },
      { translateY: floatY.value - fh / 2 },
    ],
    opacity: floatOpacity.value,
  }));

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* 상단: 뒤로가기 + 점수 */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Text style={[styles.backTxt, { color: colors.textSecondary }]}>{'<'}</Text>
        </Pressable>
        <ScoreDisplay
          score={score}
          highScore={highScore}
          combo={combo}
          colors={colors}
        />
      </View>

      {/* 8x8 보드 */}
      <Board
        board={board}
        blockColors={blockColors}
        colors={colors}
        cellSize={CELL_SIZE}
        cellSpan={CELL_SPAN}
        isGhost={isGhost}
        ghostValid={ghostValid}
        ghostColorId={dragIdx !== null ? currentPieces[dragIdx]?.colorId ?? null : null}
        clearingCells={clearingState?.cells ?? []}
        onClearAnimationDone={finishClearing}
        boardViewRef={boardViewRef}
        onLayout={measure}
      />

      {/* 블록 트레이 */}
      <View style={styles.tray}>
        {currentPieces.map((piece, i) => {
          if (!piece) return <View key={i} style={styles.emptySlot} />;
          return (
            <BlockPiece
              key={piece.id}
              piece={piece}
              index={i}
              isDragging={dragIdx === i}
              blockColors={blockColors}
              cellSize={CELL_SIZE}
              cellSpan={CELL_SPAN}
              onMeasure={measure}
              onDragStart={onDragStart}
              onDragMove={onDragMove}
              onDragEnd={onDragEnd}
              onDragCancel={onDragCancel}
              floatX={floatX}
              floatY={floatY}
              floatOpacity={floatOpacity}
            />
          );
        })}
      </View>

      {/* 안내 */}
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        블록을 드래그하여 보드에 배치하세요
      </Text>

      {/* 플로팅 블록 (드래그 중) */}
      {dp && (
        <Animated.View style={[styles.float, floatStyle]} pointerEvents="none">
          {dp.shape.map((row, r) => (
            <View key={r} style={styles.fRow}>
              {row.map((cell, c) => (
                <View
                  key={c}
                  style={{
                    width: CELL_SIZE,
                    height: CELL_SIZE,
                    margin: CELL_GAP,
                    borderRadius: 4,
                    backgroundColor: cell
                      ? `${blockColors[dp.colorId]}CC`
                      : 'transparent',
                    ...(cell && {
                      shadowColor: blockColors[dp.colorId] as string,
                      shadowOpacity: 0.8,
                      shadowRadius: 6,
                      shadowOffset: { width: 0, height: 0 },
                      elevation: 4,
                    }),
                  }}
                />
              ))}
            </View>
          ))}
        </Animated.View>
      )}

      {/* 게임 오버 */}
      {phase === 'gameover' && (
        <View style={styles.overlay}>
          <View style={[styles.goCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.goTitle, { color: colors.gameOver }]}>GAME OVER</Text>
            <Text style={[styles.goScore, { color: colors.text }]}>
              {score.toLocaleString()}
            </Text>
            <Text style={[styles.goLabel, { color: colors.textSecondary }]}>
              최고 기록: {highScore.toLocaleString()}
            </Text>
            <Pressable
              style={[styles.goBtn, { backgroundColor: colors.accent }]}
              onPress={handleRestart}
            >
              <Text style={styles.goBtnTxt}>다시 하기</Text>
            </Pressable>
            <Pressable style={styles.goHome} onPress={() => router.replace('/')}>
              <Text style={[styles.goHomeTxt, { color: colors.textSecondary }]}>홈으로</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingTop: 60, paddingHorizontal: BOARD_MARGIN_H },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  back: { padding: 8 },
  backTxt: { fontSize: 24, fontWeight: '600' },
  tray: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: 24,
    paddingHorizontal: 8,
  },
  emptySlot: { minWidth: 80, minHeight: 80 },
  hint: { textAlign: 'center', marginTop: 16, fontSize: 14 },
  fRow: { flexDirection: 'row' },
  float: { position: 'absolute', left: 0, top: 0 },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  goCard: { borderRadius: 24, padding: 40, alignItems: 'center', width: '80%' },
  goTitle: { fontSize: 32, fontWeight: '900', letterSpacing: 4, marginBottom: 16 },
  goScore: { fontSize: 48, fontWeight: '800', marginBottom: 8 },
  goLabel: { fontSize: 14, marginBottom: 32 },
  goBtn: { paddingHorizontal: 48, paddingVertical: 14, borderRadius: 12, marginBottom: 16 },
  goBtnTxt: { color: '#FFF', fontSize: 18, fontWeight: '700' },
  goHome: { padding: 12 },
  goHomeTxt: { fontSize: 16 },
});
```

- [ ] **Step 2: 앱 실행 및 전체 플로우 확인**

```bash
cd /Users/leokim/workspace/block_pop && npm start
```

확인 항목:
- 홈 → 게임 진입 정상
- 블록 드래그&드롭 정상
- 고스트 프리뷰 표시 정상
- 줄 클리어 시 flash+shrink 애니메이션 재생
- 효과음 + 햅틱 정상
- 콤보 표시 정상
- 게임 오버 오버레이 정상
- 다시 하기, 홈으로 정상

- [ ] **Step 3: 커밋**

```bash
git add app/game.tsx
git commit -m "리팩토링: game.tsx를 Board/BlockPiece/ScoreDisplay/useGameDrag로 분리"
```

---

## Task 10: 최종 검증

**Files:** 모든 파일

- [ ] **Step 1: 테스트 실행**

```bash
cd /Users/leokim/workspace/block_pop && npm test
```

Expected: 13개 전체 PASS

- [ ] **Step 2: TypeScript 타입 체크**

```bash
npx tsc --noEmit
```

Expected: 에러 없음

- [ ] **Step 3: 앱 실행 통합 테스트**

```bash
npm start
```

스펙의 완료 기준 체크리스트:
- [ ] game.tsx가 ~160줄 이하
- [ ] Board, BlockPiece, ScoreDisplay, useGameDrag 각각 독립 동작
- [ ] 줄 클리어 시 flash+shrink 애니메이션 재생 (0.35s)
- [ ] 블록 배치 시 효과음 + 햅틱
- [ ] 4종 효과음 재생 (soundEnabled 연동)
- [ ] engine.ts 13개 테스트 전체 통과
- [ ] CELL_GAP 등 상수 통일, 하드코딩 제거
- [ ] App.tsx 레거시 삭제

- [ ] **Step 4: 최종 커밋**

```bash
git add -A
git commit -m "BlockPop MVP 폴리싱 완료: 컴포넌트 분리, 애니메이션, 효과음, 테스트"
```
