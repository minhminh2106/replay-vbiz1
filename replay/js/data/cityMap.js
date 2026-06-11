export const TILE = {
  ROAD: 0,
  SIDEWALK: 1,
  GRASS: 2,
  BUILDING: 3,
  DOOR: 4,
  TREE: 5,
  LAMP: 6,
};

export const TILE_COLORS = {
  [TILE.ROAD]:     '#2a2a2e',
  [TILE.SIDEWALK]: '#7a6e60',
  [TILE.GRASS]:    '#3a6b30',
  [TILE.BUILDING]: '#1a3a5c',
  [TILE.DOOR]:     '#2a5a8c',
  [TILE.TREE]:     '#2d5a1b',
  [TILE.LAMP]:     '#8a8070',
};

export const INDUSTRY_COLORS = {
  tech:        '#1a3a5c',
  finance:     '#1a4a2e',
  marketing:   '#4a1a3a',
  consulting:  '#4a2a1a',
};

export const INDUSTRY_DOOR_COLORS = {
  tech:        '#2a6aac',
  finance:     '#2a8a4e',
  marketing:   '#8a2a6a',
  consulting:  '#8a4a2a',
};

export const MAP_COLS = 40;
export const MAP_ROWS = 32;
export const TILE_SIZE = 48;

export const BUILDING_POSITIONS = {
  'pixel-studios':      { col: 2,  row: 4,  w: 7, h: 5, doorCol: 5,  doorRow: 8  },
  'growfast-marketing': { col: 12, row: 4,  w: 7, h: 5, doorCol: 15, doorRow: 8  },
  'coinwise':           { col: 22, row: 2,  w: 7, h: 5, doorCol: 25, doorRow: 6  },
  'novatech':           { col: 31, row: 2,  w: 7, h: 5, doorCol: 34, doorRow: 6  },
  'blaze-media':        { col: 2,  row: 15, w: 7, h: 5, doorCol: 5,  doorRow: 19 },
  'meridian-finance':   { col: 12, row: 15, w: 7, h: 5, doorCol: 15, doorRow: 19 },
  'apex-corp':          { col: 22, row: 15, w: 8, h: 6, doorCol: 25, doorRow: 20 },
  'summit-partners':    { col: 31, row: 15, w: 8, h: 6, doorCol: 34, doorRow: 20 },
  'vanguard-bank':      { col: 7,  row: 24, w: 9, h: 6, doorCol: 11, doorRow: 29 },
};

function fill(grid, r1, c1, r2, c2, tile) {
  for (let r = r1; r <= r2; r++) {
    for (let c = c1; c <= c2; c++) {
      if (r >= 0 && r < MAP_ROWS && c >= 0 && c < MAP_COLS) {
        grid[r][c] = tile;
      }
    }
  }
}

let _cached = null;

export function buildCityTilemap() {
  if (_cached) return _cached;

  const grid = Array.from({ length: MAP_ROWS }, () => new Array(MAP_COLS).fill(TILE.GRASS));

  // Horizontal main road — rows 9–11
  fill(grid, 9, 0, 11, MAP_COLS - 1, TILE.ROAD);
  // Sidewalks bordering horizontal road
  fill(grid, 8,  0, 8,  MAP_COLS - 1, TILE.SIDEWALK);
  fill(grid, 12, 0, 12, MAP_COLS - 1, TILE.SIDEWALK);

  // Vertical connector road — cols 19–21
  fill(grid, 0, 19, MAP_ROWS - 1, 21, TILE.ROAD);
  fill(grid, 0, 18, MAP_ROWS - 1, 18, TILE.SIDEWALK);
  fill(grid, 0, 22, MAP_ROWS - 1, 22, TILE.SIDEWALK);

  // Bottom horizontal road — rows 22–24
  fill(grid, 22, 0, 24, MAP_COLS - 1, TILE.ROAD);
  fill(grid, 21, 0, 21, MAP_COLS - 1, TILE.SIDEWALK);
  fill(grid, 25, 0, 25, MAP_COLS - 1, TILE.SIDEWALK);

  // Place all buildings
  for (const [, bp] of Object.entries(BUILDING_POSITIONS)) {
    const { col, row, w, h, doorCol, doorRow } = bp;
    fill(grid, row, col, row + h - 1, col + w - 1, TILE.BUILDING);
    // sidewalk surround
    fill(grid, row - 1, col - 1, row + h, col + w, TILE.SIDEWALK);
    // restore building over sidewalk
    fill(grid, row, col, row + h - 1, col + w - 1, TILE.BUILDING);
    // place door
    if (grid[doorRow] !== undefined && grid[doorRow][doorCol] !== undefined) {
      grid[doorRow][doorCol] = TILE.DOOR;
    }
  }

  // Decorative trees in open grass areas
  const treePts = [
    [1,1],[1,8],[1,27],[1,38],
    [3,1],[3,38],
    [6,9],[6,29],[6,37],
    [13,5],[13,27],[13,37],
    [17,5],[17,9],[17,29],[17,38],
    [18,23],[18,27],
    [26,3],[26,17],[26,29],[26,38],
    [28,5],[28,8],[28,35],[28,38],
    [30,1],[30,25],[30,35],
  ];
  for (const [r, c] of treePts) {
    if (grid[r]?.[c] === TILE.GRASS) {
      grid[r][c] = TILE.TREE;
    }
  }

  // Lamp posts along roads
  const lampPts = [
    [8,4],[8,14],[8,24],[8,34],
    [12,4],[12,14],[12,24],[12,34],
    [21,4],[21,14],[21,29],[21,36],
    [25,4],[25,14],[25,29],[25,36],
  ];
  for (const [r, c] of lampPts) {
    if (grid[r]?.[c] === TILE.SIDEWALK) {
      grid[r][c] = TILE.LAMP;
    }
  }

  _cached = grid;
  return grid;
}
