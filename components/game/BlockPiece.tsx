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
