import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState } from '../engine/GameState.js';
import { GameLoop } from '../engine/GameLoop.js';
import { Camera } from '../engine/Camera.js';
import { ProgressionSystem } from '../systems/ProgressionSystem.js';
import { SaveManager } from '../engine/SaveManager.js';
import { showToast } from '../engine/Toast.js';
import { COMPANIES } from '../data/companies.js';
import { TASKS } from '../data/tasks.js';
import {
  INTERIOR_TILE, INTERIOR_COLS, INTERIOR_ROWS, INTERIOR_TILE_SIZE,
  INTERIOR_TEMPLATE, COMPANY_INTERIORS,
} from '../data/companyMaps.js';
import { NPC_DIALOGUE } from '../data/npcDialogue.js';
import { DialogueBox } from '../ui/DialogueBox.js';
import { drawCharacter } from './CityScreen.js';

// ── Constants ──────────────────────────────────────────────────────────────
const TS = INTERIOR_TILE_SIZE;
const PLAYER_SPEED = 3.0;
const INTERACT_DIST = TS * 1.5;

// NPC role display names
const NPC_NAMES = { manager: 'Manager', colleague: 'Colleague', hr: 'HR Officer' };
const NPC_EMOJIS = { colleague: '💬', hr: '📋' };

// Manager + HR appearances
const NPC_APPEARANCE = {
  manager: { shirt: '#374151', pants: '#1f2937', skin: '#f4c68d', hair: '#2a1a0a', tie: '#ef4444' },
  hr:      { shirt: '#0891b2', pants: '#0c4a6e', skin: '#f4c68d', hair: '#5a3a1a', tie: null },
};

// Three distinct colleague looks (cycled by index)
const COLLEAGUE_VARIANTS = [
  { shirt: '#16a34a', pants: '#1e3a5f', skin: '#fbbf24', hair: '#1a0a00', tie: null },  // green
  { shirt: '#7c3aed', pants: '#1e1b4b', skin: '#d4a574', hair: '#3d2516', tie: null },  // purple
  { shirt: '#c2410c', pants: '#27272a', skin: '#f4c68d', hair: '#111827', tie: null },  // orange
];

// Role → neon glow colour
const NPC_GLOW = { manager: [255,170,0], colleague: [0,238,102], hr: [0,255,204] };

// Interior tile colour palette
const TILE_COL = {
  [INTERIOR_TILE.FLOOR]:    null,   // drawn with pattern
  [INTERIOR_TILE.WALL]:     '#0d1220',
  [INTERIOR_TILE.DESK]:     null,   // drawn with detail
  [INTERIOR_TILE.PLANT]:    '#1a4a20',
  [INTERIOR_TILE.DOOR_OUT]: '#2a6aac',
  [INTERIOR_TILE.RUG]:      null,   // drawn with pattern
  [INTERIOR_TILE.MACHINE]:  null,   // drawn with detail
};

// ── Dynamic viewport ───────────────────────────────────────────────────────
let VIEW_W = 960;
let VIEW_H = 720;
let _renderScale = 1;

// ── Module state ───────────────────────────────────────────────────────────
let _companyId = null;
let _canvas = null;
let _ctx = null;
let _player = null;
let _npcs = [];
let _nearbyNpc = null;
let _keys = {};
let _justPressed = new Set();
let _keyDownHandler = null;
let _keyUpHandler = null;
let _cameraInst = null;
let _time = 0;
let _savedPlayerPos = null; // persists position when jumping to task screen
let _inputCooldown = 0;    // frames to ignore E after a dialogue closes
let _talkedNpcs = new Set(); // colleagues/HR that have already spoken this visit
let _dismissedManager = false; // true after player picks "Not right now" — blocks re-approach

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
  _renderScale = Math.min(VIEW_W / (INTERIOR_COLS * TS), VIEW_H / (INTERIOR_ROWS * TS));

  const dpr = window.devicePixelRatio || 1;
  c.width  = Math.round(VIEW_W * dpr);
  c.height = Math.round(VIEW_H * dpr);
  const ctx = c.getContext('2d');
  ctx.scale(dpr, dpr);
  ctx.imageSmoothingEnabled = false;
  return { canvas: c, ctx };
}

// ── Collision helpers ──────────────────────────────────────────────────────
function _tileAt(c, r) {
  if (r < 0 || r >= INTERIOR_ROWS || c < 0 || c >= INTERIOR_COLS) return INTERIOR_TILE.WALL;
  return INTERIOR_TEMPLATE[r][c];
}

function _isBlocking(tile) {
  return tile === INTERIOR_TILE.WALL || tile === INTERIOR_TILE.DESK || tile === INTERIOR_TILE.MACHINE;
}

function _resolveMove(nx, ny, halfW, halfH) {
  const corners = [
    [Math.floor((nx - halfW) / TS), Math.floor((ny - halfH) / TS)],
    [Math.floor((nx + halfW) / TS), Math.floor((ny - halfH) / TS)],
    [Math.floor((nx - halfW) / TS), Math.floor((ny + halfH) / TS)],
    [Math.floor((nx + halfW) / TS), Math.floor((ny + halfH) / TS)],
  ];
  return !corners.some(([tc, tr]) => _isBlocking(_tileAt(tc, tr)));
}

// ── Update ──────────────────────────────────────────────────────────────────
function _update(dt) {
  if (!_player || GameLoop.isPaused()) return;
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
  if (_resolveMove(nx, _player.y, halfW, halfH)) _player.x = nx;
  if (_resolveMove(_player.x, ny, halfW, halfH)) _player.y = ny;

  const mapW = INTERIOR_COLS * TS, mapH = INTERIOR_ROWS * TS;
  _player.x = Math.max(halfW, Math.min(_player.x, mapW - halfW));
  _player.y = Math.max(halfH, Math.min(_player.y, mapH - halfH));

  _cameraInst.follow(_player, mapW, mapH, VIEW_W / _renderScale, VIEW_H / _renderScale);

  // Exit door check (bottom wall tiles)
  const nearExit = _player.x > 9 * TS && _player.x < 11 * TS && _player.y > (INTERIOR_ROWS - 2.5) * TS;
  if (nearExit && _justPressed.has('e')) {
    _openExitDialogue();
    _justPressed.clear();
    return;
  }

  // NPC proximity
  _nearbyNpc = null;
  for (const npc of _npcs) {
    const wx = npc.tileX * TS + TS / 2;
    const wy = npc.tileY * TS + TS / 2;
    if (Math.hypot(_player.x - wx, _player.y - wy) < INTERACT_DIST) {
      _nearbyNpc = npc;
      break;
    }
  }

  if (_inputCooldown > 0) {
    _inputCooldown--;
  } else if (_justPressed.has('e') && _nearbyNpc) {
    _openDialogue(_nearbyNpc);
  }
  _justPressed.clear();
}

// ── Dialogue logic ──────────────────────────────────────────────────────────

// Always use this instead of GameLoop.resume() after a dialogue closes.
// Clears any stale 'E' keypress so the same keydown that dismissed the
// dialogue cannot immediately re-trigger an interaction.
function _resumeGame() {
  _justPressed.clear();
  _inputCooldown = 12; // ~200ms at 60fps
  GameLoop.resume();
}

function _openExitDialogue() {
  GameLoop.pause();
  DialogueBox.open({
    speaker: 'Exit', portrait: '🚪',
    pages: ['Head back outside to Career City?'],
    choices: [
      { label: 'Yes, leave', value: 'leave' },
      { label: 'Stay a bit longer', value: null },
    ],
    onClose: (val) => {
      if (val === 'leave') ScreenRouter.go('city');
      else _resumeGame();
    },
  });
}

function _openDialogue(npc) {
  GameLoop.pause();
  const company = COMPANIES.find(c => c.id === _companyId);
  const cs = GameState.getCompany(_companyId);
  const currentLevel = cs?.currentLevel ?? 1;
  const levelDef = company?.levels[currentLevel];
  const dialogue = NPC_DIALOGUE[_companyId];

  if (!dialogue) { _resumeGame(); return; }

  const portrait = npc.role === 'manager' ? (company?.managerEmoji ?? '👔') : NPC_EMOJIS[npc.role];
  const speaker  = npc.role === 'manager' ? (company?.managerName ?? 'Manager') : NPC_NAMES[npc.role];

  if (npc.role === 'colleague') {
    // Already spoken this visit — silently ignore
    if (_talkedNpcs.has(npc)) { _resumeGame(); return; }
    const lines = dialogue.colleague ?? ['Keep up the good work!'];
    DialogueBox.open({
      speaker, portrait,
      pages: [lines[Math.floor(Math.random() * lines.length)]],
      onClose: () => { _talkedNpcs.add(npc); _resumeGame(); },
    });
    return;
  }

  if (npc.role === 'hr') {
    // Already spoken this visit — silently ignore
    if (_talkedNpcs.has(npc)) { _resumeGame(); return; }
    const pages = typeof dialogue.hr === 'function'
      ? dialogue.hr(cs ?? {}, levelDef, currentLevel)
      : ['Check the HUD for your progress.'];
    DialogueBox.open({
      speaker, portrait, pages,
      onClose: () => { _talkedNpcs.add(npc); _resumeGame(); },
    });
    return;
  }

  // Manager — don't reopen if player already dismissed with "Not right now"
  if (_dismissedManager) { _resumeGame(); return; }
  _openManagerDialogue(company, cs, currentLevel, levelDef, dialogue, speaker, portrait);
}

function _isLevelComplete(cs, levelDef, level) {
  if (!cs || !levelDef) return false;
  const done = (cs.tasksCompleted ?? []).filter(id => id.includes(`-l${level}`)).length;
  return done >= levelDef.tasksRequired && (cs.reputation ?? 50) >= levelDef.reputationRequired;
}

function _openManagerDialogue(company, cs, currentLevel, levelDef, dialogue, speaker, portrait) {
  if (cs?.status === 'completed') {
    DialogueBox.open({
      speaker, portrait,
      pages: ["You've completed your internship here! Your certificate is in your Passport."],
      onClose: () => _resumeGame(),
    });
    return;
  }

  const levelComplete = _isLevelComplete(cs, levelDef, currentLevel);
  const allLevels     = Object.keys(company.levels).map(Number);
  const isLastLevel   = currentLevel >= Math.max(...allLevels);
  const isFirstVisit  = !cs || (cs.tasksCompleted ?? []).length === 0;

  if (levelComplete) {
    const pages = dialogue.manager.levelComplete?.[currentLevel] ?? ['Level complete! Ready to advance?'];
    const label = isLastLevel ? 'Claim Certificate 🏆' : `Advance to Level ${currentLevel + 1} →`;
    DialogueBox.open({
      speaker, portrait, pages,
      choices: [
        { label, value: 'advance' },
        { label: 'Not yet', value: null },
      ],
      onClose: (val) => _handleManagerChoice(val, currentLevel),
    });
    return;
  }

  const intro = isFirstVisit
    ? [...(dialogue.manager.greeting ?? ['Welcome!']), ...(dialogue.manager.levelIntros?.[currentLevel] ?? [])]
    : [...(dialogue.manager.returning ?? ['Welcome back!']), ...(dialogue.manager.levelIntros?.[currentLevel] ?? [])];

  const pending = TASKS.filter(t =>
    t.companyId === _companyId &&
    t.level === currentLevel &&
    !(cs?.tasksCompleted ?? []).includes(t.id)
  );

  if (pending.length === 0) {
    DialogueBox.open({
      speaker, portrait,
      pages: [...intro, ...(dialogue.manager.noTasksRepLow ?? ['Keep building your reputation.'])],
      onClose: () => _resumeGame(),
    });
    return;
  }

  const typeIcons = { multiChoice: '❓', slider: '🎚️', prioritization: '📝', writtenResponse: '✍️', timedQuiz: '⏱️' };
  const choices = [
    ...pending.map(t => ({
      label: `${typeIcons[t.type] ?? '📌'}  ${t.title}  (⚡ ${t.energyCost})`,
      value: { type: 'task', taskId: t.id },
    })),
    { label: 'Not right now', value: null },
  ];

  DialogueBox.open({
    speaker, portrait, pages: intro, choices,
    onClose: (val) => _handleManagerChoice(val, currentLevel),
  });
}

function _handleManagerChoice(val, currentLevel) {
  if (!val) { _dismissedManager = true; _resumeGame(); return; }
  if (val === 'advance') {
    ProgressionSystem.advanceLevel(_companyId);
    SaveManager.save();
    const updatedCs = GameState.getCompany(_companyId);
    if (updatedCs?.status === 'completed') {
      showToast('🏆 Internship complete! Certificate earned!', 'success');
      ScreenRouter.go('city');
    } else {
      showToast(`Level ${currentLevel} complete! Welcome to Level ${currentLevel + 1}!`, 'success');
      GameLoop.resume();
    }
    return;
  }
  if (val?.type === 'task') {
    // Save position so the player returns right here after the task
    if (_player) _savedPlayerPos = { x: _player.x, y: _player.y, facing: _player.facing, companyId: _companyId };
    ScreenRouter.go('task', { taskId: val.taskId, companyId: _companyId });
  }
}

// ── Drawing ─────────────────────────────────────────────────────────────────

function _drawFloorTile(sx, sy, c, r) {
  // Alternating warm/cool plank strips
  const plankCol = c % 3;
  const colors = ['#2a2230', '#241e2e', '#2e2434'];
  _ctx.fillStyle = colors[plankCol];
  _ctx.fillRect(sx, sy, TS, TS);
  // Plank grain lines
  _ctx.fillStyle = 'rgba(255,255,255,0.025)';
  _ctx.fillRect(sx, sy, 1, TS);
  _ctx.fillRect(sx, sy + TS - 1, TS, 1);
}

function _drawRug(sx, sy, c, r) {
  const company = COMPANIES.find(co => co.id === _companyId);
  const rugBase  = '#1a2540';
  const rugAccent = company ? _hexBright(INDUSTRY_COLORS_INTERIOR[company.industry] ?? '#1a3a5c', 0.6) : '#2a3a60';

  _ctx.fillStyle = rugBase;
  _ctx.fillRect(sx, sy, TS, TS);

  // Border stripe at rug edges (rows 4-9, cols 4-15)
  const isEdgeC = c === 4 || c === 15;
  const isEdgeR = r === 4 || r === 9;
  if (isEdgeC || isEdgeR) {
    _ctx.fillStyle = rugAccent;
    if (isEdgeC) _ctx.fillRect(sx + 6, sy, 4, TS);
    if (isEdgeR) _ctx.fillRect(sx, sy + 6, TS, 4);
  }
  // Grid lines
  _ctx.fillStyle = 'rgba(255,255,255,0.03)';
  _ctx.fillRect(sx, sy, TS, 1);
  _ctx.fillRect(sx, sy, 1, TS);
}

function _drawWall(sx, sy) {
  _ctx.fillStyle = '#0d1220';
  _ctx.fillRect(sx, sy, TS, TS);
  // Brick lines
  _ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let i = 0; i < 3; i++) {
    _ctx.fillRect(sx, sy + i * 16, TS, 1);
  }
  _ctx.fillStyle = 'rgba(255,255,255,0.025)';
  _ctx.fillRect(sx + TS / 2, sy, 1, TS);
  // Baseboard
  _ctx.fillStyle = 'rgba(255,255,255,0.06)';
  _ctx.fillRect(sx, sy + TS - 3, TS, 3);
}

function _drawDesk(sx, sy, c) {
  // Desk surface
  _ctx.fillStyle = '#3a4a6a';
  _ctx.fillRect(sx + 2, sy + 6, TS - 4, TS - 10);
  // Front panel (darker)
  _ctx.fillStyle = '#2a3550';
  _ctx.fillRect(sx + 2, sy + TS - 10, TS - 4, 8);
  // Desk top edge
  _ctx.fillStyle = '#4a5a7a';
  _ctx.fillRect(sx + 2, sy + 4, TS - 4, 4);

  // Monitor (on every other desk tile)
  if (c % 2 === 0) {
    // Monitor back
    _ctx.fillStyle = '#222';
    _ctx.fillRect(sx + 10, sy + 8, 24, 18);
    // Screen
    _ctx.fillStyle = '#1a9fff';
    _ctx.fillRect(sx + 12, sy + 10, 20, 14);
    // Screen glare
    _ctx.fillStyle = 'rgba(255,255,255,0.2)';
    _ctx.fillRect(sx + 13, sy + 11, 6, 3);
    // Stand
    _ctx.fillStyle = '#333';
    _ctx.fillRect(sx + 19, sy + 26, 6, 4);
    _ctx.fillRect(sx + 17, sy + 29, 10, 2);
    // Keyboard
    _ctx.fillStyle = '#555';
    _ctx.fillRect(sx + 10, sy + 32, 18, 6);
    _ctx.fillStyle = '#444';
    for (let ki = 0; ki < 5; ki++) _ctx.fillRect(sx + 11 + ki * 3, sy + 33, 2, 4);
  } else {
    // Papers/files on desk
    _ctx.fillStyle = '#e2d8b0';
    _ctx.fillRect(sx + 8, sy + 12, 20, 14);
    _ctx.fillStyle = '#c8b890';
    _ctx.fillRect(sx + 10, sy + 14, 16, 10);
    _ctx.fillStyle = '#444';
    for (let li = 0; li < 3; li++) _ctx.fillRect(sx + 11, sy + 16 + li * 3, 12, 1);
  }
}

function _drawPlant(sx, sy) {
  // Pot
  _ctx.fillStyle = '#8a5a2a';
  _ctx.fillRect(sx + 14, sy + 32, 20, 14);
  _ctx.fillStyle = '#7a4a1a';
  _ctx.fillRect(sx + 12, sy + 30, 24, 4);
  // Soil
  _ctx.fillStyle = '#3a2010';
  _ctx.fillRect(sx + 15, sy + 30, 18, 4);
  // Stem
  _ctx.fillStyle = '#2d5a1b';
  _ctx.fillRect(sx + 23, sy + 10, 4, 22);
  // Leaves (arching left and right)
  _ctx.fillStyle = '#3a7023';
  _ctx.fillRect(sx + 8, sy + 14, 16, 8);
  _ctx.fillRect(sx + 24, sy + 18, 14, 8);
  _ctx.fillStyle = '#4a8a2a';
  _ctx.fillRect(sx + 10, sy + 12, 12, 6);
  _ctx.fillRect(sx + 26, sy + 16, 10, 6);
}

function _drawDoorOut(sx, sy) {
  const pulse = 0.6 + 0.4 * Math.sin(_time * 0.003);
  // Glow
  _ctx.fillStyle = `rgba(42,106,172,${pulse * 0.4})`;
  _ctx.fillRect(sx - 4, sy - 4, TS + 8, TS + 8);
  // Door frame
  _ctx.fillStyle = '#3a7ad4';
  _ctx.fillRect(sx + 4, sy + 2, TS - 8, TS - 4);
  // Door panel
  _ctx.fillStyle = '#1a4a8c';
  _ctx.fillRect(sx + 6, sy + 4, TS - 12, TS - 10);
  // Glass strip
  _ctx.fillStyle = 'rgba(162,210,255,0.4)';
  _ctx.fillRect(sx + 14, sy + 6, 8, TS - 16);
  // Knob
  _ctx.fillStyle = '#ffd700';
  _ctx.beginPath();
  _ctx.arc(sx + 30, sy + TS / 2, 3, 0, Math.PI * 2);
  _ctx.fill();
  // "EXIT" text
  _ctx.save();
  _ctx.font = 'bold 8px "Space Grotesk", sans-serif';
  _ctx.textAlign = 'center';
  _ctx.textBaseline = 'top';
  _ctx.fillStyle = '#a3cfff';
  _ctx.fillText('EXIT', sx + TS / 2, sy + TS - 12);
  _ctx.restore();
}

function _drawMachine(sx, sy) {
  // Machine body
  _ctx.fillStyle = '#1e2c42';
  _ctx.fillRect(sx + 3, sy + 4, TS - 6, TS - 10);
  // Top lid / scanner plate
  _ctx.fillStyle = '#2a3855';
  _ctx.fillRect(sx + 3, sy + 4, TS - 6, 8);
  // Scanner glass strip
  _ctx.fillStyle = 'rgba(60,120,200,0.25)';
  _ctx.fillRect(sx + 6, sy + 5, TS - 12, 5);
  // Control panel strip
  _ctx.fillStyle = '#162030';
  _ctx.fillRect(sx + 5, sy + 14, TS - 10, 10);
  // LED lights
  _ctx.fillStyle = '#22c55e';
  _ctx.beginPath(); _ctx.arc(sx + 10, sy + 19, 2.5, 0, Math.PI * 2); _ctx.fill();
  _ctx.fillStyle = '#f59e0b';
  _ctx.beginPath(); _ctx.arc(sx + 17, sy + 19, 2.5, 0, Math.PI * 2); _ctx.fill();
  // Small display screen
  _ctx.fillStyle = '#041220';
  _ctx.fillRect(sx + 24, sy + 15, 14, 7);
  _ctx.fillStyle = '#0c5a8a';
  _ctx.fillRect(sx + 25, sy + 16, 12, 5);
  // Paper output slot
  _ctx.fillStyle = '#10182a';
  _ctx.fillRect(sx + 5, sy + 26, TS - 10, 4);
  // Paper visible in slot
  _ctx.fillStyle = '#dde4f0';
  _ctx.fillRect(sx + 7, sy + 27, TS - 14, 2);
  // Lower body / paper tray
  _ctx.fillStyle = '#18202e';
  _ctx.fillRect(sx + 3, sy + 32, TS - 6, TS - 40);
  // Tray slot gap
  _ctx.fillStyle = '#08101c';
  _ctx.fillRect(sx + 5, sy + 34, TS - 10, 2);
  // Bottom foot strip
  _ctx.fillStyle = '#0c1220';
  _ctx.fillRect(sx + 3, sy + TS - 7, TS - 6, 5);
}

// Industry colours for rug accent
const INDUSTRY_COLORS_INTERIOR = {
  tech:       '#1a3a5c',
  finance:    '#1a4a2e',
  marketing:  '#4a1a3a',
  consulting: '#4a2a1a',
};

function _hexBright(hex, factor) {
  const r = Math.min(255, parseInt(hex.slice(1, 3), 16) * (1 + factor)) | 0;
  const g = Math.min(255, parseInt(hex.slice(3, 5), 16) * (1 + factor)) | 0;
  const b = Math.min(255, parseInt(hex.slice(5, 7), 16) * (1 + factor)) | 0;
  return `rgb(${r},${g},${b})`;
}

function _drawTiles() {
  const camX = _cameraInst?.x ?? 0;
  const camY = _cameraInst?.y ?? 0;

  const startCol = Math.max(0, Math.floor(camX / TS));
  const endCol   = Math.min(INTERIOR_COLS - 1, Math.ceil((camX + VIEW_W / _renderScale) / TS));
  const startRow = Math.max(0, Math.floor(camY / TS));
  const endRow   = Math.min(INTERIOR_ROWS - 1, Math.ceil((camY + VIEW_H / _renderScale) / TS));

  for (let r = startRow; r <= endRow; r++) {
    for (let c = startCol; c <= endCol; c++) {
      const tile = INTERIOR_TEMPLATE[r][c];
      const sx   = c * TS - camX;
      const sy   = r * TS - camY;

      switch (tile) {
        case INTERIOR_TILE.FLOOR:    _drawFloorTile(sx, sy, c, r); break;
        case INTERIOR_TILE.RUG:      _drawRug(sx, sy, c, r);       break;
        case INTERIOR_TILE.WALL:     _drawWall(sx, sy);             break;
        case INTERIOR_TILE.DESK:     _drawDesk(sx, sy, c);          break;
        case INTERIOR_TILE.PLANT:    _drawPlant(sx, sy);            break;
        case INTERIOR_TILE.DOOR_OUT: _drawDoorOut(sx, sy);          break;
        case INTERIOR_TILE.MACHINE:  _drawMachine(sx, sy);          break;
        default:
          _ctx.fillStyle = '#1e2030';
          _ctx.fillRect(sx, sy, TS, TS);
      }
    }
  }
}

// ── NPC pixel-art character ─────────────────────────────────────────────────
// S=2.5 — 25% bigger than before so NPCs are easy to spot on the map
function _drawNPCCharacter(sx, sy, role, appearance) {
  const app = appearance ?? NPC_APPEARANCE[role] ?? NPC_APPEARANCE.manager;
  const S   = 2.5;
  const ox  = sx - 7 * S;
  const oy  = sy - 12 * S;

  // Ground shadow
  _ctx.fillStyle = 'rgba(0,0,0,0.4)';
  _ctx.beginPath();
  _ctx.ellipse(sx, sy + 2, 9, 4, 0, 0, Math.PI * 2);
  _ctx.fill();

  // Legs
  _ctx.fillStyle = app.pants;
  _ctx.fillRect(ox + 3 * S, oy + 8 * S, 2 * S, 4 * S);
  _ctx.fillRect(ox + 8 * S, oy + 8 * S, 2 * S, 4 * S);

  // Body / shirt
  _ctx.fillStyle = app.shirt;
  _ctx.fillRect(ox + 2 * S, oy + 4 * S, 9 * S, 4 * S);

  // Arms
  _ctx.fillStyle = app.shirt;
  _ctx.fillRect(ox,          oy + 5 * S, 2 * S, 3 * S);
  _ctx.fillRect(ox + 11 * S, oy + 5 * S, 2 * S, 3 * S);

  // Hands
  _ctx.fillStyle = app.skin;
  _ctx.fillRect(ox,          oy + 8 * S, 2 * S, S);
  _ctx.fillRect(ox + 11 * S, oy + 8 * S, 2 * S, S);

  // Tie (manager only)
  if (app.tie) {
    _ctx.fillStyle = app.tie;
    _ctx.fillRect(ox + 5 * S, oy + 4 * S, S, 4 * S);
    _ctx.fillRect(ox + 5 * S - 1, oy + 4 * S, S + 2, S);
  }

  // Clipboard (HR)
  if (role === 'hr') {
    _ctx.fillStyle = '#e2e8f0';
    _ctx.fillRect(ox + 11 * S, oy + 5 * S, 3 * S, 4 * S);
    _ctx.fillStyle = '#64748b';
    for (let li = 0; li < 3; li++) _ctx.fillRect(ox + 12 * S, oy + 6 * S + li * S, 2 * S, 1);
    _ctx.fillStyle = '#94a3b8';
    _ctx.fillRect(ox + 12 * S, oy + 5 * S, 2 * S, S);
  }

  // Head
  _ctx.fillStyle = app.skin;
  _ctx.fillRect(ox + 3 * S, oy, 7 * S, 5 * S);

  // Eyes
  _ctx.fillStyle = '#1a1a2e';
  _ctx.fillRect(ox + 4 * S, oy + 2 * S, S, S);
  _ctx.fillRect(ox + 8 * S, oy + 2 * S, S, S);

  // Smile
  _ctx.fillStyle = 'rgba(80,30,10,0.6)';
  _ctx.fillRect(ox + 5 * S, oy + 4 * S - 1, 4 * S, 1);

  // Hair
  _ctx.fillStyle = app.hair;
  _ctx.fillRect(ox + 3 * S, oy, 7 * S, S);
  _ctx.fillRect(ox + 3 * S, oy, S, 2 * S);
  _ctx.fillRect(ox + 9 * S, oy, S, 2 * S);
}

function _drawNPCs() {
  const camX = _cameraInst?.x ?? 0;
  const camY = _cameraInst?.y ?? 0;
  const cs = GameState.getCompany(_companyId);
  const company = COMPANIES.find(c => c.id === _companyId);
  const currentLevel = cs?.currentLevel ?? 1;
  const levelDef = company?.levels[currentLevel];

  for (let ni = 0; ni < _npcs.length; ni++) {
    const npc = _npcs[ni];
    const wx = npc.tileX * TS + TS / 2;
    const wy = npc.tileY * TS + TS / 2;
    const sx = wx - camX;
    const sy = wy - camY;

    const glowRGB = NPC_GLOW[npc.role] ?? NPC_GLOW.colleague;
    const roleColorHex = npc.role === 'manager' ? '#ffaa00' : npc.role === 'hr' ? '#00ffcc' : '#00ee66';

    // ── Ambient glow halo (always visible) ────────────────────────────────
    const glowPulse = 0.12 + 0.06 * Math.abs(Math.sin(_time * 0.0025 + ni * 1.3));
    _ctx.fillStyle = `rgba(${glowRGB[0]},${glowRGB[1]},${glowRGB[2]},${glowPulse})`;
    _ctx.beginPath();
    _ctx.arc(sx, sy - 8, 30, 0, Math.PI * 2);
    _ctx.fill();

    // ── Manager golden ring when level complete ────────────────────────────
    if (npc.role === 'manager' && _isLevelComplete(cs, levelDef, currentLevel)) {
      const pulse = 0.6 + 0.4 * Math.sin(_time * 0.003);
      _ctx.save();
      _ctx.fillStyle = `rgba(255,170,0,${pulse * 0.18})`;
      _ctx.beginPath(); _ctx.arc(sx, sy, 28, 0, Math.PI * 2); _ctx.fill();
      _ctx.strokeStyle = `rgba(255,170,0,${pulse})`;
      _ctx.lineWidth = 3;
      _ctx.beginPath(); _ctx.arc(sx, sy, 26, 0, Math.PI * 2); _ctx.stroke();
      _ctx.restore();
    }

    // ── Interaction ring when nearby ───────────────────────────────────────
    if (npc === _nearbyNpc && !GameLoop.isPaused()) {
      const pulse = 0.5 + 0.5 * Math.abs(Math.sin(_time * 0.005));
      _ctx.save();
      _ctx.strokeStyle = `rgba(${glowRGB[0]},${glowRGB[1]},${glowRGB[2]},${pulse})`;
      _ctx.lineWidth = 3;
      _ctx.setLineDash([5, 4]);
      _ctx.beginPath(); _ctx.arc(sx, sy, 28, 0, Math.PI * 2); _ctx.stroke();
      _ctx.setLineDash([]);
      _ctx.restore();
    }

    // ── Draw character (S=2.5) ────────────────────────────────────────────
    _drawNPCCharacter(sx, sy, npc.role, npc.appearance);

    // ── Name tag — pixel art style ─────────────────────────────────────────
    const name = npc.role === 'manager' ? (company?.managerName ?? 'Manager') : NPC_NAMES[npc.role];
    _ctx.save();
    _ctx.font = '8px "Press Start 2P"';
    _ctx.textAlign = 'center';
    const textW = _ctx.measureText(name).width;
    const tagW  = textW + 18;
    const tagH  = 16;
    const tagX  = sx - tagW / 2;
    const tagY  = sy - 46;

    // Hard pixel shadow
    _ctx.fillStyle = '#000';
    _ctx.fillRect(tagX + 3, tagY + 3, tagW, tagH);
    // Colored tag background
    _ctx.fillStyle = roleColorHex;
    _ctx.fillRect(tagX, tagY, tagW, tagH);
    // Dark inner top stripe for depth
    _ctx.fillStyle = 'rgba(0,0,0,0.35)';
    _ctx.fillRect(tagX, tagY, tagW, 5);
    // Name text (black on colored bg)
    _ctx.fillStyle = '#000';
    _ctx.textBaseline = 'middle';
    _ctx.fillText(name, sx, tagY + tagH / 2 + 1);
    _ctx.restore();

    // ── Bobbing indicator above name tag ──────────────────────────────────
    const bobY = tagY - 6 - 4 * Math.abs(Math.sin(_time * 0.003 + ni * 1.8));
    _ctx.save();
    _ctx.font = '11px sans-serif';
    _ctx.textAlign = 'center';
    _ctx.textBaseline = 'bottom';
    // Role icon: manager gets briefcase, HR gets clipboard, colleagues get chat bubble
    const icon = npc.role === 'manager' ? '💼' : npc.role === 'hr' ? '📋' : '💬';
    _ctx.globalAlpha = 0.9;
    _ctx.fillText(icon, sx, bobY);
    _ctx.restore();
  }
}

function _drawNearbyPrompt() {
  if (!_nearbyNpc || GameLoop.isPaused()) return;
  const camX = _cameraInst?.x ?? 0;
  const camY = _cameraInst?.y ?? 0;
  const wx = _nearbyNpc.tileX * TS + TS / 2;
  const wy = _nearbyNpc.tileY * TS + TS / 2 - TS - 6;
  const sx = wx - camX;
  const sy = wy - camY;

  _ctx.save();
  _ctx.font = '7px "Press Start 2P"';
  _ctx.textAlign = 'center';
  _ctx.textBaseline = 'middle';
  const label = '[E]  TALK';
  const tw = _ctx.measureText(label).width + 20;
  const th = 22;
  // Pixel shadow
  _ctx.fillStyle = '#000';
  _ctx.fillRect(sx - tw / 2 + 3, sy - th / 2 + 3, tw, th);
  // Background
  _ctx.fillStyle = 'rgba(0,170,255,0.92)';
  _ctx.fillRect(sx - tw / 2, sy - th / 2, tw, th);
  // Top dark stripe
  _ctx.fillStyle = 'rgba(0,0,0,0.3)';
  _ctx.fillRect(sx - tw / 2, sy - th / 2, tw, 5);
  // Text
  _ctx.fillStyle = '#000';
  _ctx.fillText(label, sx, sy + 1);
  _ctx.restore();
}

function _drawExitPrompt() {
  if (GameLoop.isPaused()) return;
  if (!_player) return;
  const nearExit = _player.x > 9 * TS && _player.x < 11 * TS && _player.y > (INTERIOR_ROWS - 2.5) * TS;
  if (!nearExit) return;

  _ctx.save();
  _ctx.font = '7px "Press Start 2P"';
  _ctx.textAlign = 'center';
  _ctx.textBaseline = 'middle';
  const label = '[E]  EXIT BUILDING';
  const tw = _ctx.measureText(label).width + 22;
  const th = 24;
  const bx = VIEW_W / 2;
  const by = VIEW_H - 44;
  // Pixel shadow
  _ctx.fillStyle = '#000';
  _ctx.fillRect(bx - tw / 2 + 3, by - th / 2 + 3, tw, th);
  // Background
  _ctx.fillStyle = 'rgba(0,170,255,0.92)';
  _ctx.fillRect(bx - tw / 2, by - th / 2, tw, th);
  _ctx.fillStyle = 'rgba(0,0,0,0.3)';
  _ctx.fillRect(bx - tw / 2, by - th / 2, tw, 5);
  _ctx.fillStyle = '#000';
  _ctx.fillText(label, bx, by + 1);
  _ctx.restore();
}

function _drawCompanyHeader() {
  const company = COMPANIES.find(c => c.id === _companyId);
  if (!company) return;
  const cs = GameState.getCompany(_companyId);
  const currentLevel = cs?.currentLevel ?? 1;
  const levelDef = company.levels[currentLevel];

  _ctx.save();
  _ctx.fillStyle = 'rgba(8,14,28,0.85)';
  _ctx.fillRect(0, 0, VIEW_W, 36);
  _ctx.fillStyle = 'rgba(59,130,246,0.3)';
  _ctx.fillRect(0, 34, VIEW_W, 2);

  _ctx.font = '8px "Press Start 2P"';
  _ctx.textBaseline = 'middle';
  _ctx.textAlign = 'left';
  _ctx.fillStyle = '#0af';
  _ctx.fillText(`${company.icon}  ${company.name}`, 16, 18);

  _ctx.textAlign = 'right';
  _ctx.fillStyle = '#446688';
  _ctx.font = '6px "Press Start 2P"';
  _ctx.fillText(`LVL ${currentLevel}: ${levelDef?.label ?? ''}   WASD=MOVE  E=TALK`, VIEW_W - 16, 18);
  _ctx.restore();
}

function _draw() {
  if (!_ctx) return;
  _ctx.fillStyle = '#0d1220';
  _ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const ox = (VIEW_W - INTERIOR_COLS * TS * _renderScale) / 2;
  const oy = (VIEW_H - INTERIOR_ROWS * TS * _renderScale) / 2;
  _ctx.save();
  _ctx.translate(ox, oy);
  _ctx.scale(_renderScale, _renderScale);
  _drawTiles();
  _drawNPCs();
  if (_player) {
    const { x: psx, y: psy } = _cameraInst.worldToScreen(_player.x, _player.y);
    drawCharacter(_ctx, psx, psy, _player.facing, _player.frame, GameState.getAppearance());
  }
  _drawNearbyPrompt();
  _ctx.restore();
  _drawExitPrompt();
  _drawCompanyHeader();
}

// ── Forced intro on first visit ────────────────────────────────────────────
function _openForcedIntro() {
  GameLoop.pause();
  const company = COMPANIES.find(c => c.id === _companyId);
  const dialogue = NPC_DIALOGUE[_companyId];
  const portrait = company?.managerEmoji ?? '👔';
  const speaker  = company?.managerName ?? 'Manager';
  const pages = [
    ...(dialogue?.manager?.greeting ?? ['Welcome to your internship!']),
    ...(dialogue?.manager?.levelIntros?.[1] ?? []),
  ];
  DialogueBox.open({
    speaker, portrait, pages,
    choices: [{ label: "Let's get started!", value: 'ok' }],
    onClose: () => {
      GameState.update(s => { s.companies[_companyId].hasSeenIntro = true; });
      SaveManager.save();
      GameLoop.resume();
    },
  });
}

// ── Screen object ──────────────────────────────────────────────────────────
export const CompanyInteriorScreen = {
  onEnter({ companyId, fromTask = false }) {
    _companyId = companyId;
    _time = 0;

    GameState.initCompany(companyId);
    GameState.update(s => {
      if (s.companies[companyId]?.status === 'available') {
        s.companies[companyId].status = 'active';
      }
    });
    ProgressionSystem.unlockCompanies();

    const interiorDef = COMPANY_INTERIORS[companyId] ?? COMPANY_INTERIORS['pixel-studios'];
    const colleagues = (interiorDef.colleagues ?? [interiorDef.colleague]).filter(Boolean);
    _npcs = [
      { role: 'manager',   appearance: NPC_APPEARANCE.manager, tileX: interiorDef.manager.x, tileY: interiorDef.manager.y },
      ...colleagues.map((c, i) => ({
        role: 'colleague',
        appearance: COLLEAGUE_VARIANTS[i % COLLEAGUE_VARIANTS.length],
        tileX: c.x,
        tileY: c.y,
      })),
      { role: 'hr', appearance: NPC_APPEARANCE.hr, tileX: interiorDef.hr.x, tileY: interiorDef.hr.y },
    ];

    const el = document.getElementById('screen-company-interior');
    const { canvas, ctx } = _createCanvas(el);
    _canvas = canvas; _ctx = ctx;

    // Restore position from before the task, otherwise default spawn near exit
    const hasSavedPos = fromTask && _savedPlayerPos?.companyId === companyId;
    const spawnX   = hasSavedPos ? _savedPlayerPos.x       : 10 * TS + TS / 2;
    const spawnY   = hasSavedPos ? _savedPlayerPos.y       : (INTERIOR_ROWS - 3) * TS;
    const spawnDir = hasSavedPos ? _savedPlayerPos.facing  : 'up';
    _player = { x: spawnX, y: spawnY, facing: spawnDir, frame: 0, frameTimer: 0 };

    _cameraInst = Object.create(Camera);
    _cameraInst.x = 0; _cameraInst.y = 0;
    _cameraInst.follow(_player, INTERIOR_COLS * TS, INTERIOR_ROWS * TS, VIEW_W / _renderScale, VIEW_H / _renderScale);

    _keys = {}; _justPressed = new Set(); _nearbyNpc = null;
    _talkedNpcs = new Set(); _inputCooldown = 0; _dismissedManager = false;

    _keyDownHandler = (e) => {
      const k = e.key.toLowerCase();
      _keys[k] = true;
      _justPressed.add(k);
      if (['arrowleft','arrowright','arrowup','arrowdown'].includes(k)) e.preventDefault();
    };
    _keyUpHandler = (e) => { _keys[e.key.toLowerCase()] = false; };
    window.addEventListener('keydown', _keyDownHandler);
    window.addEventListener('keyup',   _keyUpHandler);

    GameLoop.start(_update, _draw);
    if (!GameState.getCompany(companyId).hasSeenIntro) {
      _openForcedIntro();
    } else if (fromTask) {
      // Returning from a task — reopen manager dialogue so player can pick next task or leave
      _dismissedManager = false;
      const manager = _npcs.find(n => n.role === 'manager');
      if (manager) _openDialogue(manager);
    }
  },

  onLeave() {
    GameLoop.stop();
    if (_keyDownHandler) { window.removeEventListener('keydown', _keyDownHandler); _keyDownHandler = null; }
    if (_keyUpHandler)   { window.removeEventListener('keyup',   _keyUpHandler);   _keyUpHandler = null; }
    _keys = {}; _justPressed = new Set(); _nearbyNpc = null;
  },
};
