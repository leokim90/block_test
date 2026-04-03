# BlockPop 기술 스펙

## 아키텍처 개요

```
┌─────────────────────────────────────────────┐
│                  UI Layer                    │
│  app/index.tsx  app/game.tsx  app/settings   │
│       │              │             │         │
│       └──────┬───────┘             │         │
│              ▼                     │         │
│     components/game/               │         │
│  Board  Cell  BlockPiece  Score    │         │
└──────────────┬─────────────────────┘         │
               │ useGameStore()                │
               ▼                               │
┌─────────────────────────────────────────────┐
│              State Layer                     │
│         stores/gameStore.ts                  │
│  board | pieces | score | combo | settings   │
│                    │                         │
│     Actions: startGame() | place()           │
└──────────────┬───────────────────────────────┘
               │ 호출
               ▼
┌─────────────────────────────────────────────┐
│              Logic Layer (순수 함수)          │
│  lib/engine.ts    lib/blocks.ts              │
│  canPlace()       createPieceSet()           │
│  placePiece()     createRandomPiece()        │
│  findCompletedLines()                        │
│  clearLines()                                │
│  calculateScore()                            │
│  isGameOver()                                │
└──────────────────────────────────────────────┘
               │ 사이드이펙트
               ▼
┌─────────────────────────────────────────────┐
│              Side Effect Layer               │
│  lib/scoring.ts   → AsyncStorage (최고점수)  │
│  lib/sounds.ts    → expo-haptics (진동)      │
│                   → expo-av (효과음, 예정)    │
└──────────────────────────────────────────────┘
```

## 데이터 플로우: 블록 배치 1회

```
사용자 탭 (블록 선택 → 보드 셀 탭)
  │
  ▼
game.tsx: handleCellPress(row, col)
  │ 중앙 기준 오프셋 계산
  ▼
gameStore: place(pieceIndex, pos)
  │
  ├─ canPlace(board, piece, pos)  → false면 리턴
  │
  ├─ placePiece(board, piece, pos)  → 새 보드 반환
  │   └─ hapticPlace() (설정 ON일 때)
  │
  ├─ findCompletedLines(newBoard)  → { rows[], cols[] }
  │
  ├─ clearLines(newBoard, rows, cols)  (줄 있으면)
  │   └─ hapticClear() or hapticCombo()
  │
  ├─ calculateScore(piece, linesCleared, combo)  → ScoreEvent
  │
  ├─ 3개 모두 소진? → createPieceSet()
  │
  ├─ isGameOver(board, finalPieces)
  │   └─ true면 hapticGameOver()
  │
  └─ set({ board, pieces, score, highScore, combo, phase })
```

## 블록 조각 시스템

### 블록 템플릿 분류 (23종)

| 크기 | 종류 | 이름 |
|------|------|------|
| 1칸 | 1종 | dot |
| 2칸 | 2종 | h2, v2 |
| 3칸 | 6종 | h3, v3, l_small, l_small_r, l_small_br, l_small_bl |
| 4칸 | 8종 | h4, v4, square, t_shape, s_shape, z_shape, l_shape, j_shape |
| 5칸 | 4종 | h5, v5, big_l, plus |
| 9칸 | 1종 | big_square |

### 색상 팔레트

| colorId | 다크 테마 | 의미 |
|---------|-----------|------|
| 0 | transparent | 빈칸 |
| 1 | #FF6B6B | 빨강 (네온) |
| 2 | #4ECDC4 | 민트 |
| 3 | #45B7D1 | 스카이블루 |
| 4 | #96CEB4 | 세이지 |
| 5 | #FFEAA7 | 레몬 |
| 6 | #DDA0DD | 플럼 |
| 7 | #FF8A5C | 오렌지 |

## 점수 시스템 상세

```
기본 점수 = 블록 칸 수 × 10
줄 클리어 = 클리어 줄 수 × 100
콤보 배율:
  - 연속 0~1회: 1.0x
  - 연속 2회: 1.5x
  - 연속 3회: 2.0x
  - 연속 4회+: 3.0x

총점 = floor((기본 점수 + 줄 클리어) × 콤보 배율)

예시: 4칸 블록 배치 + 2줄 동시 클리어 + 콤보 2회째
  = floor((40 + 200) × 1.5) = 360점
```

## EAS Build 설정

### eas.json (생성 필요)

```json
{
  "cli": {
    "version": ">= 12.0.0"
  },
  "build": {
    "preview": {
      "android": {
        "buildType": "apk"
      }
    },
    "production": {
      "android": {
        "buildType": "app-bundle"
      }
    }
  },
  "submit": {
    "production": {
      "android": {
        "serviceAccountKeyPath": "./google-play-key.json",
        "track": "internal"
      }
    }
  }
}
```

## 화면별 컴포넌트 의존성

### 홈 (app/index.tsx)
- useGameStore: highScore, startGame, settings
- 라우팅: /game, /settings

### 게임 (app/game.tsx)
- useGameStore: board, currentPieces, score, highScore, combo, phase, place, startGame, settings
- lib/engine: canPlace (미리보기 검증용)
- 로컬 state: selectedPieceIndex

### 설정 (app/settings.tsx)
- useGameStore: settings, toggleSound, toggleHaptic, toggleTheme

## 성능 고려사항

- **보드 렌더링**: 8x8 = 64셀. Pressable 64개 렌더. 문제 없는 수준이지만, 줄 클리어 애니메이션 추가 시 `React.memo`로 Cell 컴포넌트 최적화 필요
- **게임 오버 판정**: `canPlaceAnywhere`가 모든 가능 위치를 순회. 최악의 경우 블록 3개 × (8×8) = 192회 canPlace 호출. 각 canPlace는 최대 5×5=25 체크. 총 ~4,800 연산. 충분히 빠름
- **AsyncStorage**: 최고 점수 저장만 사용. 빈도 낮아 병목 아님

## 테스트 전략

### 우선순위 1: 게임 엔진 (lib/engine.ts)
- canPlace: 경계값, 겹침, 빈 보드
- placePiece: 불변성 검증
- findCompletedLines: 가로/세로/동시
- clearLines: 교차점 처리 (가로+세로 겹치는 셀)
- calculateScore: 콤보 배율 정확성
- isGameOver: 놓을 곳 없음/있음 경계

### 우선순위 2: 블록 생성 (lib/blocks.ts)
- createPieceSet: 3개 생성, 고유 ID

### 우선순위 3: 스토어 액션
- place → 상태 전이 검증
- startGame → 초기화 검증

## 배포 파이프라인

```
로컬 개발 (expo start)
  ↓
EAS Build (preview profile → APK)
  ↓ 테스트 설치
EAS Build (production profile → AAB)
  ↓
EAS Submit (internal track)
  ↓ Google Play Console 검토
프로덕션 트랙 승격
```
