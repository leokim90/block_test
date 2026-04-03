/**
 * BlockPop 게임 타입 정의
 * 모든 게임 관련 타입을 여기서 중앙 관리한다.
 */

// --- 보드 관련 ---

/** 보드 셀 값: 0 = 빈칸, 1~7 = 색상 ID */
export type CellValue = number;

/** 8x8 게임 보드 */
export type Board = CellValue[][];

/** 보드 위 좌표 */
export interface Position {
  row: number;
  col: number;
}

// --- 블록 조각 관련 ---

/** 블록 조각 하나의 정의 */
export interface BlockPiece {
  id: string;
  /** 2D boolean 배열로 모양 표현 (true = 블록 있음) */
  shape: boolean[][];
  /** 색상 ID (1~7) */
  colorId: number;
  /** 가로 크기 */
  width: number;
  /** 세로 크기 */
  height: number;
}

/** 블록 모양 템플릿 (colorId 제외) */
export interface BlockTemplate {
  name: string;
  shape: boolean[][];
}

// --- 게임 상태 ---

export type GamePhase = 'idle' | 'playing' | 'gameover';

export interface GameState {
  board: Board;
  /** 현재 배치 가능한 블록 3개 */
  currentPieces: (BlockPiece | null)[];
  score: number;
  highScore: number;
  /** 연속 클리어 콤보 카운트 */
  combo: number;
  phase: GamePhase;
}

// --- 설정 ---

export type ThemeMode = 'dark' | 'light';

export interface Settings {
  soundEnabled: boolean;
  hapticEnabled: boolean;
  theme: ThemeMode;
}

// --- 점수 이벤트 ---

export interface ScoreEvent {
  /** 배치로 얻은 기본 점수 */
  placementScore: number;
  /** 줄 클리어로 얻은 점수 */
  clearScore: number;
  /** 콤보 배율 */
  comboMultiplier: number;
  /** 클리어된 줄 수 */
  linesCleared: number;
  /** 총 점수 */
  total: number;
}

// --- 클리어 애니메이션 ---

/** 클리어 애니메이션 진행 중인 셀들 */
export interface ClearingState {
  /** 클리어 중인 셀 좌표 목록 */
  cells: Position[];
  /** 클리어 이후 적용할 보드 */
  boardAfterClear: Board;
}
