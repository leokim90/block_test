/**
 * 8x8 게임 보드 렌더링 컴포넌트
 * 셀 색상, 고스트 프리뷰, 줄 클리어 애니메이션을 처리한다.
 */

import { View, StyleSheet } from 'react-native';
import { useEffect, useMemo } from 'react';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import type { Board as BoardType, Position } from '../../types/game';
import type { ThemeColors } from '../../constants/theme';
import { CELL_GAP, BOARD_PAD } from '../../constants/theme';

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
  boardViewRef: React.RefObject<View | null>;
  /** 레이아웃 변경 시 좌표 재측정 */
  onLayout: () => void;
}

/** 클리어 애니메이션 시간 (ms) */
const CLEAR_FLASH_MS = 150;
const CLEAR_SHRINK_MS = 200;
const CLEAR_TOTAL_MS = CLEAR_FLASH_MS + CLEAR_SHRINK_MS;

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

  // 클리어 애니메이션: flash(유지) → shrink(축소+페이드)
  useEffect(() => {
    if (!isClearing) return;

    // flash 구간 후 축소 시작
    scale.value = withDelay(
      CLEAR_FLASH_MS,
      withTiming(0, { duration: CLEAR_SHRINK_MS, easing: Easing.in(Easing.ease) }),
    );
    opacity.value = withDelay(
      CLEAR_FLASH_MS,
      withTiming(0, { duration: CLEAR_SHRINK_MS }),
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
  // 클리어 셀 빠른 조회용 Set — clearingCells 변경 시에만 재생성
  const clearingSet = useMemo(
    () => new Set(clearingCells.map((p) => `${p.row},${p.col}`)),
    [clearingCells],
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

            // --- 셀 배경색 결정 ---
            // 채워진 셀 > 고스트 프리뷰 > 빈 셀 순서로 우선순위 적용
            let bg: string = colors.cellEmpty;
            if (filled) {
              bg = blockColors[cell] as string;
            } else if (ghost) {
              bg = ghostValid
                ? `${blockColors[ghostColorId ?? 1]}50`
                : 'rgba(255,80,80,0.3)';
            }

            // 첫 번째 클리어 셀 플래그 (콜백 중복 방지용)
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
