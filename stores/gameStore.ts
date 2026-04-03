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
import { hapticPlace, hapticClear, hapticCombo, hapticGameOver } from '../lib/sounds';

interface GameStore {
  // 상태
  board: Board;
  currentPieces: (BlockPiece | null)[];
  score: number;
  highScore: number;
  combo: number;
  phase: GamePhase;
  settings: Settings;

  // 액션
  startGame: () => void;
  place: (pieceIndex: number, pos: Position) => void;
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

  // --- 게임 시작 ---
  startGame: () => {
    const pieces = createPieceSet();
    set({
      board: createEmptyBoard(),
      currentPieces: pieces,
      score: 0,
      combo: 0,
      phase: 'playing',
    });
  },

  // --- 블록 배치 ---
  place: (pieceIndex: number, pos: Position) => {
    const { board, currentPieces, score, highScore, combo, settings } =
      get();
    const piece = currentPieces[pieceIndex];
    if (!piece || !canPlace(board, piece, pos)) return;

    // 블록 배치
    let newBoard = placePiece(board, piece, pos);
    if (settings.hapticEnabled) hapticPlace();

    // 줄 클리어 체크
    const { rows, cols } = findCompletedLines(newBoard);
    const linesCleared = rows.length + cols.length;

    // 콤보 계산: 줄 클리어 발생 시 콤보 증가, 아니면 리셋
    const newCombo = linesCleared > 0 ? combo + 1 : 0;

    if (linesCleared > 0) {
      newBoard = clearLines(newBoard, rows, cols);
      if (settings.hapticEnabled) {
        if (newCombo >= 2) hapticCombo();
        else hapticClear();
      }
    }

    // 점수 계산
    const scoreEvent = calculateScore(piece, linesCleared, newCombo);
    const newScore = score + scoreEvent.total;
    const newHighScore = Math.max(newScore, highScore);

    // 최고 점수 갱신 시 저장
    if (newHighScore > highScore) {
      saveHighScore(newHighScore);
    }

    // 배치한 블록 제거
    const newPieces = [...currentPieces];
    newPieces[pieceIndex] = null;

    // 3개 모두 사용했으면 새 세트 생성
    const allUsed = newPieces.every((p) => p === null);
    const finalPieces = allUsed ? createPieceSet() : newPieces;

    // 게임 오버 판정
    const gameOver = isGameOver(newBoard, finalPieces);
    if (gameOver && settings.hapticEnabled) {
      hapticGameOver();
    }

    set({
      board: newBoard,
      currentPieces: finalPieces,
      score: newScore,
      highScore: newHighScore,
      combo: newCombo,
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
      settings: {
        ...state.settings,
        soundEnabled: !state.settings.soundEnabled,
      },
    })),

  toggleHaptic: () =>
    set((state) => ({
      settings: {
        ...state.settings,
        hapticEnabled: !state.settings.hapticEnabled,
      },
    })),

  toggleTheme: () =>
    set((state) => ({
      settings: {
        ...state.settings,
        theme: state.settings.theme === 'dark' ? 'light' : 'dark',
      },
    })),
}));
