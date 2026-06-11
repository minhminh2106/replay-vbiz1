export const INTERIOR_TILE = {
  FLOOR:    0,
  WALL:     1,
  DESK:     2,
  PLANT:    3,
  DOOR_OUT: 4,
  RUG:      5,
  MACHINE:  6,
};

export const INTERIOR_COLS = 20;
export const INTERIOR_ROWS = 16;
export const INTERIOR_TILE_SIZE = 48;

export const INTERIOR_TILE_COLORS = {
  [INTERIOR_TILE.FLOOR]:    '#1e2030',
  [INTERIOR_TILE.WALL]:     '#0d1220',
  [INTERIOR_TILE.DESK]:     '#2a3550',
  [INTERIOR_TILE.PLANT]:    '#1a4a20',
  [INTERIOR_TILE.DOOR_OUT]: '#2a6aac',
  [INTERIOR_TILE.RUG]:      '#1a2540',
  [INTERIOR_TILE.MACHINE]:  '#1a2535',
};

function buildInteriorTemplate() {
  const F = INTERIOR_TILE.FLOOR;
  const W = INTERIOR_TILE.WALL;
  const D = INTERIOR_TILE.DESK;
  const P = INTERIOR_TILE.PLANT;
  const O = INTERIOR_TILE.DOOR_OUT;
  const R = INTERIOR_TILE.RUG;
  const M = INTERIOR_TILE.MACHINE;

  const grid = Array.from({ length: INTERIOR_ROWS }, () => new Array(INTERIOR_COLS).fill(F));

  // ── Outer walls ──────────────────────────────────────────────────────────
  for (let c = 0; c < INTERIOR_COLS; c++) {
    grid[0][c] = W;
    grid[INTERIOR_ROWS - 1][c] = W;
  }
  for (let r = 0; r < INTERIOR_ROWS; r++) {
    grid[r][0] = W;
    grid[r][INTERIOR_COLS - 1] = W;
  }

  // ── Manager area — two desk rows at the back (rows 1-2) ──────────────────
  // Keep just two corner plants; no more clutter along the top
  grid[1][1] = P;
  for (let c = 2; c <= 17; c++) grid[1][c] = D;
  grid[1][18] = P;
  for (let c = 2; c <= 17; c++) grid[2][c] = D;

  // ── One printer station on each side (row 3) — kept, but just one machine ──
  grid[3][1]  = M;                   // printer (left wall)
  grid[3][18] = M;                   // printer (right wall)

  // ── Side workstation pods (reduced: only two pods per side) ──────────────
  // Left pod rows 4-5
  grid[4][1] = D;  grid[4][2] = D;
  grid[5][1] = D;  grid[5][2] = D;
  // Right pod rows 4-5
  grid[4][17] = D; grid[4][18] = D;
  grid[5][17] = D; grid[5][18] = D;

  // ── Central open-plan rug (rows 4-9, cols 4-15) ──────────────────────────
  for (let r = 4; r <= 9; r++) {
    for (let c = 4; c <= 15; c++) {
      grid[r][c] = R;
    }
  }

  // ── Lobby area (rows 10-13) — kept minimal ───────────────────────────────
  // Side counters at row 11
  grid[11][1]  = D; grid[11][2]  = D;
  grid[11][17] = D; grid[11][18] = D;
  // One lobby plant (left side only — less clutter)
  grid[12][1] = P;
  // Waiting seats at row 13
  grid[13][2] = D; grid[13][3]  = D;
  grid[13][16] = D; grid[13][17] = D;

  // ── Exit door ────────────────────────────────────────────────────────────
  grid[INTERIOR_ROWS - 1][10] = O;

  return grid;
}

export const INTERIOR_TEMPLATE = buildInteriorTemplate();

// Each company now has a `colleagues` array with 3 positions
// All colleague positions are on the central rug (rows 4-9, cols 4-15)
export const COMPANY_INTERIORS = {
  'pixel-studios': {
    manager:    { x: 10, y: 3 },
    colleagues: [ { x: 5, y: 7 }, { x: 10, y: 8 }, { x: 7, y: 5 } ],
    hr:         { x: 15, y: 7 },
  },
  'growfast-marketing': {
    manager:    { x: 10, y: 3 },
    colleagues: [ { x: 6, y: 8 }, { x: 11, y: 6 }, { x: 8, y: 9 } ],
    hr:         { x: 16, y: 8 },
  },
  'coinwise': {
    manager:    { x: 10, y: 3 },
    colleagues: [ { x: 5, y: 6 }, { x: 9,  y: 8 }, { x: 12, y: 5 } ],
    hr:         { x: 14, y: 6 },
  },
  'novatech': {
    manager:    { x: 10, y: 3 },
    colleagues: [ { x: 6, y: 9 }, { x: 10, y: 6 }, { x: 13, y: 8 } ],
    hr:         { x: 15, y: 9 },
  },
  'blaze-media': {
    manager:    { x: 10, y: 3 },
    colleagues: [ { x: 5, y: 7 }, { x: 8,  y: 5 }, { x: 13, y: 7 } ],
    hr:         { x: 16, y: 7 },
  },
  'meridian-finance': {
    manager:    { x: 10, y: 3 },
    colleagues: [ { x: 6, y: 8 }, { x: 11, y: 5 }, { x: 9,  y: 7 } ],
    hr:         { x: 14, y: 8 },
  },
  'apex-corp': {
    manager:    { x: 10, y: 3 },
    colleagues: [ { x: 5, y: 5 }, { x: 10, y: 7 }, { x: 12, y: 9 } ],
    hr:         { x: 15, y: 5 },
  },
  'summit-partners': {
    manager:    { x: 10, y: 3 },
    colleagues: [ { x: 7, y: 8 }, { x: 11, y: 6 }, { x: 6,  y: 6 } ],
    hr:         { x: 16, y: 6 },
  },
  'vanguard-bank': {
    manager:    { x: 10, y: 3 },
    colleagues: [ { x: 5, y: 7 }, { x: 9,  y: 5 }, { x: 13, y: 9 } ],
    hr:         { x: 14, y: 7 },
  },
};
