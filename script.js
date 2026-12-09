const STORAGE_KEY = "calc-but-better-state";
const display = document.querySelector("#calculator-display");
const calculatorHelp = document.querySelector("#calculator-help");
const chatMessages = document.querySelector("#chat-messages");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const clearChatButton = document.querySelector("#clear-chat-button");
const explainButton = document.querySelector("#explain-button");
const backgroundSelect = document.querySelector("#background-select");
const themeColorMeta = document.querySelector('meta[name="theme-color"]');
const MAX_MESSAGES = 100;
const WELCOME_MESSAGE = "Hey! Send me a calculation or ask about a math idea, and we'll figure it out together.";
const CALCULATOR_HELP = "Use symbols or words like plus, times, divided by, and squared.";
const BACKGROUND_THEMES = {
  red: {
    background: "#813e3f",
    highlight: "rgba(255, 176, 150, 0.2)",
    foreground: "#fff8f1",
    muted: "#f1ddd5",
    brand: "#a85052",
    themeColor: "#813e3f"
  },
  orange: {
    background: "#8a4c2b",
    highlight: "rgba(255, 194, 130, 0.2)",
    foreground: "#fff8ed",
    muted: "#f3dec7",
    brand: "#ae6a38",
    themeColor: "#8a4c2b"
  },
  yellow: {
    background: "#d9c56e",
    highlight: "rgba(255, 247, 185, 0.38)",
    foreground: "#3d351e",
    muted: "#4f451f",
    brand: "#927c37",
    themeColor: "#d9c56e"
  },
  green: {
    background: "#244c3c",
    highlight: "rgba(157, 190, 143, 0.28)",
    foreground: "#f5f8ee",
    muted: "#d2e0d1",
    brand: "#4f8a63",
    themeColor: "#244c3c"
  },
  blue: {
    background: "#315c78",
    highlight: "rgba(145, 190, 218, 0.24)",
    foreground: "#f4f8fa",
    muted: "#d4e5ef",
    brand: "#4b7f9e",
    themeColor: "#315c78"
  },
  indigo: {
    background: "#45456f",
    highlight: "rgba(177, 174, 226, 0.24)",
    foreground: "#f7f6fc",
    muted: "#dddeee",
    brand: "#696aa0",
    themeColor: "#45456f"
  },
  violet: {
    background: "#65467a",
    highlight: "rgba(204, 165, 221, 0.24)",
    foreground: "#fbf6fc",
    muted: "#eadcf0",
    brand: "#875ca0",
    themeColor: "#65467a"
  },
  black: {
    background: "#252a27",
    highlight: "rgba(161, 181, 164, 0.2)",
    foreground: "#f2f5f1",
    muted: "#dce5de",
    brand: "#4f6859",
    themeColor: "#252a27"
  },
  gold: {
    background: "radial-gradient(circle at 18% 34%, rgba(255, 239, 176, 0.9) 0 1px, transparent 2px), radial-gradient(circle at 76% 22%, rgba(255, 239, 176, 0.75) 0 1px, transparent 2px), radial-gradient(circle at 87% 73%, rgba(255, 239, 176, 0.8) 0 1px, transparent 2px), linear-gradient(120deg, #73591f, #886b2b 28%, #775d23 55%, #8a6d2d 78%, #72581f)",
    highlight: "rgba(243, 212, 128, 0.22)",
    foreground: "#fffefa",
    muted: "#fffefa",
    brand: "#b08a38",
    themeColor: "#8d702e"
  },
  silver: {
    background: "radial-gradient(circle at 18% 34%, rgba(255, 255, 255, 0.95) 0 1px, transparent 2px), radial-gradient(circle at 76% 22%, rgba(255, 255, 255, 0.85) 0 1px, transparent 2px), radial-gradient(circle at 87% 73%, rgba(255, 255, 255, 0.9) 0 1px, transparent 2px), linear-gradient(120deg, #aeb8b3, #d0d6d2 28%, #b6bfba 55%, #d2d8d4 78%, #aeb8b3)",
    highlight: "rgba(255, 255, 255, 0.5)",
    foreground: "#293632",
    muted: "#45544e",
    brand: "#737f79",
    themeColor: "#bfc6c3"
  },
  bronze: {
    background: "radial-gradient(circle at 18% 34%, rgba(255, 218, 172, 0.9) 0 1px, transparent 2px), radial-gradient(circle at 76% 22%, rgba(255, 218, 172, 0.75) 0 1px, transparent 2px), radial-gradient(circle at 87% 73%, rgba(255, 218, 172, 0.8) 0 1px, transparent 2px), linear-gradient(120deg, #68482f, #805a3b 28%, #704d34 55%, #825d3e 78%, #67472f)",
    highlight: "rgba(220, 174, 125, 0.22)",
    foreground: "#fff8f1",
    muted: "#edddce",
    brand: "#a26d45",
    themeColor: "#79563d"
  },
  rainbow: {
    background: "linear-gradient(135deg, #783c43 0%, #855a31 17%, #79732e 34%, #3d6848 50%, #365f7c 66%, #4f4677 82%, #733b70 100%)",
    highlight: "rgba(255, 255, 255, 0.12)",
    foreground: "#fffaf2",
    muted: "#fffefa",
    brand: "#713e70",
    themeColor: "#53447a"
  }
};

let lastExpression = "";
let messages = [];
let selectedBackground = "green";

function applyBackgroundTheme(themeName) {
  const theme = BACKGROUND_THEMES[themeName] || BACKGROUND_THEMES.green;
  selectedBackground = Object.prototype.hasOwnProperty.call(BACKGROUND_THEMES, themeName)
    ? themeName
    : "green";
  document.body.style.setProperty("--page-background", theme.background);
  document.body.style.setProperty("--page-highlight", theme.highlight);
  document.body.style.setProperty("--header-color", theme.foreground);
  document.body.style.setProperty("--header-muted", theme.muted);
  document.body.style.setProperty("--brand-background", theme.brand);
  backgroundSelect.value = selectedBackground;
  themeColorMeta.content = theme.themeColor;
}

function scrollDisplayToEnd() {
  display.scrollLeft = display.scrollWidth;
}

function loadSavedState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return null;

    const state = JSON.parse(saved);
    if (!state || typeof state !== "object") throw new Error("Saved data is not an object.");

    return {
      display: typeof state.display === "string" ? state.display : "0",
      lastExpression: typeof state.lastExpression === "string" ? state.lastExpression : "",
      background: Object.prototype.hasOwnProperty.call(BACKGROUND_THEMES, state.background)
        ? state.background
        : "green",
      messages: Array.isArray(state.messages)
        ? state.messages.filter((message) =>
          message && ["user", "assistant"].includes(message.role) && typeof message.text === "string"
        ).slice(-MAX_MESSAGES)
        : []
    };
  } catch (error) {
    console.error("Could not load saved calculator data:", error);
    calculatorHelp.textContent = "Saved data could not be read. You can still use the calculator and chat.";
    return null;
  }
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      display: display.value,
      lastExpression,
      background: selectedBackground,
      messages: messages.slice(-MAX_MESSAGES)
    }));
  } catch (error) {
    console.error("Could not save calculator data:", error);
    calculatorHelp.textContent = "Could not save on this device. Check your browser's storage settings.";
  }
}

function normalizeMathWords(expression) {
  return expression
    .replace(/\b(?:sum|addition)\s+of\s+([a-z]|\d+(?:\.\d+)?)\s+and\s+([a-z]|\d+(?:\.\d+)?)/gi, "$1 + $2")
    .replace(/\b(?:difference|subtraction)\s+between\s+([a-z]|\d+(?:\.\d+)?)\s+and\s+([a-z]|\d+(?:\.\d+)?)/gi, "$1 − $2")
    .replace(/\bproduct\s+of\s+([a-z]|\d+(?:\.\d+)?)\s+and\s+([a-z]|\d+(?:\.\d+)?)/gi, "$1 × $2")
    .replace(/\bquotient\s+of\s+([a-z]|\d+(?:\.\d+)?)\s+by\s+([a-z]|\d+(?:\.\d+)?)/gi, "$1 ÷ $2")
    .replace(/\b(?:the\s+)?(\d+)(?:st|nd|rd|th)\s+root\s+of\s+([a-z]|\d+(?:\.\d+)?)/gi, "√[$1]$2")
    .replace(/\broot\s+(\d+)\s+of\s+([a-z]|\d+(?:\.\d+)?)/gi, "√[$1]$2")
    .replace(/\b(?:the\s+)?(?:square\s*root|sqaure\s*root)\s+(?:of\s+)?(\([^()]*\)|[a-z]|\d+(?:\.\d+)?)(?![a-z\d.])/gi, "√($1)")
    .replace(/\b(?:sqrt|squareroot|root)\s+(?:of\s+)?(\([^()]*\)|[a-z]|\d+(?:\.\d+)?)(?![a-z\d.])/gi, "√($1)")
    .replace(/\b(?:the\s+)?square(?:\s+of)?\s+(\([^()]*\)|[a-z]|\d+(?:\.\d+)?)(?![a-z\d.])/gi, "($1)^2")
    .replace(/\b(squared|sqaured|to the second power)\b/gi, "^2")
    .replace(/\b(\([^()]*\)|[a-z]|\d+(?:\.\d+)?)(?![a-z\d.])\s+square\b/gi, "($1)^2")
    .replace(/\b(?:cubed|to the third power)\b/gi, "^3")
    .replace(/\b(?:raised to the power of|to the power of|to power of)\b/gi, "^")
    .replace(/\b(?:multiplied by|multipled by|multiply by|product of|times|multiplied|multiply|multiplication|multiplying)\b/gi, "×")
    .replace(/\b(?:divided by|divide by|division by|divison by|quotient of|divided|divide|division|divison|over|dividing)\b/gi, "÷")
    .replace(/\b(?:added to|add to|plus|pluss|addition|add|added|adding)\b/gi, "+")
    .replace(/\b(?:subtracted by|subtract by|minus|substracted|substract|subtraction|subtract|subtracted|less)\b/gi, "−")
    .replace(/\b(?:is equal to|are equal to|equal to|equals to|same as|equals|equal|is)\b/gi, "=");
}

function extractMathExpression(text) {
  const withoutPrompt = text.trim()
    .replace(/^(?:(?:what(?:\s+is|'s|\s+does)|how much is|please|can you|could you|calculate|evaluate|solve|work out|compute)\s+)+/i, "")
    .replace(/[?!.,;:]+$/, "");
  const expression = normalizeMathWords(withoutPrompt).trim();
  const operands = expression.match(/(?:\d+(?:\.\d*)?|\.\d+|[a-z]|\))/gi) || [];
  if (
    !/[+−\-×÷*/%^√=]/.test(expression)
    || !/^[\da-z\s.+−\-×÷*/()%^√=]+$/i.test(expression)
    || /\b[a-z]{2,}\b/i.test(expression)
    || operands.length < 2
  ) {
    return null;
  }
  return expression;
}

function tokenize(expression) {
  const tokens = [];
  let position = 0;

  while (position < expression.length) {
    const remaining = expression.slice(position);
    if (/^\s/.test(remaining)) {
      position += 1;
      continue;
    }

    const number = remaining.match(/^(?:\d+\.?\d*|\.\d+)/);
    if (number) {
      tokens.push({ type: "number", value: Number(number[0]) });
      position += number[0].length;
      continue;
    }

    const character = expression[position];
    if (character === "√") {
      tokens.push({ type: "operator", value: "sqrt" });
      position += 1;
      continue;
    }

    if ("+-−×÷*/()%^".includes(character)) {
      const value = character === "−" ? "-" : character === "×" ? "*" : character === "÷" ? "/" : character;
      tokens.push({ type: "operator", value });
      position += 1;
      continue;
    }

    throw new Error("Use numbers, brackets, %, powers, √, and +, −, × or ÷.");
  }

  if (tokens.length === 0) throw new Error("Enter a calculation first.");
  return tokens;
}

function parseExpression(expression) {
  const tokens = tokenize(expression);
  let position = 0;

  function parsePrimary() {
    const token = tokens[position];
    if (!token) throw new Error("Check that the calculation is complete.");

    let node;
    if (token.type === "number") {
      position += 1;
      node = { type: "number", value: token.value };
    } else if (token.value === "sqrt") {
      position += 1;
      if (!tokens[position] || tokens[position].value !== "(") {
        throw new Error("Add brackets after the square-root symbol.");
      }
      position += 1;
      const child = parseSum();
      if (!tokens[position] || tokens[position].value !== ")") {
        throw new Error("Add a closing bracket after the square root.");
      }
      position += 1;
      node = { type: "sqrt", child };
    } else if (token.value === "(") {
      position += 1;
      node = parseSum();
      if (!tokens[position] || tokens[position].value !== ")") {
        throw new Error("Add a closing bracket.");
      }
      position += 1;
    } else {
      throw new Error("Add a number or an opening bracket.");
    }

    if (tokens[position] && tokens[position].value === "%") {
      position += 1;
      node = { type: "percent", child: node };
    }
    return node;
  }

  function parseUnary() {
    const token = tokens[position];
    if (token && (token.value === "+" || token.value === "-")) {
      position += 1;
      return { type: "unary", operator: token.value, child: parseUnary() };
    }
    return parsePower();
  }

  function parsePower() {
    let node = parsePrimary();
    if (tokens[position] && tokens[position].value === "^") {
      position += 1;
      node = { type: "operation", operator: "^", left: node, right: parseUnary() };
    }
    return node;
  }

  function parseProduct() {
    let node = parseUnary();
    while (tokens[position] && ["*", "/"].includes(tokens[position].value)) {
      const operator = tokens[position].value;
      position += 1;
      node = { type: "operation", operator, left: node, right: parseUnary() };
    }
    return node;
  }

  function parseSum() {
    let node = parseProduct();
    while (tokens[position] && ["+", "-"].includes(tokens[position].value)) {
      const operator = tokens[position].value;
      position += 1;
      node = { type: "operation", operator, left: node, right: parseProduct() };
    }
    return node;
  }

  const tree = parseSum();
  if (position < tokens.length) {
    if (tokens[position].value === ")") throw new Error("There is an extra closing bracket.");
    throw new Error("Add an operator between the numbers.");
  }
  return tree;
}

function tidyNumber(value) {
  if (!Number.isFinite(value)) throw new Error("That calculation is too large to show.");
  return String(Number(value.toPrecision(12)));
}

function evaluate(node) {
  if (node.type === "number") return node.value;
  if (node.type === "unary") {
    const value = evaluate(node.child);
    return node.operator === "-" ? -value : value;
  }
  if (node.type === "percent") return evaluate(node.child) / 100;
  if (node.type === "sqrt") {
    const value = evaluate(node.child);
    if (value < 0) throw new Error("A negative number doesn't have a real square root.");
    return Math.sqrt(value);
  }

  const left = evaluate(node.left);
  const right = evaluate(node.right);
  if (node.operator === "/" && right === 0) throw new Error("You can't divide by zero.");

  const result = {
    "+": () => left + right,
    "-": () => left - right,
    "*": () => left * right,
    "/": () => left / right,
    "^": () => {
      if (left === 0 && right < 0) throw new Error("You can't raise zero to a negative power.");
      return left ** right;
    }
  }[node.operator]();
  if (Number.isNaN(result)) throw new Error("That power doesn't have a real-number answer.");
  if (!Number.isFinite(result)) throw new Error("That calculation is too large to show.");
  return result;
}

const ALGEBRA_FORMULAS = [
  {
    number: 1,
    equations: [["(a + b)^2", "a^2 + 2ab + b^2"]],
    display: "(a + b)² = a² + 2ab + b²",
    explanation: "Squaring a sum means multiplying it by itself. The two middle ab parts combine to make 2ab."
  },
  {
    number: 2,
    equations: [["(a - b)^2", "a^2 - 2ab + b^2"]],
    display: "(a − b)² = a² − 2ab + b²",
    explanation: "Squaring a difference means multiplying it by itself. The middle parts combine to make −2ab."
  },
  {
    number: 3,
    equations: [["a^2 - b^2", "(a + b)(a - b)"]],
    display: "a² − b² = (a + b)(a − b)",
    explanation: "A difference of squares can be changed into two brackets: one with a plus and one with a minus."
  },
  {
    number: 4,
    equations: [
      ["a^2 + b^2", "(a + b)^2 - 2ab"],
      ["a^2 + b^2", "(a - b)^2 + 2ab"]
    ],
    display: "a² + b² = (a + b)² − 2ab = (a − b)² + 2ab",
    explanation: "The sum of two squares can be written using either the squared sum or the squared difference, with a 2ab adjustment."
  },
  {
    number: 5,
    equations: [["(a + b)^3", "a^3 + 3a^2b + 3ab^2 + b^3"]],
    display: "(a + b)³ = a³ + 3a²b + 3ab² + b³",
    explanation: "Cubing a sum makes four terms. The middle terms have a coefficient of 3."
  },
  {
    number: 6,
    equations: [["(a - b)^3", "a^3 - 3a^2b + 3ab^2 - b^3"]],
    display: "(a − b)³ = a³ − 3a²b + 3ab² − b³",
    explanation: "Cubing a difference makes four terms. The signs alternate: plus, minus, plus, minus."
  },
  {
    number: 7,
    equations: [["a^3 + b^3", "(a + b)(a^2 - ab + b^2)"]],
    display: "a³ + b³ = (a + b)(a² − ab + b²)",
    explanation: "A sum of cubes factors into a plus bracket and a three-term bracket with a minus in the middle."
  },
  {
    number: 8,
    equations: [["a^3 - b^3", "(a - b)(a^2 + ab + b^2)"]],
    display: "a³ − b³ = (a − b)(a² + ab + b²)",
    explanation: "A difference of cubes factors into a minus bracket and a three-term bracket with a plus in the middle."
  },
  {
    number: 9,
    equations: [["(a + b)^2 - (a - b)^2", "4ab"]],
    display: "(a + b)² − (a − b)² = 4ab",
    explanation: "Subtracting the squared difference from the squared sum leaves 4ab."
  },
  {
    number: 10,
    equations: [["(a + b + c)^2", "a^2 + b^2 + c^2 + 2ab + 2bc + 2ac"]],
    display: "(a + b + c)² = a² + b² + c² + 2ab + 2bc + 2ac",
    explanation: "Square each of the three letters, then add twice each pair multiplied together."
  },
  {
    number: 11,
    equations: [["a^3 + b^3 + c^3 - 3abc", "(a + b + c)(a^2 + b^2 + c^2 - ab - bc - ac)"]],
    display: "a³ + b³ + c³ − 3abc = (a + b + c)(a² + b² + c² − ab − bc − ac)",
    explanation: "Expanding the brackets and combining like terms gives the same expression on both sides."
  },
  {
    number: 12,
    equations: [["a^3 + b^3 + c^3", "3abc"]],
    display: "a³ + b³ + c³ = 3abc, when a + b + c = 0",
    conditionEquation: ["a + b + c", "0"],
    relatedFormulaNumber: 11,
    explanation: "The identity [related formula] shows that the difference between the two sides includes [condition] as a factor. When that sum is zero, the difference is zero too. If the sum is not zero, the shortcut is not guaranteed to work; use the full identity to find the difference, which can still be zero in special cases."
  },
  {
    number: 13,
    equations: [["a^4 + a^2 + 1", "(a^2 + a + 1)(a^2 - a + 1)"]],
    display: "a⁴ + a² + 1 = (a² + a + 1)(a² − a + 1)",
    explanation: "Multiplying the brackets makes the middle terms cancel, leaving the same expression as the left side."
  },
  {
    number: 14,
    equations: [["a^4 + a^2b^2 + b^4", "(a^2 + ab + b^2)(a^2 - ab + b^2)"]],
    display: "a⁴ + a²b² + b⁴ = (a² + ab + b²)(a² − ab + b²)",
    explanation: "The brackets differ only by the sign of their middle term. Their product simplifies to the expression on the left."
  },
  {
    number: 15,
    equations: [["a^4 - b^4", "(a^2 + b^2)(a + b)(a - b)"]],
    display: "a⁴ − b⁴ = (a² + b²)(a + b)(a − b)",
    explanation: "Factor the difference of fourth powers as a difference of squares twice, first with squared terms and then with the base terms."
  },
  {
    number: 16,
    equations: [["a^8 - b^8", "(a^4 + b^4)(a^2 + b^2)(a + b)(a - b)"]],
    display: "a⁸ − b⁸ = (a⁴ + b⁴)(a² + b²)(a + b)(a − b)",
    explanation: "Repeatedly factor the difference of eighth powers into sums and differences of lower powers."
  },
  {
    number: 17,
    kind: "exponent",
    equations: [["a^m * a^n", "a^(m+n)"]],
    display: "a^m × a^n = a^(m + n)",
    explanation: "When multiplying powers with the same base, add the exponents to count all the repeated factors."
  },
  {
    number: 18,
    kind: "exponent",
    equations: [["a^m / a^n", "a^(m-n)"]],
    display: "a^m ÷ a^n = a^(m − n)",
    explanation: "When dividing powers with the same nonzero base, shared factors cancel, so subtract the exponents."
  },
  {
    number: 19,
    kind: "exponent",
    equations: [["(a^m)^n", "a^(m*n)"]],
    display: "(a^m)^n = a^(m × n)",
    explanation: "A power raised to another power repeats the original group, so multiply the exponents."
  },
  {
    number: 20,
    kind: "exponent",
    equations: [["(a*b)^x", "a^x * b^x"]],
    display: "(a × b)^x = a^x × b^x",
    explanation: "A product raised to a power repeats each factor the same number of times, so each factor gets that power."
  },
  {
    number: 21,
    kind: "exponent",
    equations: [["(a/b)^x", "a^x / b^x"]],
    display: "(a ÷ b)^x = a^x ÷ b^x",
    explanation: "A quotient raised to a power applies that power to both the top and bottom. The bottom must not be zero."
  },
  {
    number: 22,
    kind: "exponent",
    equations: [["a^(1/x)", "√(x,a)"]],
    display: "a^(1/x) = √[x]a",
    explanation: "For a positive whole-number index, a power with exponent 1 divided by that index means taking that indexed root. Raising the root to the index gives back the original value."
  }
];

function algebraTokens(expression) {
  const superscriptDigits = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
  const source = expression
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]/g, (digit) => `^${superscriptDigits[digit]}`)
    .replace(/[−]/g, "-")
    .replace(/[×]/g, "*")
    .replace(/[÷]/g, "/");
  const tokens = [];
  let position = 0;

  while (position < source.length) {
    const remaining = source.slice(position);
    if (/^\s/.test(remaining)) {
      position += 1;
      continue;
    }

    const number = remaining.match(/^(?:\d+\.?\d*|\.\d+)/);
    if (number) {
      tokens.push({ type: "number", value: Number(number[0]) });
      position += number[0].length;
      continue;
    }

    const character = source[position];
    if (/[a-z]/i.test(character)) {
      tokens.push({ type: "variable", value: character.toLowerCase() });
    } else if ("+-*/^()=".includes(character)) {
      tokens.push({ type: "operator", value: character });
    } else {
      throw new Error("Use letters, numbers, brackets, and algebra signs.");
    }
    position += 1;
  }
  return tokens;
}

function monomialKey(powers) {
  return Object.keys(powers).filter((letter) => powers[letter] > 0).sort()
    .map((letter) => `${letter}:${powers[letter]}`).join("|");
}

function polynomialTerm(key, coefficient) {
  return new Map([[key, coefficient]]);
}

function polynomialAdd(left, right, rightScale = 1) {
  const result = new Map(left);
  for (const [key, coefficient] of right) {
    const sum = (result.get(key) || 0) + coefficient * rightScale;
    if (Math.abs(sum) < 1e-10) result.delete(key);
    else result.set(key, sum);
  }
  return result;
}

function polynomialMultiply(left, right) {
  const result = new Map();
  for (const [leftKey, leftCoefficient] of left) {
    const leftPowers = Object.fromEntries(
      leftKey ? leftKey.split("|").map((part) => {
        const [letter, power] = part.split(":");
        return [letter, Number(power)];
      }) : []
    );
    for (const [rightKey, rightCoefficient] of right) {
      const powers = { ...leftPowers };
      if (rightKey) {
        for (const part of rightKey.split("|")) {
          const [letter, power] = part.split(":");
          powers[letter] = (powers[letter] || 0) + Number(power);
        }
      }
      const key = monomialKey(powers);
      result.set(key, (result.get(key) || 0) + leftCoefficient * rightCoefficient);
    }
  }
  for (const [key, coefficient] of result) {
    if (Math.abs(coefficient) < 1e-10) result.delete(key);
  }
  return result;
}

function polynomialPower(polynomial, exponent) {
  if (!Number.isInteger(exponent) || exponent < 0 || exponent > 8) {
    throw new Error("These formula checks support powers from 0 to 8.");
  }
  let result = polynomialTerm("", 1);
  for (let count = 0; count < exponent; count += 1) {
    result = polynomialMultiply(result, polynomial);
  }
  return result;
}

function parseAlgebraSide(tokens) {
  let position = 0;

  function parseSum() {
    let result = parseProduct();
    while (tokens[position] && ["+", "-"].includes(tokens[position].value)) {
      const operator = tokens[position].value;
      position += 1;
      result = polynomialAdd(result, parseProduct(), operator === "+" ? 1 : -1);
    }
    return result;
  }

  function parseProduct() {
    let result = parseUnary();
    while (tokens[position]) {
      const token = tokens[position];
      if (token.value === "*" || token.value === "/") {
        position += 1;
        const divisorOrFactor = parseUnary();
        if (token.value === "*") {
          result = polynomialMultiply(result, divisorOrFactor);
        } else if (divisorOrFactor.size === 1 && divisorOrFactor.has("")) {
          const divisor = divisorOrFactor.get("");
          if (divisor === 0) throw new Error("You can't divide by zero.");
          result = new Map([...result].map(([key, coefficient]) => [key, coefficient / divisor]));
        } else {
          throw new Error("Formula checks can only divide by a number.");
        }
      } else if (token.type === "number" || token.type === "variable" || token.value === "(") {
        result = polynomialMultiply(result, parseUnary());
      } else {
        break;
      }
    }
    return result;
  }

  function parseUnary() {
    const token = tokens[position];
    if (token && (token.value === "+" || token.value === "-")) {
      position += 1;
      const result = parseUnary();
      return token.value === "-" ? new Map([...result].map(([key, value]) => [key, -value])) : result;
    }
    return parsePower();
  }

  function parsePower() {
    let result = parsePrimary();
    if (tokens[position] && tokens[position].value === "^") {
      position += 1;
      const exponent = tokens[position];
      if (!exponent || exponent.type !== "number") throw new Error("Add a number after the power sign.");
      position += 1;
      result = polynomialPower(result, exponent.value);
    }
    return result;
  }

  function parsePrimary() {
    const token = tokens[position];
    if (!token) throw new Error("Check that the formula is complete.");
    if (token.type === "number") {
      position += 1;
      return polynomialTerm("", token.value);
    }
    if (token.type === "variable") {
      position += 1;
      return polynomialTerm(`${token.value}:1`, 1);
    }
    if (token.value === "(") {
      position += 1;
      const result = parseSum();
      if (!tokens[position] || tokens[position].value !== ")") {
        throw new Error("Add a closing bracket.");
      }
      position += 1;
      return result;
    }
    throw new Error("Add a letter, number, or opening bracket.");
  }

  const result = parseSum();
  return { result, position };
}

function parseAlgebraEquation(expression) {
  const tokens = algebraTokens(expression);
  const left = parseAlgebraSide(tokens);
  if (!tokens[left.position] || tokens[left.position].value !== "=") {
    throw new Error("Type both sides of the formula with an equals sign.");
  }
  const right = parseAlgebraSide(tokens.slice(left.position + 1));
  if (right.position !== tokens.length - left.position - 1) {
    throw new Error("Check the formula signs and brackets.");
  }
  return [left.result, right.result];
}

function polynomialVariables(...polynomials) {
  const variables = new Set();
  for (const polynomial of polynomials) {
    for (const key of polynomial.keys()) {
      for (const part of key ? key.split("|") : []) variables.add(part.split(":")[0]);
    }
  }
  return [...variables].sort();
}

function substitutePolynomial(polynomial, mapping) {
  const result = new Map();
  for (const [key, coefficient] of polynomial) {
    const powers = {};
    for (const part of key ? key.split("|") : []) {
      const [letter, power] = part.split(":");
      const replacement = mapping[letter];
      powers[replacement] = (powers[replacement] || 0) + Number(power);
    }
    const substitutedKey = monomialKey(powers);
    result.set(substitutedKey, (result.get(substitutedKey) || 0) + coefficient);
  }
  return result;
}

function samePolynomial(left, right) {
  if (left.size !== right.size) return false;
  for (const [key, coefficient] of left) {
    if (!right.has(key) || Math.abs(coefficient - right.get(key)) > 1e-9) return false;
  }
  return true;
}

function mappingsFor(letters, variables) {
  if (!variables.length || variables.length > letters.length) return [];
  const mappings = [];
  function build(index, mapping) {
    if (index === letters.length) {
      mappings.push(mapping);
      return;
    }
    for (const variable of variables) {
      build(index + 1, { ...mapping, [letters[index]]: variable });
    }
  }
  build(0, {});
  return mappings;
}

function normalizeExponentSide(expression) {
  const superscriptLetters = { "ᵃ": "a", "ᵇ": "b", "ᵐ": "m", "ⁿ": "n", "ˣ": "x" };
  const superscriptDigits = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };
  const source = expression.toLowerCase()
    .replace(/[×]/g, "*")
    .replace(/[÷]/g, "/")
    .replace(/[−]/g, "-")
    .replace(/root\(\s*([a-z]|\d+)\s*,\s*([a-z])\s*\)/g, "√($1,$2)")
    .replace(/√\[\s*([a-z]|\d+)\s*\]\s*([a-z])/g, "√($1,$2)")
    .replace(/([⁰¹²³⁴⁵⁶⁷⁸⁹])\s*√\s*([a-z])/g, (_, index, radicand) => `√(${superscriptDigits[index]},${radicand})`)
    .replace(/(\d+)\s*√\s*([a-z])/g, "√($1,$2)")
    .replace(/([a-z])\s*√\s*([a-z])/g, "√($1,$2)")
    .replace(/([ᵃᵇᵐⁿˣ])\s*√\s*([a-z])/g, (_, index, radicand) => `√(${superscriptLetters[index]},${radicand})`)
    .replace(/([a-z])²/g, "$1^2")
    .replace(/([a-z])³/g, "$1^3")
    .replace(/([a-z])([ᵃᵇᵐⁿˣ])/g, (_, base, exponent) => `${base}^${superscriptLetters[exponent]}`)
    .replace(/\s/g, "");
  const tokens = source.match(/[a-z]|\d+|[(),+\-*/^√]/g);
  if (!tokens || tokens.join("") !== source) return null;

  let normalized = "";
  for (let index = 0; index < tokens.length; index += 1) {
    const previous = tokens[index - 1];
    const current = tokens[index];
    if (
      previous
      && (/^[a-z0-9]+$/.test(previous) || previous === ")")
      && (/^[a-z0-9]+$/.test(current) || current === "(")
    ) {
      normalized += "*";
    }
    normalized += current;
  }
  return normalized;
}

function exponentFormulaVariables(...expressions) {
  return [...new Set(expressions.join("").match(/[a-z]/g) || [])].sort();
}

function exponentMappings(formula, variables) {
  const formulaVariables = exponentFormulaVariables(...formula.equations.flat());
  if (formulaVariables.length !== variables.length) return [];
  return mappingsFor(formulaVariables, variables)
    .filter((mapping) => new Set(Object.values(mapping)).size === variables.length);
}

function substituteExponentVariables(expression, mapping) {
  return expression.replace(/[a-z]/g, (letter) => mapping[letter] || letter);
}

function matchNumericRootSide(expression) {
  const inputSide = normalizeExponentSide(expression);
  if (!inputSide) return null;

  const powerMatch = inputSide.match(/^([a-z])\^\(1\/(\d+)\)$/);
  const rootMatch = inputSide.match(/^√\((\d+),([a-z])\)$/);
  const base = powerMatch ? powerMatch[1] : rootMatch && rootMatch[2];
  const indexText = powerMatch ? powerMatch[2] : rootMatch && rootMatch[1];
  const index = Number(indexText);
  if (!base || !Number.isSafeInteger(index) || index < 1) return null;

  const formula = ALGEBRA_FORMULAS.find((item) => item.number === 22);
  return { formula, mapping: { a: base, x: String(index) } };
}

function matchNumericRootEquation(expression) {
  const sides = expression.split("=");
  if (sides.length !== 2) return null;
  const leftMatch = matchNumericRootSide(sides[0]);
  const rightMatch = matchNumericRootSide(sides[1]);
  if (
    leftMatch
    && rightMatch
    && leftMatch.mapping.a === rightMatch.mapping.a
    && leftMatch.mapping.x === rightMatch.mapping.x
  ) {
    return leftMatch;
  }
  return null;
}

function matchExponentFormulaSide(expression) {
  const numericRootMatch = matchNumericRootSide(expression);
  if (numericRootMatch) return numericRootMatch;

  const inputSide = normalizeExponentSide(expression);
  if (!inputSide) return null;
  const variables = exponentFormulaVariables(inputSide);

  for (const formula of ALGEBRA_FORMULAS.filter((item) => item.kind === "exponent")) {
    for (const mapping of exponentMappings(formula, variables)) {
      for (const side of formula.equations.flat()) {
        if (inputSide === normalizeExponentSide(substituteExponentVariables(side, mapping))) {
          return { formula, mapping };
        }
      }
    }
  }
  return null;
}

function matchExponentFormulaEquation(expression) {
  const numericRootMatch = matchNumericRootEquation(expression);
  if (numericRootMatch) return numericRootMatch;

  const sides = expression.split("=");
  if (sides.length !== 2) return null;
  const inputSides = sides.map(normalizeExponentSide);
  if (inputSides.includes(null)) return null;
  const variables = exponentFormulaVariables(...inputSides);

  for (const formula of ALGEBRA_FORMULAS.filter((item) => item.kind === "exponent")) {
    for (const mapping of exponentMappings(formula, variables)) {
      for (const [left, right] of formula.equations) {
        const expectedSides = [left, right].map((side) =>
          normalizeExponentSide(substituteExponentVariables(side, mapping))
        );
        if (
          (inputSides[0] === expectedSides[0] && inputSides[1] === expectedSides[1])
          || (inputSides[0] === expectedSides[1] && inputSides[1] === expectedSides[0])
        ) {
          return { formula, mapping };
        }
      }
    }
  }
  return null;
}

const parsedFormulaEquations = ALGEBRA_FORMULAS.map((formula) => {
  const equations = formula.kind === "exponent" ? [] : formula.equations.map(([left, right]) => {
    const [leftPolynomial, rightPolynomial] = parseAlgebraEquation(`${left}=${right}`);
    return { leftPolynomial, rightPolynomial };
  });
  let conditionEquation = null;
  if (formula.conditionEquation) {
    const [leftPolynomial, rightPolynomial] = parseAlgebraEquation(formula.conditionEquation.join("="));
    conditionEquation = { leftPolynomial, rightPolynomial };
  }
  return { formula, equations, conditionEquation };
});

function matchAlgebraFormula(expression) {
  const exponentMatch = matchExponentFormulaEquation(expression);
  if (exponentMatch) return exponentMatch;

  try {
    const [inputLeft, inputRight] = parseAlgebraEquation(expression);
    const variables = polynomialVariables(inputLeft, inputRight);
    for (const { formula, equations, conditionEquation } of parsedFormulaEquations) {
      if (conditionEquation) {
        const formulaVariables = polynomialVariables(conditionEquation.leftPolynomial, conditionEquation.rightPolynomial);
        for (const mapping of mappingsFor(formulaVariables, variables)) {
          const expectedLeft = substitutePolynomial(conditionEquation.leftPolynomial, mapping);
          const expectedRight = substitutePolynomial(conditionEquation.rightPolynomial, mapping);
          if (
            (samePolynomial(inputLeft, expectedLeft) && samePolynomial(inputRight, expectedRight))
            || (samePolynomial(inputLeft, expectedRight) && samePolynomial(inputRight, expectedLeft))
          ) {
            return { formula, mapping };
          }
        }
      }

      for (const equation of equations) {
        const formulaVariables = polynomialVariables(equation.leftPolynomial, equation.rightPolynomial);
        for (const mapping of mappingsFor(formulaVariables, variables)) {
          const expectedLeft = substitutePolynomial(equation.leftPolynomial, mapping);
          const expectedRight = substitutePolynomial(equation.rightPolynomial, mapping);
          if (
            (
              samePolynomial(inputLeft, expectedLeft)
              && samePolynomial(inputRight, expectedRight)
              && (formula.conditionEquation || samePolynomial(expectedLeft, expectedRight))
            )
            || (
              samePolynomial(inputLeft, expectedRight)
              && samePolynomial(inputRight, expectedLeft)
              && (formula.conditionEquation || samePolynomial(expectedLeft, expectedRight))
            )
          ) {
            return { formula, mapping };
          }
        }
      }
    }
  } catch (error) {
    return null;
  }
  return null;
}

function matchAlgebraFormulaSide(expression) {
  const exponentMatch = matchExponentFormulaSide(expression);
  if (exponentMatch) return exponentMatch;

  try {
    const tokens = algebraTokens(expression);
    if (tokens.some((token) => token.value === "=")) return null;

    const { result: inputSide, position } = parseAlgebraSide(tokens);
    if (position !== tokens.length) return null;

    const variables = polynomialVariables(inputSide);
    for (const { formula, equations, conditionEquation } of parsedFormulaEquations) {
      if (conditionEquation) {
        const formulaVariables = polynomialVariables(conditionEquation.leftPolynomial, conditionEquation.rightPolynomial);
        if (formulaVariables.length === variables.length) {
          for (const mapping of mappingsFor(formulaVariables, variables)) {
            if (new Set(Object.values(mapping)).size !== variables.length) continue;
            const expectedCondition = substitutePolynomial(conditionEquation.leftPolynomial, mapping);
            if (samePolynomial(inputSide, expectedCondition)) {
              return { formula, mapping };
            }
          }
        }
      }

      for (const equation of equations) {
        const formulaVariables = polynomialVariables(equation.leftPolynomial, equation.rightPolynomial);
        if (formulaVariables.length !== variables.length) continue;

        for (const mapping of mappingsFor(formulaVariables, variables)) {
          if (new Set(Object.values(mapping)).size !== variables.length) continue;
          const expectedSides = [
            substitutePolynomial(equation.leftPolynomial, mapping),
            substitutePolynomial(equation.rightPolynomial, mapping)
          ];
          if (expectedSides.some((side) => samePolynomial(inputSide, side))) {
            return { formula, mapping };
          }
        }
      }
    }
  } catch (error) {
    return null;
  }
  return null;
}

function formatMappedExpression(expression, mapping) {
  return expression.replace(/[a-z]/g, (letter) => mapping[letter] || letter);
}

function formatMatchedFormula(match) {
  if (match.formula.number === 22) {
    const base = match.mapping.a || "a";
    const index = match.mapping.x || "x";
    const superscriptCharacters = {
      "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴",
      "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹",
      a: "ᵃ", b: "ᵇ", c: "ᶜ", d: "ᵈ", e: "ᵉ", f: "ᶠ", g: "ᵍ",
      h: "ʰ", i: "ⁱ", j: "ʲ", k: "ᵏ", l: "ˡ", m: "ᵐ", n: "ⁿ",
      o: "ᵒ", p: "ᵖ", r: "ʳ", s: "ˢ", t: "ᵗ", u: "ᵘ", v: "ᵛ",
      w: "ʷ", x: "ˣ", y: "ʸ", z: "ᶻ"
    };
    const superscriptIndex = [...index].map((character) => superscriptCharacters[character]);
    const root = superscriptIndex.every(Boolean)
      ? `${superscriptIndex.join("")}√${base}`
      : `√[${index}]${base}`;
    return `${base}^(1/${index}) = ${root}`;
  }
  return formatMappedExpression(match.formula.display, match.mapping);
}

function formatMatchedExplanation(match) {
  let explanation = match.formula.explanation;
  if (match.formula.relatedFormulaNumber) {
    const relatedFormula = ALGEBRA_FORMULAS.find((formula) => formula.number === match.formula.relatedFormulaNumber);
    explanation = explanation.replace(
      "[related formula]",
      formatMatchedFormula({ formula: relatedFormula, mapping: match.mapping })
    );
  }
  if (match.formula.conditionEquation) {
    explanation = explanation.replace(
      "[condition]",
      formatMappedExpression(match.formula.conditionEquation[0], match.mapping)
    );
  }
  return explanation;
}

function explainMatchedFormula(match) {
  return `The formula is:\n${formatMatchedFormula(match)}\nWhy it works: ${formatMatchedExplanation(match)}`;
}

function completeMatchedFormula(match) {
  return `The complete formula is:\n${formatMatchedFormula(match)}\nWhy it works: ${formatMatchedExplanation(match)}`;
}

function formatExpression(expression) {
  return expression.replace(/−/g, "-").replace(/×/g, "×").replace(/÷/g, "÷");
}

function explainTree(node, steps, explainedOperators = new Set()) {
  if (node.type === "number") return node.value;
  if (node.type === "unary") {
    const value = explainTree(node.child, steps, explainedOperators);
    return node.operator === "-" ? -value : value;
  }
  if (node.type === "sqrt") {
    const radicand = explainTree(node.child, steps, explainedOperators);
    const result = evaluate(node);
    steps.push(`The square root of ${tidyNumber(radicand)} is ${tidyNumber(result)}. A square root multiplied by itself gives the original number.`);
    return result;
  }
  if (node.type === "percent") {
    const value = explainTree(node.child, steps, explainedOperators);
    const result = evaluate(node);
    const valueText = tidyNumber(value);
    const resultText = tidyNumber(result);
    const lesson = explainedOperators.has("percent") ? "" : " means out of 100";
    explainedOperators.add("percent");
    steps.push(`${valueText}%${lesson}: ${valueText} ÷ 100 = ${resultText}.`);
    return result;
  }

  const left = explainTree(node.left, steps, explainedOperators);
  const right = explainTree(node.right, steps, explainedOperators);
  const result = evaluate(node);
  const leftText = tidyNumber(left);
  const rightText = tidyNumber(right);
  const resultText = tidyNumber(result);
  const symbol = { "+": "+", "-": "−", "*": "×", "/": "÷", "^": "^" }[node.operator];
  const lessons = {
    "+": `Add the numbers together: ${leftText} plus ${rightText} makes ${resultText}.`,
    "-": `Take away ${rightText} from ${leftText}. The answer is ${resultText}.`,
    "*": `Multiply ${leftText} by ${rightText}. The answer is ${resultText}.`,
    "/": `Share ${leftText} equally into ${rightText} groups. Each group has ${resultText}.`,
    "^": `Raise ${leftText} to the power ${rightText}.`
  };
  const explanation = explainedOperators.has(node.operator) ? "" : ` ${lessons[node.operator]}`;
  explainedOperators.add(node.operator);
  steps.push(`${leftText} ${symbol} ${rightText} = ${resultText}.${explanation}`);
  return result;
}

function renderMessages() {
  chatMessages.replaceChildren();
  for (const message of messages) {
    const bubble = document.createElement("div");
    bubble.className = `message message-${message.role}`;
    bubble.textContent = message.text;
    chatMessages.append(bubble);
  }
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function addMessage(role, text) {
  messages.push({ role, text });
  messages = messages.slice(-MAX_MESSAGES);
  renderMessages();
  saveState();
}

function describeCalculation(expression) {
  expression = normalizeMathWords(expression);
  if (/[a-z=]/i.test(expression)) {
    const match = matchAlgebraFormula(expression);
    if (match) return explainMatchedFormula(match);
    const sideMatch = matchAlgebraFormulaSide(expression);
    if (sideMatch) return completeMatchedFormula(sideMatch);
    throw new Error("I can recognize formulas 1–22. Type one or both sides of a formula.");
  }

  const tree = parseExpression(expression);
  const steps = [];
  const result = evaluate(tree);
  const explainedResult = explainTree(tree, steps);
  if (result !== explainedResult) throw new Error("Could not explain that calculation.");
  if (steps.length === 0) return `The answer is ${tidyNumber(result)}. Try adding an operation if you'd like to practise a step.`;
  return `Let's work through ${formatExpression(expression)}:\n${steps.join("\n")}\nSo the answer is ${tidyNumber(result)}.`;
}

function findAlgebraFormulaInText(text) {
  const normalized = text.replace(/\b(?:is\s+)?equal(?:s)?(?:\s+to)?\b/gi, "=");
  const equalsIndex = normalized.indexOf("=");
  if (equalsIndex < 0 || normalized.indexOf("=", equalsIndex + 1) >= 0) return null;

  const leftText = normalized.slice(0, equalsIndex);
  const rightText = normalized.slice(equalsIndex + 1);
  const leftStarts = [0];
  const rightEnds = [rightText.length];
  for (let index = 0; index < leftText.length; index += 1) {
    if (/\s|:/.test(leftText[index])) leftStarts.push(index + 1);
  }
  for (let index = 0; index < rightText.length; index += 1) {
    if (/\s|[?!.,;:]/.test(rightText[index])) rightEnds.push(index);
  }

  for (const start of leftStarts) {
    const left = leftText.slice(start).trim();
    if (!left) continue;
    for (const end of rightEnds) {
      const right = rightText.slice(0, end).trim();
      if (!right) continue;
      const match = matchAlgebraFormula(`${left}=${right}`);
      if (match) return match;
    }
  }
  return null;
}

function findConditionalFormulaInText(text) {
  const parts = text.match(/^\s*(?:if\s+)?(.+?)\s*(?:,?\s+then\s+)(.+?)\s*[?.!]*\s*$/i);
  if (!parts) return null;

  const premise = parts[1].trim().replace(/[,:;]+$/, "");
  const conclusion = parts[2].trim().replace(/[?!.,;]+$/, "");
  const premiseMatch = matchAlgebraFormula(premise) || matchAlgebraFormulaSide(premise);
  const conclusionMatch = matchAlgebraFormula(conclusion);
  if (
    !premiseMatch
    || !conclusionMatch
    || premiseMatch.formula.number !== 12
    || conclusionMatch.formula.number !== 12
    || Object.keys(conclusionMatch.mapping).some(
      (letter) => premiseMatch.mapping[letter] !== conclusionMatch.mapping[letter]
    )
  ) {
    return null;
  }
  return conclusionMatch;
}

function explainFormulaNumber(number) {
  const formula = ALGEBRA_FORMULAS.find((item) => item.number === Number(number));
  if (!formula) return "I know formulas 1–22 from your reference so far.";
  return `The formula is:\n${formula.display}\nWhy it works: ${formatMatchedExplanation({ formula, mapping: {} })}`;
}

function answerQuestion(question) {
  const text = question.toLowerCase();
  const mathText = normalizeMathWords(question);
  const conditionalFormulaMatch = findConditionalFormulaInText(mathText);
  if (conditionalFormulaMatch) return explainMatchedFormula(conditionalFormulaMatch);

  const directFormulaMatch = matchAlgebraFormula(mathText);
  if (directFormulaMatch) return explainMatchedFormula(directFormulaMatch);

  const formulaMatch = findAlgebraFormulaInText(mathText);
  if (formulaMatch) return explainMatchedFormula(formulaMatch);

  const formulaSideMatch = matchAlgebraFormulaSide(mathText);
  if (formulaSideMatch) return completeMatchedFormula(formulaSideMatch);

  const mathExpression = extractMathExpression(question);
  if (mathExpression) {
    try {
      return describeCalculation(mathExpression);
    } catch (error) {
      return error.message;
    }
  }

  const formulaNumber = text.match(/\b(?:formula|identity)\s*(?:number\s*)?(\d{1,2})\b/);
  if (formulaNumber) return explainFormulaNumber(formulaNumber[1]);
  if (/\b(formula|identity|algebra)\b/.test(text)) {
    return "I can explain formulas 1–22 from your reference. Type one or both sides of a formula, or ask for a formula by number.";
  }
  const percentOf = text.match(/(\d+(?:\.\d*)?|\.\d+)\s*%\s*(?:of|×|x)\s*(\d+(?:\.\d*)?|\.\d+)/);
  if (percentOf) return describeCalculation(`${percentOf[1]}% × ${percentOf[2]}`);

  if (/\b(fraction|fractions)\b/.test(text)) {
    return "A fraction shows part of a whole. The bottom number tells how many equal parts the whole is split into. The top number tells how many parts you have. For example, 3/4 means 3 of 4 equal parts.";
  }
  if (/\b(percent|percentage)\b/.test(text)) {
    return "Percent means “out of 100.” So 25% means 25 out of 100, which is the same as 25/100 or 1/4.";
  }
  if (/\b(square root|squareroot|sqrt|root)\b/.test(text)) {
    return "Tell me the number you want the square root of, and I'll calculate it.";
  }
  if (/\b(square|squared|squaring)\b/.test(text)) {
    return "Tell me the number you want to square, and I'll calculate it.";
  }
  if (/\b(order of operations|bodmas|pemdas)\b/.test(text)) {
    return "Use brackets first. Then do multiplication and division from left to right. Last, do addition and subtraction from left to right. For example, in 2 + 3 × 4, multiply 3 × 4 first, then add 2.";
  }
  if (/\b(multiplication|multiply|times)\b/.test(text)) {
    return "Multiplication is a quick way to add equal groups. For example, 4 × 3 means 4 groups of 3: 3 + 3 + 3 + 3 = 12.";
  }
  if (/\b(division|divide)\b/.test(text)) {
    return "Division is sharing equally or making equal-sized groups. For example, 12 ÷ 3 asks how many are in each of 3 equal groups. The answer is 4.";
  }
  if (/\b(subtraction|subtract)\b/.test(text)) {
    return "Subtraction can mean taking away or finding the gap between two numbers. For example, 9 − 5 = 4.";
  }
  if (/\b(addition|add)\b/.test(text)) {
    return "Addition joins amounts together. For example, 7 + 5 means start at 7 and count on 5 more: 8, 9, 10, 11, 12.";
  }
  if (/\b(help|explain|why)\b/.test(text)) {
    const expression = lastExpression || (display.value !== "0" ? display.value : "");
    if (expression) {
      try {
        return describeCalculation(expression);
      } catch (error) {
        return "I couldn't read that calculation yet. Try using numbers, brackets, and +, −, × or ÷.";
      }
    }
  }

  const expressionMatch = question.match(/[-+−]?(?:\d+(?:\.\d*)?|\.\d+|\()[\d\s.+\-−×÷*/()%]*/);
  const expression = expressionMatch ? expressionMatch[0].trim() : "";
  if (expression && /[+−\-×÷*/%]/.test(expression)) {
    try {
      return describeCalculation(expression);
    } catch (error) {
      return error.message;
    }
  }

  return "I'm your on-device math helper. Ask about fractions, percentages, or an operation, or send me a calculation like 12 ÷ 3. I only know a few math topics so far.";
}

function useCalculatorButton(button) {
  const action = button.dataset.action;
  if (action === "clear") {
    display.value = "0";
    lastExpression = "";
    calculatorHelp.textContent = CALCULATOR_HELP;
  } else if (action === "backspace") {
    display.value = display.value.length > 1 ? display.value.slice(0, -1) : "0";
    lastExpression = "";
  } else if (action === "sqrt") {
    const expression = display.value.trim();
    if (expression === "0") {
      display.value = "√(";
    } else if (/[+\-−×÷*/^(]$/.test(expression)) {
      display.value = `${expression}√(`;
    } else {
      display.value = `√(${expression})`;
    }
    lastExpression = "";
    calculatorHelp.textContent = CALCULATOR_HELP;
  } else if (action === "equals") {
    const expression = normalizeMathWords(display.value);
    if (/[a-z=]/i.test(expression)) {
      const match = matchAlgebraFormula(expression) || matchAlgebraFormulaSide(expression);
      if (match) {
        lastExpression = expression;
        display.value = expression;
        calculatorHelp.textContent = `Recognized: ${formatMatchedFormula(match)}. Tap “Explain this calculation” to learn why.`;
      } else {
        calculatorHelp.textContent = "I can recognize formulas 1–22. Type one or both sides of a formula.";
      }
    } else {
      try {
        const result = tidyNumber(evaluate(parseExpression(expression)));
        lastExpression = expression;
        display.value = result;
        calculatorHelp.textContent = `${formatExpression(expression)} = ${result}`;
      } catch (error) {
        calculatorHelp.textContent = error.message;
      }
    }
  } else if (button.dataset.value !== undefined) {
    const value = button.dataset.value;
    const startsNewNumber = /^[\d.(a-z]$/i.test(value);
    if (lastExpression && startsNewNumber) display.value = "0";
    lastExpression = "";
    display.value = display.value === "0" && (/^[\d.]$/.test(value) || value === "(" || /^[a-z]$/i.test(value))
      ? value
      : display.value + value;
    calculatorHelp.textContent = CALCULATOR_HELP;
  }
  scrollDisplayToEnd();
  saveState();
}

function handleKeypadClick(event) {
  const button = event.target.closest("button");
  if (button) useCalculatorButton(button);
}

document.querySelector(".keypad").addEventListener("click", handleKeypadClick);
document.querySelector(".algebra-keypad").addEventListener("click", handleKeypadClick);

backgroundSelect.addEventListener("change", () => {
  applyBackgroundTheme(backgroundSelect.value);
  saveState();
});

display.addEventListener("input", () => {
  lastExpression = "";
  calculatorHelp.textContent = CALCULATOR_HELP;
  saveState();
});

display.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === "=") {
    event.preventDefault();
    useCalculatorButton(document.querySelector('[data-action="equals"]'));
  }
});

explainButton.addEventListener("click", () => {
  const expression = lastExpression || display.value;
  try {
    addMessage("assistant", describeCalculation(expression));
  } catch (error) {
    addMessage("assistant", error.message);
  }
});

chatForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const question = chatInput.value.trim();
  if (!question) return;
  addMessage("user", question);
  addMessage("assistant", answerQuestion(question));
  chatInput.value = "";
  chatInput.focus();
});

clearChatButton.addEventListener("click", () => {
  messages = [{ role: "assistant", text: WELCOME_MESSAGE }];
  renderMessages();
  saveState();
});

const savedState = loadSavedState();
if (savedState) {
  display.value = savedState.display;
  lastExpression = savedState.lastExpression;
  messages = savedState.messages;
  selectedBackground = savedState.background;
}
applyBackgroundTheme(selectedBackground);
scrollDisplayToEnd();
if (messages.length === 0) {
  messages = [{
    role: "assistant",
    text: WELCOME_MESSAGE
  }];
  saveState();
}
renderMessages();
