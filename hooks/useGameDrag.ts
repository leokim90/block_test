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
  boardViewRef: React.RefObject<View | null>;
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
  const boardViewRef = useRef<View | null>(null);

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
