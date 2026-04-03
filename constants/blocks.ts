/**
 * 블록 모양 템플릿 정의
 * Block Blast 스타일: 회전 없음, 다양한 크기의 고정 모양
 * true = 블록이 있는 칸, false = 빈 칸
 */

import { BlockTemplate } from '../types/game';

export const BLOCK_TEMPLATES: BlockTemplate[] = [
  // --- 1칸 ---
  { name: 'dot', shape: [[true]] },

  // --- 2칸 ---
  { name: 'h2', shape: [[true, true]] },
  { name: 'v2', shape: [[true], [true]] },

  // --- 3칸 ---
  { name: 'h3', shape: [[true, true, true]] },
  { name: 'v3', shape: [[true], [true], [true]] },
  {
    name: 'l_small',
    shape: [
      [true, false],
      [true, true],
    ],
  },
  {
    name: 'l_small_r',
    shape: [
      [false, true],
      [true, true],
    ],
  },
  {
    name: 'l_small_br',
    shape: [
      [true, true],
      [true, false],
    ],
  },
  {
    name: 'l_small_bl',
    shape: [
      [true, true],
      [false, true],
    ],
  },

  // --- 4칸 ---
  { name: 'h4', shape: [[true, true, true, true]] },
  { name: 'v4', shape: [[true], [true], [true], [true]] },
  {
    name: 'square',
    shape: [
      [true, true],
      [true, true],
    ],
  },
  {
    name: 't_shape',
    shape: [
      [true, true, true],
      [false, true, false],
    ],
  },
  {
    name: 's_shape',
    shape: [
      [false, true, true],
      [true, true, false],
    ],
  },
  {
    name: 'z_shape',
    shape: [
      [true, true, false],
      [false, true, true],
    ],
  },
  {
    name: 'l_shape',
    shape: [
      [true, false],
      [true, false],
      [true, true],
    ],
  },
  {
    name: 'j_shape',
    shape: [
      [false, true],
      [false, true],
      [true, true],
    ],
  },

  // --- 5칸 ---
  { name: 'h5', shape: [[true, true, true, true, true]] },
  { name: 'v5', shape: [[true], [true], [true], [true], [true]] },
  {
    name: 'big_l',
    shape: [
      [true, false, false],
      [true, false, false],
      [true, true, true],
    ],
  },
  {
    name: 'plus',
    shape: [
      [false, true, false],
      [true, true, true],
      [false, true, false],
    ],
  },

  // --- 9칸 (큰 정사각형) ---
  {
    name: 'big_square',
    shape: [
      [true, true, true],
      [true, true, true],
      [true, true, true],
    ],
  },
];

/** 블록 칸 수 계산 */
export function getBlockCellCount(shape: boolean[][]): number {
  return shape.reduce(
    (sum, row) => sum + row.filter(Boolean).length,
    0
  );
}
