// --- Calculator logic (no eval) ---
// State machine similar to a pocket calculator
const state = {
  a: '0',          // first operand as string
  b: null,         // second operand as string or null
  op: null,        // current operator: '+', '-', '*', '/'
  overwrite: true, // whether next digit replaces the screen
  justEvaluated: false
};

const outputEl = document.getElementById('output');
const historyEl = document.getElementById('history');

function updateScreen() {
  const value = currentInput();
  outputEl.textContent = formatNumber(value);
  historyEl.textContent = buildHistory();
}

function currentInput() { return state.op && state.b !== null ? state.b : state.a; }
function setCurrentInput(val) { if (state.op && state.b !== null) { state.b = val; } else { state.a = val; } }

function buildHistory() {
  const a = prettify(state.a);
  const b = state.b !== null ? prettify(state.b) : '';
  const op = state.op ? ' ' + symbolFor(state.op) + ' ' : '';
  return state.op ? `${a}${op}${b}` : '';
}

function symbolFor(op) { return ({ '+': '+', '-': '−', '*': '×', '/': '÷' })[op] || op; }

function formatNumber(str) {
  // Keep trailing decimal without digits (e.g., "12.")
  if (str.endsWith('.') && str.split('.').length === 2) return prettify(str.slice(0, -1)) + '.';
  return prettify(str);
}

function prettify(str) {
  const [intPart, decPart] = str.split('.');
  const withCommas = Number(intPart).toLocaleString('en-US');
  return decPart !== undefined ? `${withCommas}.${decPart}` : withCommas;
}

function inputDigit(d) {
  const cur = currentInput();
  if (state.overwrite || cur === '0') {
    setCurrentInput(d);
    state.overwrite = false;
  } else {
    if (cur.length < 15) setCurrentInput(cur + d);
  }
  state.justEvaluated = false;
  updateScreen();
}

function inputDecimal() {
  let cur = currentInput();
  if (state.overwrite) {
    setCurrentInput('0.');
    state.overwrite = false;
  } else if (!cur.includes('.')) {
    setCurrentInput(cur + '.');
  }
  updateScreen();
}

function toggleSign() {
  const cur = currentInput();
  if (cur === '0') return;
  if (cur.startsWith('-')) setCurrentInput(cur.slice(1));
  else setCurrentInput('-' + cur);
  updateScreen();
}

function backspace() {
  const cur = currentInput();
  if (state.overwrite) return;
  if (cur.length <= 1 || (cur.length === 2 && cur.startsWith('-'))) {
    setCurrentInput('0');
    state.overwrite = true;
  } else {
    setCurrentInput(cur.slice(0, -1));
  }
  updateScreen();
}

function clearAll() {
  state.a = '0'; state.b = null; state.op = null; state.overwrite = true; state.justEvaluated = false;
  updateScreen();
}

/* ---------------------------
   Math helpers + operate()
---------------------------- */
function add(a, b) { return a + b; }
function subtract(a, b) { return a - b; }
function multiply(a, b) { return a * b; }
function divide(a, b) { return a / b; }

function operate(operator, a, b) {
  switch (operator) {
    case '+': return add(a, b);
    case '-': return subtract(a, b);
    case '*': return multiply(a, b);
    case '/': return divide(a, b);
    default:  return null;
  }
}

function chooseOperator(op) {
  if (state.op && state.b !== null && !state.overwrite) {
    // Chain operations: compute previous first
    equals();
  }
  state.op = op;
  if (state.b === null) state.b = '0';
  state.overwrite = true;
  state.justEvaluated = false;
  updateScreen();
}

function equals() {
  if (!state.op) return;

  const a = parseFloat(state.a);
  const b = parseFloat(state.b ?? state.a);

  // 🚫 Handle divide-by-zero with snark
  if (state.op === '/' && b === 0) {
    const messages = [
      "Nice try. You can’t divide by zero 😏",
      "Zero division? Bold move, friend.",
      "You just broke math. Congrats 🎉",
      "Infinity isn’t a number here 🤓",
      "Nope. Dividing by zero destroys the universe 🌌"
    ];
    const snark = messages[Math.floor(Math.random() * messages.length)];

    outputEl.textContent = snark;
    historyEl.textContent = '';
    state.a = '0';
    state.b = null;
    state.op = null;
    state.overwrite = true;
    state.justEvaluated = true;
    return;
  }

  let res = operate(state.op, a, b);
  if (res === null || Number.isNaN(res) || !Number.isFinite(res)) {
    outputEl.textContent = 'Error';
    historyEl.textContent = '';
    state.overwrite = true;
    return;
  }

  res = roundAccurately(res, 12);

  state.a = String(res);
  state.b = null;
  state.op = null;
  state.overwrite = true;
  state.justEvaluated = true;
  updateScreen();
}


function roundAccurately(num, places) {
  return Number(Math.round(Number(num + 'e' + places)) + 'e-' + places);
}

// --- Wiring: click & keyboard ---
document.querySelector('.keys').addEventListener('click', (e) => {
  const btn = e.target.closest('button.key');
  if (!btn) return;

  if (btn.dataset.digit) return inputDigit(btn.dataset.digit);
  if (btn.dataset.decimal !== undefined) return inputDecimal();
  if (btn.dataset.op) return chooseOperator(btn.dataset.op);

  const act = btn.dataset.action;
  if (act === 'equals') return equals();
  if (act === 'clear') return clearAll();
  if (act === 'backspace') return backspace();
  if (act === 'sign') return toggleSign();
});

window.addEventListener('keydown', (e) => {
  const { key } = e;
  if (/^\d$/.test(key)) return inputDigit(key);
  if (key === '.') return inputDecimal();
  if (['+', '-', '*', '/'].includes(key)) return chooseOperator(key);
  if (key === 'Enter' || key === '=') return equals();
  if (key === 'Backspace') return backspace();
  if (key.toLowerCase() === 'c') return clearAll();
});

// Initial render
updateScreen();
