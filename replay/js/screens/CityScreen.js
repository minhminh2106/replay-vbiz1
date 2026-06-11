import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState } from '../engine/GameState.js';
import { GameLoop } from '../engine/GameLoop.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { Camera } from '../engine/Camera.js';
import {
  TILE, INDUSTRY_COLORS, INDUSTRY_DOOR_COLORS,
  MAP_COLS, MAP_ROWS, TILE_SIZE,
  BUILDING_POSITIONS, buildCityTilemap,
} from '../data/cityMap.js';
import { COMPANIES } from '../data/companies.js';

// ── Constants ──────────────────────────────────────────────────────────────
const PLAYER_SPEED = 3.2;
const INTERACT_RANGE = TILE_SIZE * 1.5;

const COMPANY_MAP = Object.fromEntries(COMPANIES.map(c => [c.id, c]));

// Industry-specific window colours
const INDUSTRY_WIN = {
  tech:        '#a3cfff',
  finance:     '#a3ffd0',
  marketing:   '#ffa3d4',
  consulting:  '#ffd4a3',
};

const TILE_BASE = {
  [TILE.ROAD]:     '#18181e',
  [TILE.SIDEWALK]: '#8a7e6e',
  [TILE.GRASS]:    '#3a6b30',
  [TILE.BUILDING]: '#1a3a5c',
  [TILE.DOOR]:     '#2a5a8c',
  [TILE.TREE]:     '#2d5a1b',
  [TILE.LAMP]:     '#8a8070',
};

// ── Dynamic viewport ───────────────────────────────────────────────────────
let VIEW_W = 960;
let VIEW_H = 720;

// ── Module state ───────────────────────────────────────────────────────────
let _savedPos = null;
let _canvas, _ctx;
let _keys = {};
let _justPressed = new Set();
let _player = null;
let _doorProximity = null;
let _tilemap = null;
let _camera = null;
let _time = 0;
let _keyDownHandler = null;
let _keyUpHandler = null;
let _buildingTileInfo = null; // pre-computed lookup Map

// ── Canvas setup ───────────────────────────────────────────────────────────
function _createCanvas(el) {
  el.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.className = 'world-canvas-wrap';
  const c = document.createElement('canvas');
  c.className = 'world-canvas';
  wrap.appendChild(c);
  el.appendChild(wrap);

  VIEW_W = el.clientWidth  || window.innerWidth;
  VIEW_H = el.clientHeight || window.innerHeight;

  const dpr = window.devicePixelRatio || 1;
  c.width  = Math.round(VIEW_W * dpr);
  c.height = Math.round(VIEW_H * dpr);
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

// ── Building tile lookup (pre-computed) ────────────────────────────────────
function _buildBuildingInfo() {
  const map = new Map();
  for (const [companyId, bp] of Object.entries(BUILDING_POSITIONS)) {
    for (let r = bp.row; r < bp.row + bp.h; r++) {
      for (let c = bp.col; c < bp.col + bp.w; c++) {
        map.set(`${c},${r}`, {
          companyId,
          innerRow: r - bp.row,
          innerCol: c - bp.col,
          totalH: bp.h,
          totalW: bp.w,
        });
      }
    }
  }
  return map;
}

// ── Movement / collision ───────────────────────────────────────────────────
function _tileAt(col, row) {
  if (!_tilemap || row < 0 || row >= MAP_ROWS || col < 0 || col >= MAP_COLS) return TILE.GRASS;
  return _tilemap[row][col];
}

function _resolveCollision(nx, ny, halfW, halfH) {
  const left   = nx - halfW;
  const right  = nx + halfW;
  const top    = ny - halfH;
  const bottom = ny + halfH;
  const corners = [
    [Math.floor(left  / TILE_SIZE), Math.floor(top    / TILE_SIZE)],
    [Math.floor(right / TILE_SIZE), Math.floor(top    / TILE_SIZE)],
    [Math.floor(left  / TILE_SIZE), Math.floor(bottom / TILE_SIZE)],
    [Math.floor(right / TILE_SIZE), Math.floor(bottom / TILE_SIZE)],
  ];
  for (const [tc, tr] of corners) {
    if (_tileAt(tc, tr) === TILE.BUILDING) return false;
  }
  return true;
}

// ── Update ──────────────────────────────────────────────────────────────────
function _update(dt) {
  if (!_player) return;
  _time += dt;

  let dx = 0, dy = 0;
  if (_keys['arrowleft']  || _keys['a']) dx -= 1;
  if (_keys['arrowright'] || _keys['d']) dx += 1;
  if (_keys['arrowup']    || _keys['w']) dy -= 1;
  if (_keys['arrowdown']  || _keys['s']) dy += 1;

  if (dx !== 0 && dy !== 0) { dx *= 0.707; dy *= 0.707; }

  if (dx !== 0 || dy !== 0) {
    if      (dx < 0) _player.facing = 'left';
    else if (dx > 0) _player.facing = 'right';
    else if (dy < 0) _player.facing = 'up';
    else             _player.facing = 'down';
    _player.frameTimer += dt;
    if (_player.frameTimer > 180) { _player.frame = (_player.frame + 1) % 4; _player.frameTimer = 0; }
  } else {
    _player.frame = 0; _player.frameTimer = 0;
  }

  const halfW = 10, halfH = 8;
  const nx = _player.x + dx * PLAYER_SPEED;
  const ny = _player.y + dy * PLAYER_SPEED;
  if (_resolveCollision(nx, _player.y, halfW, halfH)) _player.x = nx;
  if (_resolveCollision(_player.x, ny, halfW, halfH)) _player.y = ny;

  const mapW = MAP_COLS * TILE_SIZE;
  const mapH = MAP_ROWS * TILE_SIZE;
  _player.x = Math.max(halfW, Math.min(_player.x, mapW - halfW));
  _player.y = Math.max(halfH, Math.min(_player.y, mapH - halfH));

  _camera.follow(_player, mapW, mapH, VIEW_W, VIEW_H);

  // Door proximity
  _doorProximity = null;
  const state = GameState.get();
  for (const [companyId, bp] of Object.entries(BUILDING_POSITIONS)) {
    const cs = state.companies[companyId];
    if (!cs || cs.status === 'locked') continue;
    const doorX = bp.doorCol * TILE_SIZE + TILE_SIZE / 2;
    const doorY = bp.doorRow * TILE_SIZE + TILE_SIZE / 2;
    if (Math.hypot(_player.x - doorX, _player.y - doorY) < INTERACT_RANGE) {
      _doorProximity = { companyId, doorX, doorY };
      break;
    }
  }

  if (_justPressed.has('e') && _doorProximity) {
    const { companyId } = _doorProximity;
    GameState.initCompany(companyId);
    ScreenRouter.go('company-interior', { companyId });
  }

  if (_justPressed.has('c')) {
    ScreenRouter.go('customise', { from: 'city' });
  }

  _justPressed.clear();
}

// ── Drawing helpers ────────────────────────────────────────────────────────

function _drawRoadTile(sx, sy) {
  _ctx.fillStyle = '#18181e';
  _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
  // edge highlight
  _ctx.fillStyle = 'rgba(255,255,255,0.06)';
  _ctx.fillRect(sx, sy, TILE_SIZE, 1);
  _ctx.fillRect(sx, sy, 1, TILE_SIZE);
}

function _drawSidewalkTile(sx, sy) {
  _ctx.fillStyle = '#9a8e7e';
  _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
  // subtle grid
  _ctx.fillStyle = 'rgba(0,0,0,0.12)';
  _ctx.fillRect(sx, sy, TILE_SIZE, 1);
  _ctx.fillRect(sx, sy, 1, TILE_SIZE);
  // lighter centre
  _ctx.fillStyle = 'rgba(255,255,255,0.05)';
  _ctx.fillRect(sx + 4, sy + 4, TILE_SIZE - 8, TILE_SIZE - 8);
}

function _drawGrassTile(sx, sy, col, row) {
  const variant = (col + row) % 2 === 0 ? '#3a6b30' : '#356427';
  _ctx.fillStyle = variant;
  _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
}

function _drawTreeTile(sx, sy) {
  // trunk
  _ctx.fillStyle = '#5c3d1a';
  _ctx.fillRect(sx + 20, sy + 30, 8, 18);
  // shadow
  _ctx.fillStyle = 'rgba(0,0,0,0.25)';
  _ctx.beginPath();
  _ctx.ellipse(sx + 24, sy + 44, 14, 5, 0, 0, Math.PI * 2);
  _ctx.fill();
  // canopy layers
  _ctx.fillStyle = '#2d5a1b';
  _ctx.beginPath();
  _ctx.arc(sx + 24, sy + 24, 17, 0, Math.PI * 2);
  _ctx.fill();
  _ctx.fillStyle = '#3a7023';
  _ctx.beginPath();
  _ctx.arc(sx + 20, sy + 20, 12, 0, Math.PI * 2);
  _ctx.fill();
  _ctx.fillStyle = '#4a8a2a';
  _ctx.beginPath();
  _ctx.arc(sx + 28, sy + 18, 10, 0, Math.PI * 2);
  _ctx.fill();
}

function _drawLampTile(sx, sy) {
  _drawSidewalkTile(sx, sy);
  // pole
  _ctx.fillStyle = '#6a6055';
  _ctx.fillRect(sx + 22, sy + 10, 4, 38);
  // arm
  _ctx.fillRect(sx + 18, sy + 10, 12, 4);
  // bulb
  _ctx.fillStyle = '#fffde0';
  _ctx.beginPath();
  _ctx.arc(sx + 18, sy + 10, 6, 0, Math.PI * 2);
  _ctx.fill();
  // glow
  _ctx.fillStyle = 'rgba(255,253,200,0.12)';
  _ctx.beginPath();
  _ctx.arc(sx + 18, sy + 10, 14, 0, Math.PI * 2);
  _ctx.fill();
}

function _drawBuildingTile(sx, sy, c, r, state) {
  const info = _buildingTileInfo.get(`${c},${r}`);
  if (!info) {
    _ctx.fillStyle = '#1a3a5c';
    _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    return;
  }
  const company = COMPANY_MAP[info.companyId];
  const baseColor = company ? (INDUSTRY_COLORS[company.industry] ?? '#1a3a5c') : '#1a3a5c';
  const winColor  = company ? (INDUSTRY_WIN[company.industry] ?? '#c8e4ff') : '#c8e4ff';
  const cs = state.companies[info.companyId];
  const isLocked = cs && cs.status === 'locked';
  const isDone   = cs && cs.status === 'completed';

  const { innerRow, innerCol, totalH, totalW } = info;
  const isTopRow = innerRow === 0;
  const isBottomRow = innerRow === totalH - 1;

  if (isTopRow) {
    // Roofline / parapet — slightly lighter
    const r2 = parseInt(baseColor.slice(1, 3), 16);
    const g2 = parseInt(baseColor.slice(3, 5), 16);
    const b2 = parseInt(baseColor.slice(5, 7), 16);
    _ctx.fillStyle = `rgb(${Math.min(r2 + 30, 255)},${Math.min(g2 + 30, 255)},${Math.min(b2 + 30, 255)})`;
    _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    // Roof lip
    _ctx.fillStyle = 'rgba(255,255,255,0.15)';
    _ctx.fillRect(sx, sy, TILE_SIZE, 4);
    // Parapet notches
    for (let ni = 0; ni < 3; ni++) {
      _ctx.fillStyle = 'rgba(0,0,0,0.3)';
      _ctx.fillRect(sx + 6 + ni * 14, sy, 8, 6);
    }
  } else if (isBottomRow) {
    // Ground floor entrance — darker
    _ctx.fillStyle = baseColor;
    _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    _ctx.fillStyle = 'rgba(0,0,0,0.4)';
    _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
    // Column pillar
    _ctx.fillStyle = 'rgba(255,255,255,0.08)';
    _ctx.fillRect(sx, sy, 4, TILE_SIZE);
    _ctx.fillRect(sx + TILE_SIZE - 4, sy, 4, TILE_SIZE);
  } else {
    // Mid floors — base colour + windows
    _ctx.fillStyle = baseColor;
    _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

    // Floor separator line
    _ctx.fillStyle = 'rgba(0,0,0,0.25)';
    _ctx.fillRect(sx, sy, TILE_SIZE, 2);

    // Window grid: 2 windows per tile
    if (!isLocked) {
      for (let wi = 0; wi < 2; wi++) {
        const wx = sx + 6 + wi * 22;
        const wy = sy + 8;
        const ww = 16;
        const wh = 22;
        // Frame
        _ctx.fillStyle = 'rgba(0,0,0,0.4)';
        _ctx.fillRect(wx - 1, wy - 1, ww + 2, wh + 2);
        // Glass with slight gradient (upper half lighter)
        _ctx.fillStyle = winColor;
        _ctx.globalAlpha = 0.65;
        _ctx.fillRect(wx, wy, ww, wh);
        // Window glare
        _ctx.fillStyle = '#ffffff';
        _ctx.globalAlpha = 0.25;
        _ctx.fillRect(wx + 2, wy + 2, 5, 3);
        _ctx.globalAlpha = 1.0;
        // Sill
        _ctx.fillStyle = 'rgba(0,0,0,0.3)';
        _ctx.fillRect(wx - 2, wy + wh, ww + 4, 3);
      }
    }
  }

  // Lock overlay
  if (isLocked) {
    _ctx.fillStyle = 'rgba(0,0,0,0.5)';
    _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
  }
  // Completed tint
  if (isDone) {
    _ctx.fillStyle = 'rgba(34,197,94,0.08)';
    _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
  }
}

function _drawDoorTile(sx, sy, c, r, state) {
  const bp = Object.values(BUILDING_POSITIONS).find(b => b.doorCol === c && b.doorRow === r);
  const companyId = bp ? Object.entries(BUILDING_POSITIONS).find(([, b]) => b.doorCol === c && b.doorRow === r)?.[0] : null;
  const company = companyId ? COMPANY_MAP[companyId] : null;
  const cs = companyId ? state.companies[companyId] : null;
  const isLocked = cs && cs.status === 'locked';

  const doorColor = company ? (INDUSTRY_DOOR_COLORS[company.industry] ?? '#3a7ad4') : '#3a7ad4';

  // Door frame background (ground floor entry)
  _ctx.fillStyle = company ? (INDUSTRY_COLORS[company.industry] ?? '#1a3a5c') : '#1a3a5c';
  _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
  _ctx.fillStyle = 'rgba(0,0,0,0.4)';
  _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);

  if (!isLocked) {
    // Pulsing glow (animated)
    const pulse = 0.55 + 0.45 * Math.sin(_time * 0.003);
    _ctx.fillStyle = doorColor;
    _ctx.globalAlpha = pulse * 0.3;
    _ctx.fillRect(sx - 4, sy - 4, TILE_SIZE + 8, TILE_SIZE + 8);
    _ctx.globalAlpha = 1;

    // Door frame (bright border)
    _ctx.fillStyle = doorColor;
    _ctx.fillRect(sx + 8, sy + 2, TILE_SIZE - 16, TILE_SIZE - 4);

    // Door panel inset
    _ctx.fillStyle = 'rgba(0,0,0,0.45)';
    _ctx.fillRect(sx + 10, sy + 4, TILE_SIZE - 20, TILE_SIZE - 10);

    // Door knob
    _ctx.fillStyle = '#ffd700';
    _ctx.beginPath();
    _ctx.arc(sx + 30, sy + TILE_SIZE / 2, 3, 0, Math.PI * 2);
    _ctx.fill();

    // Step
    _ctx.fillStyle = 'rgba(255,255,255,0.1)';
    _ctx.fillRect(sx + 6, sy + TILE_SIZE - 6, TILE_SIZE - 12, 6);
  } else {
    // Locked door — grey bars
    _ctx.fillStyle = '#444';
    _ctx.fillRect(sx + 10, sy + 4, TILE_SIZE - 20, TILE_SIZE - 8);
    _ctx.fillStyle = '#666';
    _ctx.fillRect(sx + 10, sy + 20, TILE_SIZE - 20, 4);
    _ctx.fillStyle = '#888';
    _ctx.beginPath();
    _ctx.arc(sx + 24, sy + TILE_SIZE / 2, 4, 0, Math.PI * 2);
    _ctx.fill();
  }
}

function _drawRoadMarkings() {
  if (!_tilemap) return;
  const startCol = Math.max(0, Math.floor(_camera.x / TILE_SIZE));
  const endCol   = Math.min(MAP_COLS - 1, Math.ceil((_camera.x + VIEW_W) / TILE_SIZE));
  const startRow = Math.max(0, Math.floor(_camera.y / TILE_SIZE));
  const endRow   = Math.min(MAP_ROWS - 1, Math.ceil((_camera.y + VIEW_H) / TILE_SIZE));

  _ctx.fillStyle = 'rgba(255,255,255,0.55)';

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      if (_tilemap[r][c] !== TILE.ROAD) continue;
      const sx = c * TILE_SIZE - _camera.x;
      const sy = r * TILE_SIZE - _camera.y;

      // Check neighbours to determine road direction
      const left  = c > 0 && _tilemap[r][c - 1] === TILE.ROAD;
      const right = c < MAP_COLS - 1 && _tilemap[r][c + 1] === TILE.ROAD;
      const up    = r > 0 && _tilemap[r - 1][c] === TILE.ROAD;
      const down  = r < MAP_ROWS - 1 && _tilemap[r + 1][c] === TILE.ROAD;

      const isHoriz = (left || right) && !(up && down);
      const isVert  = (up || down)    && !(left && right);

      if (isHoriz) {
        // Horizontal road — dashed centre yellow line
        _ctx.fillStyle = '#f59e0b';
        if (c % 2 === 0) _ctx.fillRect(sx + 4, sy + TILE_SIZE / 2 - 1, TILE_SIZE - 8, 2);
        // White edge lines
        _ctx.fillStyle = 'rgba(255,255,255,0.5)';
        _ctx.fillRect(sx, sy + 3, TILE_SIZE, 1);
        _ctx.fillRect(sx, sy + TILE_SIZE - 4, TILE_SIZE, 1);
      } else if (isVert) {
        // Vertical road — dashed centre yellow line
        _ctx.fillStyle = '#f59e0b';
        if (r % 2 === 0) _ctx.fillRect(sx + TILE_SIZE / 2 - 1, sy + 4, 2, TILE_SIZE - 8);
        // White edge lines
        _ctx.fillStyle = 'rgba(255,255,255,0.5)';
        _ctx.fillRect(sx + 3, sy, 1, TILE_SIZE);
        _ctx.fillRect(sx + TILE_SIZE - 4, sy, 1, TILE_SIZE);
      } else {
        // Intersection — crosshatch / zebra hints
        _ctx.fillStyle = 'rgba(255,255,255,0.12)';
        _ctx.fillRect(sx + 4, sy + 4, TILE_SIZE - 8, TILE_SIZE - 8);
      }
    }
  }
}

function _drawTilesPass1() {
  if (!_tilemap) return;
  const startCol = Math.max(0, Math.floor(_camera.x / TILE_SIZE));
  const endCol   = Math.min(MAP_COLS - 1, Math.ceil((_camera.x + VIEW_W) / TILE_SIZE));
  const startRow = Math.max(0, Math.floor(_camera.y / TILE_SIZE));
  const endRow   = Math.min(MAP_ROWS - 1, Math.ceil((_camera.y + VIEW_H) / TILE_SIZE));

  const state = GameState.get();

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tile = _tilemap[r][c];
      const sx   = c * TILE_SIZE - _camera.x;
      const sy   = r * TILE_SIZE - _camera.y;

      switch (tile) {
        case TILE.ROAD:     _drawRoadTile(sx, sy);       break;
        case TILE.SIDEWALK: _drawSidewalkTile(sx, sy);   break;
        case TILE.GRASS:    _drawGrassTile(sx, sy, c, r); break;
        case TILE.TREE:     _drawTreeTile(sx, sy);        break;
        case TILE.LAMP:     _drawLampTile(sx, sy);        break;
        case TILE.BUILDING: _drawBuildingTile(sx, sy, c, r, state); break;
        case TILE.DOOR:     _drawDoorTile(sx, sy, c, r, state); break;
        default:
          _ctx.fillStyle = TILE_BASE[tile] ?? '#333';
          _ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
      }
    }
  }
}

function _drawBuildingLabels() {
  const state = GameState.get();
  _ctx.save();
  _ctx.textBaseline = 'middle';
  _ctx.textAlign = 'center';

  for (const [companyId, bp] of Object.entries(BUILDING_POSITIONS)) {
    const company = COMPANY_MAP[companyId];
    if (!company) continue;

    const bx = bp.col * TILE_SIZE - _camera.x;
    const by = bp.row * TILE_SIZE - _camera.y;
    const bw = bp.w * TILE_SIZE;
    const bh = bp.h * TILE_SIZE;
    if (bx + bw < 0 || bx > VIEW_W || by + bh < 0 || by > VIEW_H) continue;

    const cs   = state.companies[companyId];
    const done = cs?.status === 'completed';
    const lock = cs?.status === 'locked';

    const midX = bx + bw / 2;
    // Sign panel on the 2nd floor (inner row 1)
    const signY = by + TILE_SIZE + TILE_SIZE / 2;

    // Sign background
    const panelW = Math.min(bw - 12, 140);
    _ctx.fillStyle = 'rgba(0,0,0,0.72)';
    _ctx.fillRect(midX - panelW / 2, signY - 14, panelW, 28);

    // Border
    const r2 = parseInt((INDUSTRY_COLORS[company.industry] ?? '#1a3a5c').slice(1, 3), 16);
    const g2 = parseInt((INDUSTRY_COLORS[company.industry] ?? '#1a3a5c').slice(3, 5), 16);
    const b2 = parseInt((INDUSTRY_COLORS[company.industry] ?? '#1a3a5c').slice(5, 7), 16);
    _ctx.strokeStyle = `rgba(${Math.min(r2 + 80, 255)},${Math.min(g2 + 80, 255)},${Math.min(b2 + 80, 255)},0.8)`;
    _ctx.lineWidth = 1;
    _ctx.strokeRect(midX - panelW / 2, signY - 14, panelW, 28);

    // Company name
    _ctx.font = 'bold 11px "Space Grotesk", sans-serif';
    _ctx.fillStyle = lock ? '#666' : '#f0f4f8';
    _ctx.fillText(company.icon + '  ' + company.name, midX, signY - 2);

    // Status line
    const tierColors = { easy: '#22c55e', medium: '#f59e0b', hard: '#ef4444' };
    _ctx.font = '9px "Space Grotesk", sans-serif';
    _ctx.fillStyle = done ? '#22c55e' : lock ? '#555' : (tierColors[company.tier] ?? '#aaa');
    _ctx.fillText(
      done ? '✓ COMPLETE' : lock ? '🔒 LOCKED' : company.tier.toUpperCase(),
      midX, signY + 10,
    );
  }
  _ctx.restore();
}

// ── Enter tooltip ──────────────────────────────────────────────────────────
function _drawEnterTooltip() {
  if (!_doorProximity) return;
  const { doorX, doorY, companyId } = _doorProximity;
  const company = COMPANY_MAP[companyId];
  if (!company) return;

  const sx = doorX - _camera.x;
  const sy = doorY - _camera.y - TILE_SIZE - 18;

  _ctx.save();
  _ctx.font = 'bold 13px "Space Grotesk", sans-serif';
  _ctx.textAlign = 'center';
  _ctx.textBaseline = 'middle';

  const line1 = `Enter  ${company.name}`;
  const line2 = 'Press  E';
  const tw = Math.max(_ctx.measureText(line1).width, _ctx.measureText(line2).width) + 28;
  const th = 50;

  // Background panel
  _ctx.fillStyle = 'rgba(8,14,28,0.92)';
  _ctx.strokeStyle = '#3b82f6';
  _ctx.lineWidth = 1.5;
  _ctx.beginPath();
  _ctx.roundRect(sx - tw / 2, sy - th / 2, tw, th, 6);
  _ctx.fill();
  _ctx.stroke();

  // Arrow pointing down to door
  _ctx.fillStyle = '#3b82f6';
  _ctx.beginPath();
  _ctx.moveTo(sx,     sy + th / 2 + 8);
  _ctx.lineTo(sx - 7, sy + th / 2);
  _ctx.lineTo(sx + 7, sy + th / 2);
  _ctx.fill();

  _ctx.fillStyle = '#e2e8f0';
  _ctx.font = 'bold 12px "Space Grotesk", sans-serif';
  _ctx.fillText(line1, sx, sy - 9);

  _ctx.fillStyle = '#60a5fa';
  _ctx.font = 'bold 11px "Space Grotesk", sans-serif';
  _ctx.fillText(line2, sx, sy + 9);

  _ctx.restore();
}

// ── Minimap ─────────────────────────────────────────────────────────────────
function _drawMinimap() {
  const MM_W = 130, MM_H = 104, S = 3;
  const mx = VIEW_W - MM_W - 12, my = VIEW_H - MM_H - 12;
  const state = GameState.get();

  _ctx.save();
  _ctx.fillStyle = 'rgba(5,10,20,0.88)';
  _ctx.strokeStyle = '#3b82f6';
  _ctx.lineWidth = 1;
  _ctx.fillRect(mx, my, MM_W, MM_H);
  _ctx.strokeRect(mx, my, MM_W, MM_H);

  // Clip to minimap bounds
  _ctx.beginPath();
  _ctx.rect(mx, my, MM_W, MM_H);
  _ctx.clip();

  for (let r = 0; r < MAP_ROWS; r++) {
    for (let c = 0; c < MAP_COLS; c++) {
      const tile = _tilemap[r][c];
      if (tile === TILE.GRASS) continue;
      let color;
      if (tile === TILE.BUILDING || tile === TILE.DOOR) {
        const info = _buildingTileInfo.get(`${c},${r}`);
        if (info) {
          const co = COMPANY_MAP[info.companyId];
          color = co ? (INDUSTRY_COLORS[co.industry] ?? '#1a3a5c') : '#1a3a5c';
          const cs = state.companies[info.companyId];
          if (cs?.status === 'completed') color = '#166534';
        } else {
          color = '#1a3a5c';
        }
      } else if (tile === TILE.ROAD) {
        color = '#2a2a36';
      } else if (tile === TILE.SIDEWALK || tile === TILE.LAMP) {
        color = '#6a6050';
      } else if (tile === TILE.TREE) {
        color = '#2d5a1b';
      } else {
        continue;
      }
      _ctx.fillStyle = color;
      _ctx.fillRect(mx + c * S, my + r * S, S, S);
    }
  }

  // Player dot
  const px = mx + (_player.x / TILE_SIZE) * S;
  const py = my + (_player.y / TILE_SIZE) * S;
  _ctx.fillStyle = '#f59e0b';
  _ctx.beginPath();
  _ctx.arc(px, py, 2.5, 0, Math.PI * 2);
  _ctx.fill();

  // Label
  _ctx.fillStyle = 'rgba(148,163,184,0.7)';
  _ctx.font = '8px "Space Grotesk", sans-serif';
  _ctx.textAlign = 'right';
  _ctx.textBaseline = 'bottom';
  _ctx.fillText('MAP', mx + MM_W - 3, my + MM_H - 2);

  _ctx.restore();
}

// ── Main draw ──────────────────────────────────────────────────────────────
function _draw() {
  if (!_ctx) return;
  _ctx.fillStyle = '#0a0f1a';
  _ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  _drawTilesPass1();
  _drawRoadMarkings();
  _drawBuildingLabels();
  _drawPlayer();
  _drawEnterTooltip();
  _drawMinimap();
  _drawControls();
}

function _drawPlayer() {
  if (!_player) return;
  const { x: sx, y: sy } = _camera.worldToScreen(_player.x, _player.y);
  drawCharacter(_ctx, sx, sy, _player.facing, _player.frame, GameState.getAppearance());
}

function _drawControls() {
  _ctx.save();
  _ctx.font = '10px "Space Grotesk", sans-serif';
  _ctx.fillStyle = 'rgba(148,163,184,0.5)';
  _ctx.textAlign = 'left';
  _ctx.textBaseline = 'bottom';
  _ctx.fillText('WASD to move   •   E to enter building   •   C to customize character', 12, VIEW_H - 8);
  _ctx.restore();
}

// ── Exported character renderer (used by interior screen + customise screen) ─
export function drawCharacter(ctx, sx, sy, facing, frame, app = null) {
  // Accept a full appearance object { skin, hair, shirt, pants, accessory }
  // or null/undefined to use defaults.
  const skin      = app?.skin      ?? '#f4c68d';
  const shirt     = app?.shirt     ?? '#3b82f6';
  const pants     = app?.pants     ?? '#2d3a4a';
  const hair      = app?.hair      ?? '#4a3520';
  const accessory = app?.accessory ?? 'none';

  const S = 3;
  const ox = sx - 8 * S;
  const oy = sy - 14 * S;

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath();
  ctx.ellipse(sx, sy + 2, 8, 3, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs
  ctx.fillStyle = pants;
  const walkFrame = Math.floor(frame / 2) % 2;
  if (facing === 'down' || facing === 'up') {
    const lx = walkFrame === 0 ? -S : 0;
    const rx = walkFrame === 0 ? 0  : -S;
    ctx.fillRect(ox + 4 * S + lx, oy + 10 * S, 3 * S, 4 * S);
    ctx.fillRect(ox + 9 * S + rx, oy + 10 * S, 3 * S, 4 * S);
  } else {
    ctx.fillRect(ox + 5 * S, oy + 10 * S, 3 * S, 3 * S + (walkFrame ? S : 0));
    ctx.fillRect(ox + 8 * S, oy + 10 * S, 3 * S, 3 * S + (walkFrame ? 0 : S));
  }

  // Body / shirt
  ctx.fillStyle = shirt;
  ctx.fillRect(ox + 3 * S, oy + 6 * S, 10 * S, 5 * S);

  // Scarf (over top of shirt, at collar)
  if (accessory === 'scarf') {
    ctx.fillStyle = '#e05535';
    ctx.fillRect(ox + 3 * S, oy + 5 * S, 10 * S, 3);
    ctx.fillRect(ox + 4 * S, oy + 6 * S - 1, 8 * S, S + 2);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(ox + 5 * S, oy + 6 * S, 5 * S, 2);
    if (facing === 'down') {
      // hanging end
      ctx.fillStyle = '#e05535';
      ctx.fillRect(ox + 7 * S, oy + 7 * S, 2 * S, 3 * S);
    }
  }

  // Arms
  ctx.fillStyle = shirt;
  if (facing === 'left') {
    ctx.fillRect(ox + S, oy + 6 * S, 2 * S, 4 * S);
    ctx.fillStyle = skin;
    ctx.fillRect(ox + S, oy + 9 * S, 2 * S, S);
  } else if (facing === 'right') {
    ctx.fillRect(ox + 13 * S, oy + 6 * S, 2 * S, 4 * S);
    ctx.fillStyle = skin;
    ctx.fillRect(ox + 13 * S, oy + 9 * S, 2 * S, S);
  } else {
    ctx.fillRect(ox + S, oy + 6 * S, 2 * S, 3 * S);
    ctx.fillRect(ox + 13 * S, oy + 6 * S, 2 * S, 3 * S);
  }

  // Head
  ctx.fillStyle = skin;
  ctx.fillRect(ox + 4 * S, oy, 8 * S, 7 * S);

  // Eyes
  ctx.fillStyle = '#1a1a2e';
  if (facing === 'down') {
    ctx.fillRect(ox + 6 * S,  oy + 3 * S, S + 1, S + 1);
    ctx.fillRect(ox + 9 * S,  oy + 3 * S, S + 1, S + 1);
  } else if (facing === 'right') {
    ctx.fillRect(ox + 10 * S, oy + 3 * S, S + 1, S + 1);
  } else if (facing === 'left') {
    ctx.fillRect(ox + 5 * S,  oy + 3 * S, S + 1, S + 1);
  }

  // Glasses (over eyes, under hair)
  if (accessory === 'glasses') {
    const ey = oy + 3 * S - 1;
    ctx.fillStyle = '#111';
    if (facing === 'down' || facing === 'up') {
      ctx.fillRect(ox + 5 * S, ey, 3 * S, 3 * S);
      ctx.fillRect(ox + 9 * S, ey, 3 * S, 3 * S);
      ctx.fillStyle = 'rgba(0,40,120,0.45)';
      ctx.fillRect(ox + 5 * S + 1, ey + 1, 3 * S - 2, 3 * S - 2);
      ctx.fillRect(ox + 9 * S + 1, ey + 1, 3 * S - 2, 3 * S - 2);
      ctx.fillStyle = '#111';
      ctx.fillRect(ox + 8 * S, ey + S, S, 2); // bridge
    } else if (facing === 'right') {
      ctx.fillRect(ox + 9 * S, ey, 4 * S, 3 * S);
      ctx.fillStyle = 'rgba(0,40,120,0.45)';
      ctx.fillRect(ox + 9 * S + 1, ey + 1, 4 * S - 2, 3 * S - 2);
    } else if (facing === 'left') {
      ctx.fillRect(ox + 4 * S, ey, 4 * S, 3 * S);
      ctx.fillStyle = 'rgba(0,40,120,0.45)';
      ctx.fillRect(ox + 4 * S + 1, ey + 1, 4 * S - 2, 3 * S - 2);
    }
  }

  // Hair
  ctx.fillStyle = hair;
  ctx.fillRect(ox + 4 * S, oy, 8 * S, 2 * S);
  if (facing !== 'up') {
    ctx.fillRect(ox + 3 * S, oy, S, 3 * S);  // sideburn L
    ctx.fillRect(ox + 12 * S, oy, S, 3 * S); // sideburn R
  }

  // Hat (over hair)
  if (accessory === 'hat') {
    // Crown
    ctx.fillStyle = '#1a2030';
    ctx.fillRect(ox + 4 * S, oy - 4 * S, 8 * S, 4 * S);
    // Brim (wider)
    ctx.fillRect(ox + 2 * S, oy - 1, 12 * S, S + 2);
    // Band accent using shirt color
    ctx.fillStyle = shirt;
    ctx.fillRect(ox + 4 * S, oy - S, 8 * S, S);
    // Brim underline shadow
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(ox + 2 * S, oy + S + 1, 12 * S, 2);
  }
}

// ── Screen object ──────────────────────────────────────────────────────────
export const CityScreen = {
  onEnter() {
    ProgressionSystem.unlockCompanies();
    _tilemap = buildCityTilemap();
    _buildingTileInfo = _buildBuildingInfo();

    _camera = Object.create(Camera);
    _camera.x = 0; _camera.y = 0;

    const startX = _savedPos?.x ?? (19 * TILE_SIZE + TILE_SIZE / 2);
    const startY = _savedPos?.y ?? (10 * TILE_SIZE + TILE_SIZE / 2);
    _player = { x: startX, y: startY, facing: 'down', frame: 0, frameTimer: 0 };
    _time = 0;

    const el = document.getElementById('screen-city');
    const { canvas, ctx } = _createCanvas(el);
    _canvas = canvas;
    _ctx = ctx;

    _keys = {}; _justPressed = new Set(); _doorProximity = null;

    _keyDownHandler = (e) => {
      const k = e.key.toLowerCase();
      _keys[k] = true;
      _justPressed.add(k);
      if (['arrowleft','arrowright','arrowup','arrowdown',' '].includes(k)) e.preventDefault();
    };
    _keyUpHandler = (e) => { _keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', _keyDownHandler);
    window.addEventListener('keyup',   _keyUpHandler);

    GameLoop.start(_update, _draw);
  },

  onLeave() {
    if (_player) _savedPos = { x: _player.x, y: _player.y };
    GameLoop.stop();
    if (_keyDownHandler) { window.removeEventListener('keydown', _keyDownHandler); _keyDownHandler = null; }
    if (_keyUpHandler)   { window.removeEventListener('keyup',   _keyUpHandler);   _keyUpHandler = null; }
    _keys = {}; _justPressed = new Set();
  },
};
