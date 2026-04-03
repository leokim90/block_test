# BlockPop

8x8 그리드 블록 퍼즐 캐주얼 게임. Block Blast 스타일 + 네온 비주얼 차별화.
React Native (Expo SDK 55+) + TypeScript + Zustand.

## 빌드 & 실행

```bash
npm install           # 의존성 설치
npm start             # Expo 개발 서버
npm run android       # 안드로이드 실행
npm run build:android # EAS 안드로이드 빌드
npm run submit:android # Google Play 제출
```

## 프로젝트 구조

```
app/              # expo-router 페이지 (홈, 게임, 설정)
components/
  game/           # 게임 전용 컴포넌트 (Board, Cell, BlockPiece 등)
  ui/             # 범용 UI 컴포넌트 (Button, IconButton 등)
stores/
  gameStore.ts    # Zustand 중앙 상태 (보드, 점수, 설정, 모든 게임 액션)
lib/
  engine.ts       # 게임 엔진 (배치 검증, 줄 클리어, 점수 계산, 게임오버 판정)
  blocks.ts       # 블록 조각 생성 유틸
  scoring.ts      # AsyncStorage 최고 점수 영속화
  sounds.ts       # expo-haptics 피드백 (사운드는 expo-av 예정)
constants/
  theme.ts        # 다크/라이트 테마 색상, 보드 크기(8), 블록 컬러 팔레트(7색)
  blocks.ts       # 블록 모양 템플릿 23종 (회전 없음)
types/
  game.ts         # Board, BlockPiece, GameState, Settings 등 전체 타입
assets/           # 아이콘, 스플래시, 사운드 파일
```

## 핵심 아키텍처

- **게임 엔진 (lib/engine.ts)**: 순수 함수로 구성. 보드 불변성 유지. 배치→줄 클리어→점수→게임오버 순서로 처리
- **상태 관리 (stores/gameStore.ts)**: Zustand 단일 스토어. `place()` 액션 하나에 배치~게임오버 전체 플로우 포함
- **라우팅**: expo-router 파일 기반. `app/index.tsx`(홈) → `app/game.tsx`(게임) → `app/settings.tsx`(설정)
- **테마**: DARK_THEME/LIGHT_THEME 객체로 런타임 전환. `settings.theme`으로 제어

## 코드 컨벤션

- TypeScript strict 모드
- 컴포넌트: PascalCase (Board.tsx, Cell.tsx)
- 유틸 함수: camelCase (canPlace, createPieceSet)
- 상수: UPPER_SNAKE_CASE (BOARD_SIZE, DARK_THEME)
- 스타일: StyleSheet.create + 인라인 동적 스타일 조합
- 주석: 한글, 모든 함수 위 JSDoc 형태 1줄 설명 + 블록 단위 흐름 설명
- 커밋: 한국어

## 게임 로직 핵심

- 보드: `number[][]` (0=빈칸, 1~7=색상ID)
- 블록 조각: `boolean[][]`로 모양 표현, 매 턴 3개 지급, 3개 소진 시 새 세트
- 줄 클리어: 가로/세로 8칸 완성 시 제거. 동시 다중 클리어 가능
- 콤보: 연속 클리어 시 배율 증가 (1→1.5→2→3x)
- 게임 오버: 남은 블록 중 어느 것도 배치 불가 시

## 배포

- 빌드: EAS Build (`eas build --platform android`)
- 제출: EAS Submit (`eas submit --platform android`)
- 패키지명: `com.leo.blockpop`
- 스토어: Google Play Console → 내부 테스트 → 프로덕션 승격

## 주의사항 (하면 안 되는 것)

- `engine.ts`의 순수 함수에 사이드이펙트(haptic, storage) 넣지 말 것 → 사이드이펙트는 `gameStore.ts`에서 처리
- 블록 회전 기능 추가 금지 (Block Blast 스타일 핵심: 회전 없음이 전략성)
- `board` 직접 변이(mutate) 금지 → 항상 새 배열 반환 (불변성)
- `Dimensions.get('window')`를 컴포넌트 내부에서 호출 금지 → 파일 최상단 또는 hook에서 한 번만
- `console.log` 프로덕션 코드에 남기기 금지
- `.env` 커밋 금지

## 현재 상태 & 남은 작업

**완료**: 프로젝트 구조, 게임 엔진, 상태 관리, 화면 3종 (홈/게임/설정), 타입 정의

**MVP 잔여 (Day 1~2)**:
- 드래그&드롭 배치 (현재 탭 방식 → Gesture Handler 드래그로 전환)
- 줄 클리어 애니메이션 (Reanimated)
- 네온 글로우 이펙트
- 효과음 (expo-av)
- EAS Build 설정 (eas.json)

**v1.1 예정**:
- 일일 챌린지 모드
- 광고 (AdMob)
- 점수 공유 기능
