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
