# BlockPop - 블록 퍼즐 게임 기획서

## 한 줄 요약

8x8 그리드에 블록 조각을 배치하고, 가로/세로 줄을 완성해 터뜨리는 중독성 캐주얼 퍼즐 게임.

## 왜 이 게임인가

- Block Blast가 2025~2026 2년 연속 글로벌 다운로드 1위 (366M+)
- 퍼즐 장르가 모든 국가에서 다운로드 1위 카테고리
- 핵심 로직이 단순해 주말 MVP 완성 가능
- 시간 압박 없는 전략형 → 광범위한 유저층
- 스토어 심사 리스크 최소 (폭력/도박 요소 없음)

## 차별화 앵글

Block Blast 클론이 아닌, **네온 비주얼 + 콤보 이펙트 + 일일 챌린지**로 차별화.

| 요소 | Block Blast | BlockPop (우리) |
|------|------------|-----------------|
| 비주얼 | 플랫 컬러 | 네온 글로우 + 파티클 이펙트 |
| 콤보 | 단순 점수 가산 | 연쇄 콤보 시 화면 이펙트 + 진동 |
| 모드 | 엔드리스 1개 | 엔드리스 + 일일 챌린지 |
| 테마 | 고정 | 다크/라이트 + 컬러 테마 언락 |

## 핵심 메커닉

### 게임 보드
- 8x8 정사각형 그리드
- 빈 칸에 블록 조각을 드래그&드롭으로 배치

### 블록 조각
- 매 턴 3개의 랜덤 블록 조각 제공
- 블록 종류: I(1x2, 1x3, 1x4), L, T, S, Z, O(2x2, 3x3), 단일(1x1)
- 회전 없음 (원본 Block Blast와 동일 — 단순함 유지)

### 줄 클리어
- 가로 또는 세로 줄이 8칸 모두 채워지면 해당 줄 제거
- 동시에 여러 줄 클리어 가능 (콤보)
- 클리어된 칸은 빈 칸으로 복구

### 점수 시스템
- 블록 배치: 블록 칸 수 × 10점
- 줄 클리어: 100점 × 클리어 줄 수
- 콤보 보너스: 연속 클리어 시 1.5x → 2x → 3x 배율
- 최고 점수 로컬 저장

### 게임 오버
- 3개 블록 조각 중 어느 것도 보드에 배치할 수 없으면 종료
- 게임 오버 화면: 점수, 최고 점수, 다시하기 버튼

## 화면 구성

### 1. 홈 화면
- 게임 로고 (네온 스타일)
- [플레이] 버튼
- [일일 챌린지] 버튼 (v1.1)
- 최고 점수 표시
- 설정 아이콘 (우상단)

### 2. 게임 화면
- 상단: 현재 점수 + 최고 점수
- 중앙: 8x8 게임 보드
- 하단: 블록 조각 3개 (드래그 영역)
- 일시정지 버튼 (좌상단)

### 3. 게임 오버 화면
- 점수 표시 (숫자 카운트업 애니메이션)
- 최고 점수 갱신 시 축하 이펙트
- [다시하기] / [홈으로] 버튼
- [공유하기] 버튼 (점수 이미지 공유)

### 4. 설정 화면
- 사운드 ON/OFF
- 진동 ON/OFF
- 테마 선택 (다크/라이트)
- 버전 정보

## 수익 모델 (MVP 이후)

| 수익원 | 구현 시점 | 설명 |
|--------|-----------|------|
| 배너 광고 | v1.1 | 게임 오버 화면 하단 |
| 전면 광고 | v1.1 | 게임 오버 3회마다 |
| 보상형 광고 | v1.2 | "한 번 더 기회" 기능 |
| 테마 팩 IAP | v1.2 | 컬러 테마 언락 |

## MVP 범위 (주말 스프린트)

### Day 1 (토요일)
- [ ] Expo 프로젝트 초기화
- [ ] 8x8 게임 보드 렌더링
- [ ] 블록 조각 생성 로직
- [ ] 드래그&드롭 배치
- [ ] 줄 클리어 로직
- [ ] 점수 시스템

### Day 2 (일요일)
- [ ] 게임 오버 판정
- [ ] 홈/게임/게임오버 화면 전환
- [ ] 네온 비주얼 스타일링
- [ ] 효과음 + 진동
- [ ] 최고 점수 저장 (AsyncStorage)
- [ ] EAS Build → 안드로이드 APK 생성

### Day 3 (월요일 or 여유분)
- [ ] 스토어 에셋 (아이콘, 스크린샷, 설명)
- [ ] Google Play Console 등록
- [ ] 내부 테스트 트랙 배포

## 기술 스택

| 영역 | 기술 |
|------|------|
| 프레임워크 | React Native + Expo SDK 55+ |
| 언어 | TypeScript |
| 상태관리 | Zustand (가벼움, 보일러플레이트 최소) |
| 애니메이션 | React Native Reanimated 3 |
| 드래그 | React Native Gesture Handler |
| 사운드 | expo-av |
| 진동 | expo-haptics |
| 저장소 | @react-native-async-storage/async-storage |
| 빌드/배포 | EAS Build + EAS Submit |
| 네비게이션 | expo-router |

## 폴더 구조

```
block_pop/
├── app/                    # expo-router 페이지
│   ├── _layout.tsx         # 루트 레이아웃
│   ├── index.tsx           # 홈 화면
│   ├── game.tsx            # 게임 화면
│   └── settings.tsx        # 설정 화면
├── components/
│   ├── ui/                 # 범용 UI 컴포넌트
│   │   ├── Button.tsx
│   │   └── IconButton.tsx
│   └── game/               # 게임 전용 컴포넌트
│       ├── Board.tsx        # 8x8 게임 보드
│       ├── Cell.tsx         # 개별 셀
│       ├── BlockPiece.tsx   # 드래그 가능한 블록 조각
│       └── ScoreDisplay.tsx # 점수 표시
├── hooks/
│   └── useGame.ts          # 게임 로직 커스텀 훅
├── stores/
│   └── gameStore.ts        # Zustand 게임 상태
├── lib/
│   ├── blocks.ts           # 블록 조각 정의 (모양, 색상)
│   ├── engine.ts           # 게임 엔진 (배치 검증, 줄 클리어)
│   ├── scoring.ts          # 점수 계산
│   └── sounds.ts           # 사운드 매니저
├── constants/
│   ├── theme.ts            # 색상, 폰트 등
│   └── blocks.ts           # 블록 모양 데이터
├── assets/
│   ├── sounds/             # 효과음 파일
│   └── images/             # 아이콘, 스플래시
├── types/
│   └── game.ts             # 타입 정의
├── CLAUDE.md               # 프로젝트 컨텍스트
├── SPEC.md                 # 이 파일
├── app.json                # Expo 설정
├── package.json
└── tsconfig.json
```

## 핵심 데이터 모델

```typescript
// 보드 상태: 8x8 그리드 (0 = 빈칸, 1~7 = 색상 ID)
type Board = number[][];

// 블록 조각 정의
interface BlockPiece {
  id: string;
  shape: boolean[][];  // 2D 배열로 모양 표현
  colorId: number;     // 1~7 색상 ID
}

// 게임 상태
interface GameState {
  board: Board;
  currentPieces: BlockPiece[];  // 현재 배치 가능한 3개
  score: number;
  highScore: number;
  combo: number;
  isGameOver: boolean;
}
```

## 스토어 배포 체크리스트

- [ ] Google Play Developer 계정 ($25 일회성)
- [ ] 앱 아이콘 (512x512 PNG)
- [ ] Feature Graphic (1024x500 PNG)
- [ ] 스크린샷 최소 2장 (폰 사이즈)
- [ ] 앱 설명 (한국어/영어)
- [ ] 개인정보처리방침 URL
- [ ] 콘텐츠 등급 설문 작성
- [ ] 내부 테스트 → 프로덕션 트랙 승격
