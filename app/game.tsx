/**
 * 게임 화면 - 드래그&드롭 블록 배치
 * Gesture Handler + Reanimated로 블록을 보드 위에 드래그하여 배치한다.
 * 심플 UX: 드래그 → 고스트 프리뷰 → 릴리즈 배치
 */

import { View, Text, Pressable, StyleSheet, Dimensions } from 'react-native';
import { useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  runOnJS,
} from 'react-native-reanimated';
import { useGameStore } from '../stores/gameStore';
import { DARK_THEME, LIGHT_THEME, BOARD_SIZE, BLOCK_COLORS } from '../constants/theme';
import { canPlace } from '../lib/engine';
import type { Position, BlockPiece } from '../types/game';

// --- 레이아웃 상수 ---
const { width: SCREEN_W } = Dimensions.get('window');
const BOARD_MARGIN_H = 16;
const BOARD_PAD = 4;
const CELL_GAP = 1;
const BOARD_INNER_W = SCREEN_W - BOARD_MARGIN_H * 2;
const CELL_SPAN = Math.floor(BOARD_INNER_W / BOARD_SIZE);
const CELL_SIZE = CELL_SPAN - CELL_GAP * 2;
const PIECE_CELL = 16;
/** 드래그 시 손가락 위 오프셋 (블록이 손가락에 가려지지 않도록) */
const FLOAT_OFFSET_Y = -80;

export default function GameScreen() {
  const router = useRouter();
  const { board, currentPieces, score, highScore, combo, phase, place, startGame, settings } =
    useGameStore();
  const colors = settings.theme === 'dark' ? DARK_THEME : LIGHT_THEME;
  const blockColors = settings.theme === 'dark' ? BLOCK_COLORS.dark : BLOCK_COLORS.light;

  // --- Refs: gesture worklet → JS 콜백에서 최신 값 접근용 ---
  const boardRef = useRef(board);
  boardRef.current = board;
  const piecesRef = useRef(currentPieces);
  piecesRef.current = currentPieces;
  const placeRef = useRef(place);
  placeRef.current = place;

  // 보드 절대 좌표 (measureInWindow 결과)
  const boardPos = useRef({ x: 0, y: 0 });
  const boardViewRef = useRef<View>(null);

  // --- 드래그 UI 상태 ---
  const [dragIdx, setDragIdx] = useState<number | null>(null);
  const [ghostPos, setGhostPos] = useState<Position | null>(null);
  const [ghostValid, setGhostValid] = useState(false);

  // Shared values (UI thread 애니메이션용)
  const dX = useSharedValue(0);
  const dY = useSharedValue(0);
  const fOpacity = useSharedValue(0);

  // --- 보드 위치 측정 ---
  const measure = useCallback(() => {
    boardViewRef.current?.measureInWindow((x, y) => {
      boardPos.current = { x: x + BOARD_PAD, y: y + BOARD_PAD };
    });
  }, []);

  // --- 절대 좌표 → 보드 셀 좌표 변환 ---
  const toCell = useCallback((ax: number, ay: number, p: BlockPiece): Position => {
    const { x, y } = boardPos.current;
    return {
      row: Math.round((ay + FLOAT_OFFSET_Y - y) / CELL_SPAN - p.height / 2),
      col: Math.round((ax - x) / CELL_SPAN - p.width / 2),
    };
  }, []);

  // --- JS thread 드래그 콜백 ---
  const onStart = useCallback((i: number) => {
    setDragIdx(i);
    setGhostPos(null);
  }, []);

  const onMove = useCallback((ax: number, ay: number, i: number) => {
    const p = piecesRef.current[i];
    if (!p) return;
    const pos = toCell(ax, ay, p);
    setGhostPos(pos);
    setGhostValid(canPlace(boardRef.current, p, pos));
  }, [toCell]);

  const onDrop = useCallback((ax: number, ay: number, i: number) => {
    const p = piecesRef.current[i];
    if (!p) return;
    const pos = toCell(ax, ay, p);
    if (canPlace(boardRef.current, p, pos)) {
      placeRef.current(i, pos);
    }
    setDragIdx(null);
    setGhostPos(null);
  }, [toCell]);

  const onCancel = useCallback(() => {
    setDragIdx(null);
    setGhostPos(null);
  }, []);

  // --- 제스처 팩토리 ---
  const mkGesture = useCallback((i: number) =>
    Gesture.Pan()
      .onBegin((e) => {
        dX.value = e.absoluteX;
        dY.value = e.absoluteY + FLOAT_OFFSET_Y;
        fOpacity.value = withTiming(1, { duration: 80 });
        runOnJS(measure)();
        runOnJS(onStart)(i);
      })
      .onUpdate((e) => {
        dX.value = e.absoluteX;
        dY.value = e.absoluteY + FLOAT_OFFSET_Y;
        runOnJS(onMove)(e.absoluteX, e.absoluteY, i);
      })
      .onEnd((e) => {
        fOpacity.value = withTiming(0, { duration: 120 });
        runOnJS(onDrop)(e.absoluteX, e.absoluteY, i);
      })
      .onFinalize(() => {
        fOpacity.value = withTiming(0, { duration: 120 });
        runOnJS(onCancel)();
      })
      .minDistance(5),
  [measure, onStart, onMove, onDrop, onCancel]);

  // piece ID 변경 시 제스처 재생성 (새 블록 세트 지급 등)
  const g0 = useMemo(() => mkGesture(0), [mkGesture, currentPieces[0]?.id]);
  const g1 = useMemo(() => mkGesture(1), [mkGesture, currentPieces[1]?.id]);
  const g2 = useMemo(() => mkGesture(2), [mkGesture, currentPieces[2]?.id]);
  const gestures = [g0, g1, g2];

  // --- 플로팅 블록 (드래그 중 손가락 위에 표시) ---
  const dp = dragIdx !== null ? currentPieces[dragIdx] : null;
  const fw = (dp?.width ?? 1) * CELL_SPAN;
  const fh = (dp?.height ?? 1) * CELL_SPAN;

  const floatStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: dX.value - fw / 2 },
      { translateY: dY.value - fh / 2 },
    ],
    opacity: fOpacity.value,
  }));

  // --- 고스트 프리뷰: 보드 위 배치 예정 위치 표시 ---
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

  // 게임 시작 시 보드 위치 측정
  useEffect(() => {
    if (phase === 'playing') {
      const t = setTimeout(measure, 100);
      return () => clearTimeout(t);
    }
  }, [phase, measure]);

  // 다시 하기
  const handleRestart = useCallback(() => {
    startGame();
    setDragIdx(null);
    setGhostPos(null);
  }, [startGame]);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* ── 상단 점수 ── */}
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.back}>
          <Text style={[styles.backTxt, { color: colors.textSecondary }]}>{'<'}</Text>
        </Pressable>
        <View style={styles.sBox}>
          <Text style={[styles.sLbl, { color: colors.textSecondary }]}>SCORE</Text>
          <Text style={[styles.sVal, { color: colors.text }]}>{score.toLocaleString()}</Text>
        </View>
        <View style={styles.sBox}>
          <Text style={[styles.sLbl, { color: colors.textSecondary }]}>BEST</Text>
          <Text style={[styles.sVal, { color: colors.comboGlow }]}>
            {highScore.toLocaleString()}
          </Text>
        </View>
      </View>

      {/* ── 콤보 ── */}
      {combo >= 2 && (
        <Text style={[styles.combo, { color: colors.comboGlow }]}>COMBO x{combo}</Text>
      )}

      {/* ── 8x8 보드 ── */}
      <View
        ref={boardViewRef}
        onLayout={measure}
        style={[styles.board, { backgroundColor: colors.boardBg }]}
      >
        {board.map((row, r) => (
          <View key={r} style={styles.bRow}>
            {row.map((cell, c) => {
              const ghost = isGhost(r, c);
              const filled = cell !== 0;

              let bg: string = colors.cellEmpty;
              if (filled) {
                bg = blockColors[cell];
              } else if (ghost) {
                const pc = dragIdx !== null ? currentPieces[dragIdx] : null;
                bg = ghostValid
                  ? `${blockColors[pc?.colorId ?? 1]}50`
                  : 'rgba(255,80,80,0.3)';
              }

              return (
                <View
                  key={c}
                  style={[
                    styles.cell,
                    {
                      width: CELL_SIZE,
                      height: CELL_SIZE,
                      backgroundColor: bg,
                      borderColor: colors.cellBorder,
                      // 네온 글로우: 색상이 있는 셀에만
                      ...(filled && {
                        shadowColor: blockColors[cell],
                        shadowOpacity: 0.6,
                        shadowRadius: 4,
                        shadowOffset: { width: 0, height: 0 },
                        elevation: 3,
                      }),
                    },
                  ]}
                />
              );
            })}
          </View>
        ))}
      </View>

      {/* ── 블록 트레이 (하단 3개) ── */}
      <View style={styles.tray}>
        {currentPieces.map((piece, i) => {
          if (!piece) return <View key={i} style={styles.slot} />;
          return (
            <GestureDetector key={piece.id} gesture={gestures[i]}>
              <Animated.View style={[styles.slot, dragIdx === i && { opacity: 0.3 }]}>
                {piece.shape.map((row, r) => (
                  <View key={r} style={styles.pRow}>
                    {row.map((cell, c) => (
                      <View
                        key={c}
                        style={[
                          styles.pCell,
                          {
                            backgroundColor: cell
                              ? blockColors[piece.colorId]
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
        })}
      </View>

      {/* ── 안내 ── */}
      <Text style={[styles.hint, { color: colors.textSecondary }]}>
        블록을 드래그하여 보드에 배치하세요
      </Text>

      {/* ── 플로팅 블록 (드래그 중) ── */}
      {dp && (
        <Animated.View style={[styles.float, floatStyle]} pointerEvents="none">
          {dp.shape.map((row, r) => (
            <View key={r} style={styles.bRow}>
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
                      shadowColor: blockColors[dp.colorId],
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

      {/* ── 게임 오버 ── */}
      {phase === 'gameover' && (
        <View style={styles.ov}>
          <View style={[styles.goCard, { backgroundColor: colors.surface }]}>
            <Text style={[styles.goTitle, { color: colors.gameOver }]}>GAME OVER</Text>
            <Text style={[styles.goScore, { color: colors.text }]}>
              {score.toLocaleString()}
            </Text>
            <Text style={[styles.goLbl, { color: colors.textSecondary }]}>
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
  // 헤더
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  back: { padding: 8 },
  backTxt: { fontSize: 24, fontWeight: '600' },
  sBox: { alignItems: 'center' },
  sLbl: { fontSize: 12, fontWeight: '600', letterSpacing: 2 },
  sVal: { fontSize: 24, fontWeight: '800' },
  combo: {
    textAlign: 'center',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 8,
    letterSpacing: 2,
  },
  // 보드
  board: { alignSelf: 'center', borderRadius: 12, padding: BOARD_PAD },
  bRow: { flexDirection: 'row' },
  cell: { borderWidth: 0.5, borderRadius: 4, margin: CELL_GAP },
  // 트레이
  tray: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginTop: 24,
    paddingHorizontal: 8,
  },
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
  hint: { textAlign: 'center', marginTop: 16, fontSize: 14 },
  // 플로팅
  float: { position: 'absolute', left: 0, top: 0 },
  // 게임 오버
  ov: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  goCard: { borderRadius: 24, padding: 40, alignItems: 'center', width: '80%' },
  goTitle: { fontSize: 32, fontWeight: '900', letterSpacing: 4, marginBottom: 16 },
  goScore: { fontSize: 48, fontWeight: '800', marginBottom: 8 },
  goLbl: { fontSize: 14, marginBottom: 32 },
  goBtn: { paddingHorizontal: 48, paddingVertical: 14, borderRadius: 12, marginBottom: 16 },
  goBtnTxt: { color: '#FFF', fontSize: 18, fontWeight: '700' },
  goHome: { padding: 12 },
  goHomeTxt: { fontSize: 16 },
});
