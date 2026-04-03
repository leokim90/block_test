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
    expect(canPlace(board, piece, { row: 7, col: 7 })).toBe(false);
  });

  test('기존 블록과 겹침 → false', () => {
    let board = createEmptyBoard();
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

    expect(newBoard[0].every((c) => c === 0)).toBe(true);
  });
});

// --- calculateScore ---

describe('calculateScore', () => {
  test('기본 점수 (배치만, 클리어 없음)', () => {
    const piece = makeSquarePiece();
    const event = calculateScore(piece, 0, 0);

    expect(event.placementScore).toBe(40);
    expect(event.clearScore).toBe(0);
    expect(event.total).toBe(40);
  });

  test('콤보 배율 적용 확인', () => {
    const piece = makeH3Piece();
    const event = calculateScore(piece, 2, 2);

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
    const board = createEmptyBoard();
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        board[r][c] = 1;
      }
    }
    const pieces = [makeSquarePiece(), null, null];
    expect(isGameOver(board, pieces)).toBe(true);
  });
});
