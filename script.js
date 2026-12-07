/* ==========================================================
   Calculator logic (plain JavaScript, no libraries, no eval)

   How it works:
   - currentInput  : the number being typed / shown (a string)
   - previousValue : the first number, saved when an operator is pressed
   - operator      : the chosen operator (+ - * / %) or null
   - resetNext     : true when the next digit should start a NEW number
   - hasError      : true after something like divide-by-zero
   ========================================================== */

// ---------- 1. Grab elements from the page ----------
const resultEl = document.getElementById("result");         // big number line
const expressionEl = document.getElementById("expression"); // small line above
const keys = document.querySelectorAll(".key");             // every button

// ---------- 2. Calculator state ----------
let currentInput = "0";
let previousValue = null;
let operator = null;
let resetNext = false;
let hasError = false;

const MAX_LENGTH = 12; // longest number the user can type

// Symbols used to show operators nicely on the screen
const symbols = { "+": "+", "-": "−", "*": "×", "/": "÷", "%": "%" };

// ---------- 3. Display helpers ----------

// Show the current number (and shrink the font if it is long)
function updateDisplay() {
  resultEl.innerText = currentInput;

  if (currentInput.length > 9) {
    resultEl.classList.add("is-long");
  } else {
    resultEl.classList.remove("is-long");
  }
}

// Show text on the small line above the number
function setExpression(text) {
  expressionEl.innerText = text;
}

// Show an error message and lock the calculator until the next key press
function showError(message) {
  hasError = true;
  currentInput = "Error";
  previousValue = null;
  operator = null;
  resetNext = true;
  setExpression(message);
  updateDisplay();
}

// ---------- 4. Maths helpers ----------

// Do one calculation. Returns null if the maths is not allowed.
function compute(a, b, op) {
  switch (op) {
    case "+":
      return a + b;
    case "-":
      return a - b;
    case "*":
      return a * b;
    case "/":
      if (b === 0) {
        return null; // cannot divide by zero
      }
      return a / b;
    case "%":
      if (b === 0) {
        return null; // modulo by zero is also not allowed
      }
      return a % b;
    default:
      return null;
  }
}

// Turn a number into a clean string.
// toFixed(10) removes floating point noise (0.1 + 0.2 -> 0.3, not 0.30000000000000004)
function formatNumber(value) {
  if (!isFinite(value)) {
    return null;
  }

  const rounded = parseFloat(value.toFixed(10));
  let text = String(rounded);

  // Very long numbers switch to scientific notation so they fit
  if (text.length > MAX_LENGTH) {
    text = rounded.toExponential(5);
  }
  return text;
}

// ---------- 5. Button actions ----------

// A digit key (0-9) was pressed
function appendNumber(digit) {
  if (hasError) {
    clearAll();
  }

  if (resetNext) {
    // Start a brand-new number
    currentInput = digit;
    resetNext = false;
  } else if (currentInput === "0") {
    // Replace the leading zero (so we never get "05")
    currentInput = digit;
  } else if (currentInput.length < MAX_LENGTH) {
    currentInput += digit;
  }
  updateDisplay();
}

// The "." key was pressed
function appendDecimal() {
  if (hasError) {
    clearAll();
  }

  if (resetNext) {
    currentInput = "0.";
    resetNext = false;
  } else if (!currentInput.includes(".")) {
    // Only one decimal point is allowed in a number
    currentInput += ".";
  }
  updateDisplay();
}

// An operator key (+ - × ÷ %) was pressed
function chooseOperator(op) {
  if (hasError) {
    return;
  }

  // If an operator is already waiting AND a second number was typed,
  // finish that calculation first (so 2 + 3 + 4 works as a chain).
  if (operator !== null && !resetNext) {
    const answer = compute(previousValue, parseFloat(currentInput), operator);
    const text = answer === null ? null : formatNumber(answer);

    if (text === null) {
      showError("Cannot divide by 0");
      return;
    }
    previousValue = parseFloat(text);
    currentInput = text;
    updateDisplay();
  } else {
    previousValue = parseFloat(currentInput);
  }

  operator = op;
  resetNext = true;
  setExpression(previousValue + " " + symbols[op]);
}

// The "=" key was pressed
function calculate() {
  if (hasError || operator === null) {
    return;
  }

  const secondValue = parseFloat(currentInput);
  const answer = compute(previousValue, secondValue, operator);
  const text = answer === null ? null : formatNumber(answer);

  if (text === null) {
    showError("Cannot divide by 0");
    return;
  }

  // Show the full sum on the small line, e.g. "8 × 2 ="
  setExpression(previousValue + " " + symbols[operator] + " " + secondValue + " =");

  currentInput = text;
  previousValue = null;
  operator = null;
  resetNext = true;
  updateDisplay();
}

// The "x²" key was pressed: square the number on screen
function squareNumber() {
  if (hasError) {
    return;
  }

  const value = parseFloat(currentInput);
  const text = formatNumber(value * value);

  if (text === null) {
    showError("Number too large");
    return;
  }

  // Keep the pending sum visible if there is one, e.g. "5 + sqr(3)"
  if (operator !== null) {
    setExpression(previousValue + " " + symbols[operator] + " sqr(" + value + ")");
  } else {
    setExpression("sqr(" + value + ")");
  }

  currentInput = text;
  resetNext = true;
  updateDisplay();
}

// The "AC" key: wipe everything
function clearAll() {
  currentInput = "0";
  previousValue = null;
  operator = null;
  resetNext = false;
  hasError = false;
  setExpression("");
  updateDisplay();
}

// The "DEL" key: remove the last typed digit
function deleteLast() {
  if (hasError) {
    clearAll();
    return;
  }
  if (resetNext) {
    return; // do not edit a finished result
  }

  if (currentInput.length > 1) {
    currentInput = currentInput.slice(0, -1);
  } else {
    currentInput = "0";
  }
  updateDisplay();
}

// ---------- 6. Mouse / touch clicks ----------

// Runs when ANY key is clicked. It reads the key's data- attributes
// to decide which function to call.
function handleKeyClick(event) {
  const key = event.currentTarget;

  if (key.dataset.number !== undefined) {
    appendNumber(key.dataset.number);
  } else if (key.dataset.operator !== undefined) {
    chooseOperator(key.dataset.operator);
  } else if (key.dataset.action === "decimal") {
    appendDecimal();
  } else if (key.dataset.action === "equals") {
    calculate();
  } else if (key.dataset.action === "square") {
    squareNumber();
  } else if (key.dataset.action === "clear") {
    clearAll();
  } else if (key.dataset.action === "delete") {
    deleteLast();
  }
}

// Loop through every key and attach the click listener
for (let i = 0; i < keys.length; i++) {
  keys[i].addEventListener("click", handleKeyClick);
}

// ---------- 7. Keyboard support (bonus) ----------
document.addEventListener("keydown", function (event) {
  const pressed = event.key;

  if (pressed.length === 1 && pressed >= "0" && pressed <= "9") {
    appendNumber(pressed);
  } else if (pressed === ".") {
    appendDecimal();
  } else if (pressed === "+" || pressed === "-" || pressed === "*" || pressed === "/" || pressed === "%") {
    event.preventDefault(); // stops "/" opening browser quick-find
    chooseOperator(pressed);
  } else if (pressed === "Enter" || pressed === "=") {
    event.preventDefault(); // stops Enter from re-clicking a focused button
    calculate();
  } else if (pressed === "Backspace") {
    deleteLast();
  } else if (pressed === "Escape") {
    clearAll();
  }
});

// Show the starting "0" when the page loads
updateDisplay();
