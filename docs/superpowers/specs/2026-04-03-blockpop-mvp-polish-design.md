# BlockPop MVP 폴리싱 설계서

> 목표: 최소 리팩토링 + 폴리싱 후 Google Play 출시

## 1. 리팩토링: game.tsx 컴포넌트 분리

### 현황
- `app/game.tsx` 409줄 모놀리식 — 드래그 로직, 보드 렌더링, 점수 표시, 게임오버 UI 혼재
- `components/game/`, `components/ui/` 폴더 존재하나 파일 없음

### 분리 구조

```
app/game.tsx (~150줄)
  ├─ 화면 레이아웃 조합
  ├─ 게임오버 오버레이 렌더링
  └─ Board, BlockPiece, ScoreDisplay 임포트

components/game/Board.tsx (~100줄)
  ├─ 8x8 그리드 렌더링
  ├─ 각 셀 색상 + 네온 글로우
  ├─ ghostCells 반투명 프리뷰 표시
  └─ Props: board, ghostCells, colors, cellSize, cellGap

components/game/BlockPiece.tsx (~80줄)
  ├─ 트레이 블록 1개 렌더링
  ├─ Pan 제스처 소유 (react-native-gesture-handler)
  ├─ 드래그 중 플로팅 블록 표시
  └─ Props: piece, index, onDragStart, onDragMove, onDragEnd

components/game/ScoreDisplay.tsx (~40줄)
  ├─ SCORE + BEST 점수 표시
  ├─ 콤보 배지 (combo >= 2일 때)
  └─ Props: score, highScore, combo, colors

hooks/useGameDrag.ts (~100줄)
  ├─ 드래그 좌표 → 보드 좌표 변환
  ├─ canPlace 검증 → ghostCells 계산
  ├─ 드래그 종료 시 place() 호출
  ├─ boardRef 측정(measureInWindow) 관리
  └─ 반환: ghostCells, handleDragStart, handleDragMove, handleDragEnd
```

### 원칙
- Board는 순수 렌더링 컴포넌트 (상태 없음, props만)
- BlockPiece는 개별 드래그 제스처 소유
- useGameDrag가 드래그→배치 로직 전담
- game.tsx는 조합 + 게임오버 UI만

## 2. 애니메이션: 줄 클리어 + 배치 피드백

### 줄 클리어 애니메이션 (Reanimated)

```
줄 완성 감지
  → 해당 셀 flash (배경 → 흰색, 0.15s)
  → shrink (scale 1→0, opacity 1→0, 0.2s)
  → 보드에서 실제 제거
  → 총 0.35s
```

**구현 방식:**
- Board의 각 셀을 `Animated.View`로 래핑
- `gameStore`에 `clearingCells: Position[]` 상태 추가
- place() 액션에서 줄 클리어 감지 시 `clearingCells` 설정
- Board에서 clearingCells에 해당하는 셀에 애니메이션 적용
- 애니메이션 완료 콜백으로 `clearingCells` 초기화 + 실제 보드 갱신

**place() 액션 수정:**
```
기존: 줄 감지 → 즉시 clearLines → 상태 업데이트
변경: 줄 감지 → clearingCells 설정 → (애니메이션 0.35s) → clearLines → 상태 업데이트
```

### 블록 배치 바운스
- 배치된 셀들 scale 0.8 → 1.0 (0.15s, easing: bounce)
- 기존 haptic과 동시 발생

### 범위 외 (v1.1)
- 파티클 이펙트
- 점수 플로팅 텍스트 (+100 등)

## 3. 효과음: expo-av 4종

### 사운드 에셋

| 이벤트 | 파일 | 타입 | 길이 | 소스 |
|--------|------|------|------|------|
| 블록 배치 | `assets/sounds/place.mp3` | 팝/클릭 | ~0.1s | freesound.org (CC0) |
| 줄 클리어 | `assets/sounds/clear.mp3` | 스위프 | ~0.3s | freesound.org (CC0) |
| 콤보 | `assets/sounds/combo.mp3` | 상승 차임 | ~0.4s | freesound.org (CC0) |
| 게임 오버 | `assets/sounds/gameover.mp3` | 낮은 종료음 | ~0.5s | freesound.org (CC0) |

### 구현

```typescript
// lib/sounds.ts 확장

// 앱 시작 시 프리로드
export async function preloadSounds(): Promise<void>
// Audio.Sound.createAsync()로 4개 사운드 로드
// 모듈 스코프에 캐시

// 재생 함수 (기존 haptic 함수와 병렬 호출)
export async function playPlace(): Promise<void>
export async function playClear(): Promise<void>
export async function playCombo(): Promise<void>
export async function playGameOver(): Promise<void>
// 각각 settings.soundEnabled 체크 후 재생
```

**호출 위치:** `gameStore.ts`의 `place()` 액션에서 haptic 호출 직후

**라이선스:** CC0만 사용. CC-BY 사용 시 설정 화면 하단에 크레딧 표기.

## 4. 테스트: engine.ts 핵심 13케이스

### 도구
- Jest + ts-jest (devDependency 추가)
- `jest.config.js` 생성 (ts-jest preset)

### 테스트 파일

```
__tests__/engine.test.ts (13개 케이스)

describe('canPlace')
  ├─ 빈 보드에 정상 배치 → true
  ├─ 보드 범위 초과 → false
  └─ 기존 블록과 겹침 → false

describe('placePiece')
  ├─ 배치 후 보드에 colorId 반영
  └─ 원본 보드 불변성 유지

describe('findCompletedLines')
  ├─ 가로 1줄 완성 감지
  ├─ 세로 1줄 완성 감지
  └─ 가로+세로 동시 완성 감지

describe('clearLines')
  └─ 완성 줄 제거 후 해당 셀 0

describe('calculateScore')
  ├─ 기본 점수 (배치만, 클리어 없음)
  └─ 콤보 배율 적용 확인

describe('isGameOver')
  ├─ 배치 가능한 블록 있음 → false
  └─ 모든 블록 배치 불가 → true
```

## 5. 상수 정리 및 레거시 제거

### CELL_GAP 통일
- 기준값: `constants/theme.ts`의 `CELL_GAP = 2`
- `game.tsx` 로컬 `CELL_GAP = 1` 제거 → import로 교체

### 하드코딩 이관

| 상수 | 값 | 이관 위치 |
|------|-----|----------|
| FLOAT_OFFSET_Y | -80 | constants/theme.ts |
| PIECE_CELL | 16 | constants/theme.ts |
| BOARD_MARGIN_H | 16 | constants/theme.ts |

### 레거시 파일 삭제
- `App.tsx` — expo-router에서 미사용. 삭제.

## 6. 범위 외 (v1.1 이후)

다음 항목은 이번 작업에 포함하지 않는다:
- 일일 챌린지 모드
- 광고 (AdMob)
- 점수 공유 기능
- 파티클 이펙트
- 접근성 (a11y)
- blocks.ts, gameStore.ts 테스트
- Expo SDK 55 업그레이드

## 7. 완료 기준

- [ ] game.tsx가 ~150줄 이하로 분리됨
- [ ] Board, BlockPiece, ScoreDisplay, useGameDrag 각각 독립 동작
- [ ] 줄 클리어 시 flash+shrink 애니메이션 재생 (0.35s)
- [ ] 블록 배치 시 바운스 애니메이션 재생 (0.15s)
- [ ] 4종 효과음 재생 (settings.soundEnabled 연동)
- [ ] engine.ts 13개 테스트 전체 통과
- [ ] CELL_GAP 등 상수 통일, 하드코딩 제거
- [ ] App.tsx 레거시 삭제
- [ ] `expo start`로 정상 구동 확인
