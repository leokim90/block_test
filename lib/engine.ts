/**
 * 게임 엔진 - 블록 배치, 줄 클리어, 게임 오버 판정의 핵심 로직
 * 순수 함수로 구성하여 테스트 용이성 확보
 */

import { Board, BlockPiece, Position, ScoreEvent } from '../types/game';
import { BOARD_SIZE } from '../constants/theme';
import { getBlockCellCount } from '../constants/blocks';

// --- 보드 생성 ---

/** 빈 8x8 보드 생성 */
export function createEmptyBoard(): Board {
  return Array.from({ length: BOARD_SIZE }, () =>
    Array(BOARD_SIZE).fill(0)
  );
}

// --- 배치 검증 ---

/** 해당 위치에 블록을 놓을 수 있는지 확인 */
export function canPlace(
  board: Board,
  piece: BlockPiece,
  pos: Position
): boolean {
  for (let r = 0; r < piece.height; r++) {
    for (let c = 0; c < piece.width; c++) {
      if (!piece.shape[r][c]) continue;

      const boardRow = pos.row + r;
      const boardCol = pos.col + c;

      // 보드 범위 초과 체크
      if (
        boardRow < 0 ||
        boardRow >= BOARD_SIZE ||
        boardCol < 0 ||
        boardCol >= BOARD_SIZE
      ) {
        return false;
      }

      // 이미 블록이 있는 칸인지 체크
      if (board[boardRow][boardCol] !== 0) {
        return false;
      }
    }
  }
  return true;
}

/** 블록을 보드의 어딘가에라도 놓을 수 있는지 확인 */
export function canPlaceAnywhere(
  board: Board,
  piece: BlockPiece
): boolean {
  for (let r = 0; r <= BOARD_SIZE - piece.height; r++) {
    for (let c = 0; c <= BOARD_SIZE - piece.width; c++) {
      if (canPlace(board, piece, { row: r, col: c })) {
        return true;
      }
    }
  }
  return false;
}

// --- 블록 배치 ---

/** 보드에 블록을 배치하고 새 보드를 반환 (불변성 유지) */
export function placePiece(
  board: Board,
  piece: BlockPiece,
  pos: Position
): Board {
  // 보드 깊은 복사
  const newBoard = board.map((row) => [...row]);

  for (let r = 0; r < piece.height; r++) {
    for (let c = 0; c < piece.width; c++) {
      if (piece.shape[r][c]) {
        newBoard[pos.row + r][pos.col + c] = piece.colorId;
      }
    }
  }

  return newBoard;
}

// --- 줄 클리어 ---

/** 완성된 줄(가로/세로)을 찾아 인덱스 반환 */
export function findCompletedLines(board: Board): {
  rows: number[];
  cols: number[];
} {
  const rows: number[] = [];
  const cols: number[] = [];

  // 가로 줄 체크
  for (let r = 0; r < BOARD_SIZE; r++) {
    if (board[r].every((cell) => cell !== 0)) {
      rows.push(r);
    }
  }

  // 세로 줄 체크
  for (let c = 0; c < BOARD_SIZE; c++) {
    let complete = true;
    for (let r = 0; r < BOARD_SIZE; r++) {
      if (board[r][c] === 0) {
        complete = false;
        break;
      }
    }
    if (complete) cols.push(c);
  }

  return { rows, cols };
}

/** 완성된 줄을 제거하고 새 보드를 반환 */
export function clearLines(
  board: Board,
  rows: number[],
  cols: number[]
): Board {
  const newBoard = board.map((row) => [...row]);

  // 가로 줄 클리어
  for (const r of rows) {
    for (let c = 0; c < BOARD_SIZE; c++) {
      newBoard[r][c] = 0;
    }
  }

  // 세로 줄 클리어
  for (const c of cols) {
    for (let r = 0; r < BOARD_SIZE; r++) {
      newBoard[r][c] = 0;
    }
  }

  return newBoard;
}

// --- 점수 계산 ---

/** 콤보 배율 계산: 1→1.0, 2→1.5, 3→2.0, 4+→3.0 */
function getComboMultiplier(combo: number): number {
  if (combo <= 1) return 1.0;
  if (combo === 2) return 1.5;
  if (combo === 3) return 2.0;
  return 3.0;
}

/** 블록 배치 + 줄 클리어에 따른 점수 이벤트 생성 */
export function calculateScore(
  piece: BlockPiece,
  linesCleared: number,
  combo: number
): ScoreEvent {
  const placementScore = getBlockCellCount(piece.shape) * 10;
  const clearScore = linesCleared * 100;
  const comboMultiplier = linesCleared > 0 ? getComboMultiplier(combo) : 1;
  const total = Math.floor(
    (placementScore + clearScore) * comboMultiplier
  );

  return {
    placementScore,
    clearScore,
    linesCleared,
    comboMultiplier,
    total,
  };
}

// --- 게임 오버 판정 ---

/** 남은 블록 조각 중 하나라도 놓을 수 있는지 확인 */
export function isGameOver(
  board: Board,
  pieces: (BlockPiece | null)[]
): boolean {
  // 아직 배치 안 한 블록이 있으면서 모두 놓을 수 없으면 게임 오버
  const remainingPieces = pieces.filter(
    (p): p is BlockPiece => p !== null
  );

  if (remainingPieces.length === 0) return false;

  return remainingPieces.every(
    (piece) => !canPlaceAnywhere(board, piece)
  );
}
