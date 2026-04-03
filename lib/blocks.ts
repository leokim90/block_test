/**
 * 블록 조각 생성 유틸리티
 * 랜덤 블록 조각을 생성하고, 색상을 할당한다.
 */

import { BlockPiece, BlockTemplate } from '../types/game';
import { BLOCK_TEMPLATES } from '../constants/blocks';

let pieceCounter = 0;

/** 고유 ID 생성 */
function generateId(): string {
  return `piece_${Date.now()}_${pieceCounter++}`;
}

/** 랜덤 색상 ID (1~7) 반환 */
function randomColorId(): number {
  return Math.floor(Math.random() * 7) + 1;
}

/** 랜덤 블록 템플릿 선택 */
function randomTemplate(): BlockTemplate {
  const index = Math.floor(Math.random() * BLOCK_TEMPLATES.length);
  return BLOCK_TEMPLATES[index];
}

/** 템플릿에서 BlockPiece 생성 */
export function createPieceFromTemplate(
  template: BlockTemplate
): BlockPiece {
  return {
    id: generateId(),
    shape: template.shape,
    colorId: randomColorId(),
    width: template.shape[0].length,
    height: template.shape.length,
  };
}

/** 랜덤 블록 조각 1개 생성 */
export function createRandomPiece(): BlockPiece {
  return createPieceFromTemplate(randomTemplate());
}

/** 배치용 블록 조각 3개 세트 생성 */
export function createPieceSet(): BlockPiece[] {
  return [createRandomPiece(), createRandomPiece(), createRandomPiece()];
}
