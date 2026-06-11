import { ScreenRouter } from '../engine/ScreenRouter.js';
import { GameState }   from '../engine/GameState.js';
import { SaveManager } from '../engine/SaveManager.js';
import { drawCharacter } from './CityScreen.js';

// ── Palette definitions ────────────────────────────────────────────────────
const SKIN_TONES = [
  '#f4c68d', '#e8a96a', '#c8804a', '#a06030', '#7a3e18', '#4a1e08',
];

const HAIR_COLORS = [
  '#4a3520', '#1a0a00', '#8b4513', '#d4a017', '#c0392b', '#707070', '#e8e8e8',
];

const SHIRT_COLORS = [
  '#3b82f6', '#ef4444', '#22c55e', '#f59e0b',
  '#8b5cf6', '#ec4899', '#14b8a6', '#f97316',
];

const PANTS_COLORS = [
  '#2d3a4a', '#1e3a5f', '#1f2937', '#374151', '#5a2d0c', '#0f172a',
];

const ACCESSORIES = [
  { id: 'none',    label: 'None'    },
  { id: 'glasses', label: 'Glasses' },
  { id: 'hat',     label: 'Hat'     },
  { id: 'scarf',   label: 'Scarf'   },
];

// ── Preview state ──────────────────────────────────────────────────────────
let _current   = {};
let _rafId     = null;
let _previewMs = 0;
let _prevTs    = null;
let _ctx2d     = null;

const FACINGS = ['down', 'right', 'up', 'left'];

function _stopPreview() {
  if (_rafId !== null) { cancelAnimationFrame(_rafId); _rafId = null; }
  _ctx2d = null;
}

function _startPreview() {
  const canvas = document.getElementById('customise-canvas');
  if (!canvas) return;
  _ctx2d = canvas.getContext('2d');
  _ctx2d.imageSmoothingEnabled = false;
  _prevTs = null;
  _rafId = requestAnimationFrame(_tick);
}

function _tick(ts) {
  if (!_ctx2d) return;
  if (_prevTs !== null) _previewMs += Math.min(ts - _prevTs, 50);
  _prevTs = ts;

  const W = 160, H = 240;
  _ctx2d.fillStyle = '#0d1220';
  _ctx2d.fillRect(0, 0, W, H);

  // Grid floor lines
  _ctx2d.fillStyle = 'rgba(59,130,246,0.08)';
  for (let y = 160; y < H; y += 16) _ctx2d.fillRect(0, y, W, 1);

  // Floor line
  _ctx2d.fillStyle = 'rgba(59,130,246,0.25)';
  _ctx2d.fillRect(20, 190, W - 40, 1);

  // Cycle through all four facings: 1.8 s each
  const facingIdx = Math.floor(_previewMs / 1800) % 4;
  const facing    = FACINGS[facingIdx];
  const walkFrame = Math.floor(_previewMs / 200) % 4;

  // Draw at 2× scale
  _ctx2d.save();
  _ctx2d.scale(2, 2);
  drawCharacter(_ctx2d, W / 4, 95, facing, walkFrame, _current);
  _ctx2d.restore();

  // Facing label
  const LABELS = { down: 'Front', right: 'Right', up: 'Back', left: 'Left' };
  _ctx2d.save();
  _ctx2d.font = '8px "Space Grotesk", monospace';
  _ctx2d.textAlign = 'center';
  _ctx2d.fillStyle = 'rgba(148,163,184,0.5)';
  _ctx2d.fillText(LABELS[facing], W / 2, 215);
  _ctx2d.restore();

  _rafId = requestAnimationFrame(_tick);
}

// ── Swatch helpers ─────────────────────────────────────────────────────────
function _buildSwatches(containerId, colors, currentVal, key) {
  const row = document.getElementById(containerId);
  if (!row) return;
  colors.forEach(color => {
    const btn = document.createElement('button');
    btn.className = 'swatch-btn' + (color === currentVal ? ' selected' : '');
    btn.style.background = color;
    btn.title = color;
    btn.addEventListener('click', () => {
      _current[key] = color;
      row.querySelectorAll('.swatch-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
    row.appendChild(btn);
  });
}

function _buildAccessoryBtns(containerId, items, currentVal) {
  const row = document.getElementById(containerId);
  if (!row) return;
  items.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'acc-btn' + (item.id === currentVal ? ' selected' : '');
    btn.textContent = item.label;
    btn.addEventListener('click', () => {
      _current.accessory = item.id;
      row.querySelectorAll('.acc-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
    });
    row.appendChild(btn);
  });
}

// ── Screen ─────────────────────────────────────────────────────────────────
export const CharacterCustomizationScreen = {
  _from: 'city',

  onEnter({ from = 'city' } = {}) {
    this._from = from;
    _current = { ...GameState.getAppearance() };
    _previewMs = 0;

    document.getElementById('screen-customise').innerHTML = `
      <div class="customise-bg">
        <div class="customise-panel">

          <div class="customise-header">
            <h2 class="customise-title">Customize Character</h2>
            <button class="customise-back-btn" id="btn-customise-back">← Back</button>
          </div>

          <div class="customise-body">

            <div class="customise-preview-col">
              <div class="customise-preview-frame">
                <canvas id="customise-canvas" width="160" height="240"
                  style="image-rendering:pixelated;display:block"></canvas>
              </div>
              <p class="customise-preview-hint">Auto-rotating preview</p>
            </div>

            <div class="customise-options-col">

              <div class="customise-section">
                <span class="customise-label">Skin Tone</span>
                <div class="swatch-row" id="sw-skin"></div>
              </div>

              <div class="customise-section">
                <span class="customise-label">Hair Color</span>
                <div class="swatch-row" id="sw-hair"></div>
              </div>

              <div class="customise-section">
                <span class="customise-label">Shirt Color</span>
                <div class="swatch-row" id="sw-shirt"></div>
              </div>

              <div class="customise-section">
                <span class="customise-label">Pants Color</span>
                <div class="swatch-row" id="sw-pants"></div>
              </div>

              <div class="customise-section">
                <span class="customise-label">Accessory</span>
                <div class="acc-row" id="sw-accessory"></div>
              </div>

            </div>
          </div>

          <div class="customise-footer">
            <button class="btn btn-primary btn-lg" id="btn-customise-save">
              Save &amp; Return
            </button>
          </div>

        </div>
      </div>
    `;

    _startPreview();
    _buildSwatches('sw-skin',   SKIN_TONES,   _current.skin,      'skin');
    _buildSwatches('sw-hair',   HAIR_COLORS,  _current.hair,      'hair');
    _buildSwatches('sw-shirt',  SHIRT_COLORS, _current.shirt,     'shirt');
    _buildSwatches('sw-pants',  PANTS_COLORS, _current.pants,     'pants');
    _buildAccessoryBtns('sw-accessory', ACCESSORIES, _current.accessory);

    document.getElementById('btn-customise-back').addEventListener('click', () => this._commit());
    document.getElementById('btn-customise-save').addEventListener('click', () => this._commit());
  },

  _commit() {
    GameState.update(s => {
      s.player.appearance = { ...s.player.appearance, ..._current };
    });
    SaveManager.save();
    ScreenRouter.go(this._from);
  },

  onLeave() {
    _stopPreview();
  },
};
