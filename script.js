/* Reference HTML elements for calculator display, buttons, theme controls, and history. */
const expressionDisplay = document.getElementById('expressionDisplay');
const resultDisplay = document.getElementById('resultDisplay');
const buttonGrid = document.getElementById('buttonGrid');
const historyToggle = document.getElementById('historyToggle');
const historyPanel = document.getElementById('historyPanel');
const historyList = document.getElementById('historyList');
const clearHistoryButton = document.getElementById('clearHistory');
const themeToggle = document.getElementById('themeToggle');
const colorSwitcher = document.getElementById('colorSwitcher');
const copyResultButton = document.getElementById('copyResultButton');
const clockDisplay = document.getElementById('clockDisplay');

const STORAGE_KEYS = {
  theme: 'smartCalcTheme',
  accent: 'smartCalcAccent',
  history: 'smartCalcHistory'
};

let expression = '';
let result = '0';
let lastAnswer = null;
let history = [];
let shouldResetAfterEqual = false;

/* Set the theme and persist the selection. */
function setTheme(darkMode) {
  document.body.classList.toggle('light', !darkMode);
  localStorage.setItem(STORAGE_KEYS.theme, darkMode ? 'dark' : 'light');
}

/* Set the accent color and highlight the selected color pill. */
function setAccent(color) {
  document.body.dataset.accent = color;
  localStorage.setItem(STORAGE_KEYS.accent, color);
  document.querySelectorAll('.color-pill').forEach((pill) => {
    pill.classList.toggle('active', pill.dataset.color === color);
  });
}

/* Update the digital clock every second. */
function updateClock() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, '0');
  const minutes = String(now.getMinutes()).padStart(2, '0');
  const seconds = String(now.getSeconds()).padStart(2, '0');
  clockDisplay.textContent = `${hours}:${minutes}:${seconds}`;
}

/* Convert calculator expression to a safe JavaScript expression and evaluate it. */
function safeEvaluate(expr) {
  const prepared = expr
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/√\(/g, 'Math.sqrt(');

  const validCharacters = /^[0-9+\-*/().\sMathqrt]+$/;
  if (!validCharacters.test(prepared)) {
    return 'Error';
  }

  const trimmed = prepared.trim();
  if (/[+\-*/]$/.test(trimmed) || /[+\-*/]{2,}/.test(trimmed)) {
    return 'Error';
  }

  try {
    const value = Function(`"use strict"; return (${trimmed})`)();
    if (typeof value !== 'number' || !Number.isFinite(value)) {
      return 'Error';
    }
    return String(parseFloat(value.toFixed(12)));
  } catch {
    return 'Error';
  }
}

/* Update displayed expression and result. */
function updateDisplays() {
  expressionDisplay.textContent = expression || '0';
  resultDisplay.textContent = result;
}

/* Reset the calculator state. */
function clearCalculator() {
  expression = '';
  result = '0';
  lastAnswer = null;
  shouldResetAfterEqual = false;
  updateDisplays();
}

/* Add a digit to the current expression. */
function appendDigit(digit) {
  if (shouldResetAfterEqual) {
    expression = '';
    shouldResetAfterEqual = false;
  }

  if (result === 'Error') {
    expression = digit;
    result = digit;
    updateDisplays();
    return;
  }

  expression += digit;
  result = expression;
  updateDisplays();
}

/* Add an operator to the expression, preventing repeated operators. */
function appendOperator(operator) {
  if (shouldResetAfterEqual && lastAnswer !== null) {
    expression = lastAnswer;
    shouldResetAfterEqual = false;
  }

  expression = expression.trim();
  expression = expression.replace(/[+\-×÷ ]+$/, '');
  if (!expression) return;

  const symbol = operator === 'add' ? ' +' : operator === 'subtract' ? ' −' : operator === 'multiply' ? ' ×' : ' ÷';
  expression += symbol;
  result = expression;
  updateDisplays();
}

/* Add a decimal point if the current number does not already contain one. */
function appendDecimal() {
  if (shouldResetAfterEqual) {
    expression = '0.';
    result = expression;
    shouldResetAfterEqual = false;
    updateDisplays();
    return;
  }

  if (result === 'Error') {
    expression = '0.';
    result = expression;
    updateDisplays();
    return;
  }

  const parts = expression.trim().split(/\s+/);
  const lastPart = parts[parts.length - 1] || '';
  if (lastPart.includes('.')) return;

  if (!lastPart || /[+\-×÷]$/.test(lastPart)) {
    expression += '0.';
  } else {
    expression += '.';
  }

  result = expression;
  updateDisplays();
}

/* Apply percentage to the last number in the expression. */
function applyPercentage() {
  expression = expression.trim();
  if (!expression || /[+\-×÷]$/.test(expression)) return;

  const match = expression.match(/(\d*\.?\d+)$/);
  if (!match) return;

  const value = parseFloat(match[1]);
  if (!Number.isFinite(value)) return;

  expression = expression.slice(0, -match[1].length) + String(value / 100);
  result = expression;
  updateDisplays();
}

/* Apply square root to the last number or current result. */
function applySqrt() {
  expression = expression.trim();
  if (!expression && lastAnswer !== null) {
    expression = `√(${lastAnswer})`;
  }

  const match = expression.match(/(\d*\.?\d+)$/);
  if (!match) {
    if (!expression) {
      expression = '√(0)';
    } else {
      return;
    }
  } else {
    expression = expression.slice(0, -match[1].length) + `√(${match[1]})`;
  }

  const finalResult = safeEvaluate(expression);
  result = finalResult;
  shouldResetAfterEqual = true;
  if (finalResult !== 'Error') {
    lastAnswer = finalResult;
    pushHistory(expression, finalResult);
  }
  updateDisplays();
}

/* Remove the last character from the expression. */
function removeLastCharacter() {
  if (!expression) return;

  expression = expression.slice(0, -1);
  expression = expression.replace(/[+\-×÷]$/, '');
  result = expression || '0';
  updateDisplays();
}

/* Evaluate the expression and add it to history if valid. */
function calculateResult() {
  expression = expression.trim();
  if (!expression) return;

  const finalResult = safeEvaluate(expression);
  result = finalResult;
  shouldResetAfterEqual = true;

  if (finalResult !== 'Error') {
    lastAnswer = finalResult;
    pushHistory(expression, finalResult);
  }

  expression = '';
  updateDisplays();
}

/* Save history entries and persist them to localStorage. */
function pushHistory(expressionText, resultText) {
  const entry = {
    expression: expressionText,
    result: resultText,
    timestamp: new Date().toISOString()
  };

  history.unshift(entry);
  history = history.slice(0, 20);
  localStorage.setItem(STORAGE_KEYS.history, JSON.stringify(history));
  renderHistory();
}

/* Render the history list in the side panel. */
function renderHistory() {
  historyList.innerHTML = '';
  if (!history.length) {
    historyList.innerHTML = '<li class="history-item"><p class="history-expression">No history yet</p></li>';
    return;
  }

  history.forEach((item) => {
    const li = document.createElement('li');
    li.className = 'history-item';
    li.innerHTML = `
      <p class="history-expression">${item.expression}</p>
      <p class="history-result">= ${item.result}</p>
    `;
    historyList.appendChild(li);
  });
}

/* Load saved theme, accent, and history from localStorage. */
function loadSettings() {
  const savedTheme = localStorage.getItem(STORAGE_KEYS.theme);
  const savedAccent = localStorage.getItem(STORAGE_KEYS.accent);
  const savedHistory = localStorage.getItem(STORAGE_KEYS.history);

  setTheme(savedTheme !== 'light');
  setAccent(savedAccent || 'blue');

  if (savedHistory) {
    try {
      history = JSON.parse(savedHistory) || [];
    } catch {
      history = [];
    }
  }

  renderHistory();
}

/* Play a subtle click sound for buttons and keyboard events. */
function playClickSound() {
  try {
    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    oscillator.type = 'sine';
    oscillator.frequency.setValueAtTime(620, audioCtx.currentTime);
    gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 0.05);
  } catch (error) {
    console.warn('Sound not supported in this browser', error);
  }
}

/* Flash the button visually when triggered. */
function flashButton(button) {
  button.classList.add('active');
  setTimeout(() => button.classList.remove('active'), 140);
}

/* Copy the current result to the clipboard. */
function copyResult() {
  const text = resultDisplay.textContent;
  if (!text || text === 'Error') return;

  navigator.clipboard.writeText(text).then(() => {
    copyResultButton.textContent = 'Copied';
    setTimeout(() => {
      copyResultButton.textContent = 'Copy Result';
    }, 1200);
  }).catch(() => {
    copyResultButton.textContent = 'Copy Failed';
    setTimeout(() => {
      copyResultButton.textContent = 'Copy Result';
    }, 1200);
  });
}

/* Toggle the history panel on mobile devices. */
function toggleHistoryPanel() {
  historyPanel.classList.toggle('open');
}

buttonGrid.addEventListener('click', (event) => {
  const button = event.target.closest('button');
  if (!button) return;

  playClickSound();
  flashButton(button);

  const action = button.dataset.action;
  const value = button.dataset.value;

  if (button.classList.contains('number')) {
    appendDigit(value);
    return;
  }

  switch (action) {
    case 'clear':
      clearCalculator();
      break;
    case 'backspace':
      removeLastCharacter();
      break;
    case 'percent':
      applyPercentage();
      break;
    case 'decimal':
      appendDecimal();
      break;
    case 'sqrt':
      applySqrt();
      break;
    case 'equals':
      calculateResult();
      break;
    case 'add':
    case 'subtract':
    case 'multiply':
    case 'divide':
      appendOperator(action);
      break;
  }
});

document.addEventListener('keydown', (event) => {
  const key = event.key;
  const validKeys = '0123456789+-*/.%';

  if (validKeys.includes(key) || ['Enter', 'Backspace', 'Escape'].includes(key)) {
    event.preventDefault();
    playClickSound();
  }

  const keyToAction = {
    'Enter': 'equals',
    '=': 'equals',
    'Backspace': 'backspace',
    'Escape': 'clear',
    '.': 'decimal',
    '%': 'percent',
    '+': 'add',
    '-': 'subtract',
    '*': 'multiply',
    '/': 'divide'
  };

  if (/[0-9]/.test(key)) {
    appendDigit(key);
    const button = buttonGrid.querySelector(`[data-value="${key}"]`);
    if (button) flashButton(button);
    return;
  }

  const action = keyToAction[key];
  if (!action) return;

  const button = buttonGrid.querySelector(`[data-action="${action}"]`);
  if (button) {
    flashButton(button);
    switch (action) {
      case 'clear': clearCalculator(); break;
      case 'backspace': removeLastCharacter(); break;
      case 'percent': applyPercentage(); break;
      case 'decimal': appendDecimal(); break;
      case 'equals': calculateResult(); break;
      case 'add': case 'subtract': case 'multiply': case 'divide': appendOperator(action); break;
    }
  }
});

historyToggle.addEventListener('click', () => {
  toggleHistoryPanel();
});

clearHistoryButton.addEventListener('click', () => {
  history = [];
  localStorage.removeItem(STORAGE_KEYS.history);
  renderHistory();
});

themeToggle.addEventListener('click', () => {
  const isDark = !document.body.classList.contains('light');
  setTheme(!isDark);
});

colorSwitcher.addEventListener('click', (event) => {
  const button = event.target.closest('.color-pill');
  if (!button) return;
  setAccent(button.dataset.color);
});

copyResultButton.addEventListener('click', () => {
  copyResult();
});

loadSettings();
clearCalculator();
updateClock();
setInterval(updateClock, 1000);


historyToggle.addEventListener('click', () => {
  historyPanel.classList.toggle('history-open');
  historyPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
});

clearHistoryButton.addEventListener('click', () => {
  history = [];
  localStorage.removeItem(STORAGE_KEYS.history);
  renderHistory();
});

themeToggle.addEventListener('click', () => {
  setTheme(!document.body.classList.contains('light'));
});

colorSwitcher.addEventListener('click', (event) => {
  const button = event.target.closest('.color-pill');
  if (!button) return;
  setAccent(button.dataset.color);
});

loadSettings();
clearCalculator();
