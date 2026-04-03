/**
 * 테마 상수 정의
 * 네온 글로우 스타일의 다크 테마를 기본으로 한다.
 */

export const BOARD_SIZE = 8;
export const CELL_GAP = 2;

/** 블록 색상 팔레트 (인덱스 = colorId, 0은 빈칸) */
export const BLOCK_COLORS = {
  dark: [
    'transparent',   // 0: 빈칸
    '#FF6B6B',       // 1: 빨강 (네온)
    '#4ECDC4',       // 2: 민트
    '#45B7D1',       // 3: 스카이블루
    '#96CEB4',       // 4: 세이지
    '#FFEAA7',       // 5: 레몬
    '#DDA0DD',       // 6: 플럼
    '#FF8A5C',       // 7: 오렌지
  ],
  light: [
    'transparent',
    '#E74C3C',
    '#1ABC9C',
    '#3498DB',
    '#27AE60',
    '#F1C40F',
    '#9B59B6',
    '#E67E22',
  ],
} as const;

/** 다크 테마 색상 */
export const DARK_THEME = {
  background: '#0a0a1a',
  surface: '#141428',
  boardBg: '#1a1a2e',
  cellEmpty: '#252540',
  cellBorder: '#2a2a4a',
  text: '#FFFFFF',
  textSecondary: '#8888AA',
  accent: '#4ECDC4',
  comboGlow: '#FFD700',
  gameOver: '#FF6B6B',
} as const;

/** 라이트 테마 색상 */
export const LIGHT_THEME = {
  background: '#F5F5F5',
  surface: '#FFFFFF',
  boardBg: '#E8E8E8',
  cellEmpty: '#D0D0D0',
  cellBorder: '#C0C0C0',
  text: '#1A1A2E',
  textSecondary: '#666666',
  accent: '#1ABC9C',
  comboGlow: '#F39C12',
  gameOver: '#E74C3C',
} as const;

export type ThemeColors = { [K in keyof typeof DARK_THEME]: string };

// --- 레이아웃 상수 ---

/** 보드 좌우 여백 */
export const BOARD_MARGIN_H = 16;
/** 보드 내부 패딩 */
export const BOARD_PAD = 4;
/** 드래그 시 손가락 위 오프셋 */
export const FLOAT_OFFSET_Y = -80;
/** 트레이 블록 셀 크기 */
export const PIECE_CELL = 16;
