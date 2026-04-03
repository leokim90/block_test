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
import { BOARD_SIZE } from '../constants/theme';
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
        for (let c = 0; c < BOARD_SIZE; c++) {
          clearCells.push({ row: r, col: c });
        }
      }
      for (const c of cols) {
        for (let r = 0; r < BOARD_SIZE; r++) {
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
