const TYPEWRITER_SPEED = 22;

let _overlay = null;
let _onClose = null;
let _keyHandler = null;
let _pages = [];
let _choices = [];
let _pageIdx = 0;
let _typewriterTimer = null;
let _fullText = '';
let _displayedChars = 0;
let _typing = false;

function _removeOverlay() {
  if (_overlay) {
    _overlay.remove();
    _overlay = null;
  }
  if (_keyHandler) {
    document.removeEventListener('keydown', _keyHandler);
    _keyHandler = null;
  }
  if (_typewriterTimer) {
    clearInterval(_typewriterTimer);
    _typewriterTimer = null;
  }
}

function _advance() {
  if (_typing) {
    _skipTypewriter();
    return;
  }

  _pageIdx++;
  if (_pageIdx < _pages.length) {
    _showPage(_pageIdx);
  } else if (_choices.length > 0) {
    _showChoices();
  } else {
    _close(null);
  }
}

function _showPage(idx) {
  if (!_overlay) return;
  const textEl = _overlay.querySelector('.dialogue-text');
  const hintEl = _overlay.querySelector('.dialogue-hint');
  const choicesEl = _overlay.querySelector('.dialogue-choices');

  if (choicesEl) choicesEl.innerHTML = '';

  const isLast = idx === _pages.length - 1;
  const hint = _choices.length > 0 && isLast ? '' : (isLast ? 'Space / E to close' : 'Space / E to continue');
  if (hintEl) hintEl.textContent = hint;

  _startTypewriter(textEl, _pages[idx]);
}

function _startTypewriter(el, text) {
  if (_typewriterTimer) clearInterval(_typewriterTimer);
  _fullText = text;
  _displayedChars = 0;
  _typing = true;
  el.textContent = '';

  _typewriterTimer = setInterval(() => {
    _displayedChars = Math.min(_displayedChars + 1, _fullText.length);
    el.textContent = _fullText.slice(0, _displayedChars);
    if (_displayedChars >= _fullText.length) {
      clearInterval(_typewriterTimer);
      _typewriterTimer = null;
      _typing = false;
    }
  }, TYPEWRITER_SPEED);
}

function _skipTypewriter() {
  if (_typewriterTimer) {
    clearInterval(_typewriterTimer);
    _typewriterTimer = null;
  }
  _typing = false;
  const textEl = _overlay?.querySelector('.dialogue-text');
  if (textEl) textEl.textContent = _fullText;
}

function _showChoices() {
  if (!_overlay) return;
  const choicesEl = _overlay.querySelector('.dialogue-choices');
  const hintEl = _overlay.querySelector('.dialogue-hint');
  if (hintEl) hintEl.textContent = '';

  choicesEl.innerHTML = _choices.map((c, i) =>
    `<button class="dialogue-choice-btn" data-index="${i}">${c.label}</button>`
  ).join('');

  choicesEl.querySelectorAll('.dialogue-choice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = parseInt(btn.dataset.index);
      _close(_choices[idx].value);
    });
  });
}

function _close(value) {
  const cb = _onClose;
  _removeOverlay();
  cb?.(value);
}

export const DialogueBox = {
  open({ speaker, portrait, pages, choices = [], onClose }) {
    if (_overlay) _removeOverlay();

    _pages = pages;
    _choices = choices;
    _pageIdx = 0;
    _onClose = onClose;

    _overlay = document.createElement('div');
    _overlay.className = 'dialogue-overlay';
    _overlay.innerHTML = `
      <div class="dialogue-box">
        <div class="dialogue-header">
          <div class="dialogue-portrait">${portrait ?? ''}</div>
          <div class="dialogue-speaker">${speaker ?? ''}</div>
        </div>
        <div class="dialogue-text"></div>
        <div class="dialogue-choices"></div>
        <div class="dialogue-hint"></div>
      </div>
    `;

    document.getElementById('app')?.appendChild(_overlay);

    _keyHandler = (e) => {
      if (e.key === ' ' || e.key.toLowerCase() === 'e') {
        e.preventDefault();
        if (_choices.length > 0 && _pageIdx >= _pages.length) return;
        _advance();
      }
      if (e.key === 'Escape') {
        if (_choices.length === 0) _close(null);
      }
    };
    document.addEventListener('keydown', _keyHandler);

    _showPage(0);
  },

  close(value) {
    _close(value);
  },

  isOpen() {
    return _overlay !== null;
  },
};
