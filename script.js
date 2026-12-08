const STORAGE_KEY = "calc-but-better-state";
const display = document.querySelector("#calculator-display");
const calculatorHelp = document.querySelector("#calculator-help");
const chatMessages = document.querySelector("#chat-messages");
const chatForm = document.querySelector("#chat-form");
const chatInput = document.querySelector("#chat-input");
const clearChatButton = document.querySelector("#clear-chat-button");
const explainButton = document.querySelector("#explain-button");
const MAX_MESSAGES = 100;
const WELCOME_MESSAGE = "Hey! Send me a calculation or ask about a math idea, and we'll figure it out together.";
const CALCULATOR_HELP = "Use +, −, ×, ÷, %, decimals, fractions, or check formulas 1–10.";

let lastExpression = "";
let messages = [];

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
      messages: messages.slice(-MAX_MESSAGES)
    }));
  } catch (error) {
    console.error("Could not save calculator data:", error);
    calculatorHelp.textContent = "Could not save on this device. Check your browser's storage settings.";
  }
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
    if ("+-−×÷*/()%".includes(character)) {
      const value = character === "−" ? "-" : character === "×" ? "*" : character === "÷" ? "/" : character;
      tokens.push({ type: "operator", value });
      position += 1;
      continue;
    }

    throw new Error("Use numbers, brackets, %, and +, −, × or ÷.");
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
    return parsePrimary();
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

  const left = evaluate(node.left);
  const right = evaluate(node.right);
  if (node.operator === "/" && right === 0) throw new Error("You can't divide by zero.");

  const result = {
    "+": () => left + right,
    "-": () => left - right,
    "*": () => left * right,
    "/": () => left / right
  }[node.operator]();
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
  }
];

function algebraTokens(expression) {
  const source = expression
    .replace(/[²]/g, "^2")
    .replace(/[³]/g, "^3")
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
  if (!Number.isInteger(exponent) || exponent < 0 || exponent > 3) {
    throw new Error("These formula checks support powers from 0 to 3.");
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

const parsedFormulaEquations = ALGEBRA_FORMULAS.map((formula) => ({
  formula,
  equations: formula.equations.map(([left, right]) => {
    const [leftPolynomial, rightPolynomial] = parseAlgebraEquation(`${left}=${right}`);
    return { leftPolynomial, rightPolynomial };
  })
}));

function matchAlgebraFormula(expression) {
  try {
    const [inputLeft, inputRight] = parseAlgebraEquation(expression);
    const variables = polynomialVariables(inputLeft, inputRight);
    for (const { formula, equations } of parsedFormulaEquations) {
      for (const equation of equations) {
        const formulaVariables = polynomialVariables(equation.leftPolynomial, equation.rightPolynomial);
        for (const mapping of mappingsFor(formulaVariables, variables)) {
          const expectedLeft = substitutePolynomial(equation.leftPolynomial, mapping);
          const expectedRight = substitutePolynomial(equation.rightPolynomial, mapping);
          if (
            (samePolynomial(inputLeft, expectedLeft) && samePolynomial(inputRight, expectedRight))
            || (samePolynomial(inputLeft, expectedRight) && samePolynomial(inputRight, expectedLeft))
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

function formatMatchedFormula(match) {
  return match.formula.display.replace(/[abc]/g, (letter) => match.mapping[letter] || letter);
}

function explainMatchedFormula(match) {
  return `This matches Formula ${match.formula.number}:\n${formatMatchedFormula(match)}\n${match.formula.explanation}`;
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
  const symbol = { "+": "+", "-": "−", "*": "×", "/": "÷" }[node.operator];
  const lessons = {
    "+": `Add the numbers together: ${leftText} plus ${rightText} makes ${resultText}.`,
    "-": `Take away ${rightText} from ${leftText}. The answer is ${resultText}.`,
    "*": `Multiply ${leftText} by ${rightText}. The answer is ${resultText}.`,
    "/": `Share ${leftText} equally into ${rightText} groups. Each group has ${resultText}.`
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
  if (/[a-z=]/i.test(expression)) {
    const match = matchAlgebraFormula(expression);
    if (!match) {
      throw new Error("I can recognize formulas 1–10. Type both sides of a formula with an equals sign.");
    }
    return explainMatchedFormula(match);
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

function explainFormulaNumber(number) {
  const formula = ALGEBRA_FORMULAS.find((item) => item.number === Number(number));
  if (!formula) return "I know formulas 1–10 from your reference so far.";
  return `Formula ${formula.number}:\n${formula.display}\n${formula.explanation}`;
}

function answerQuestion(question) {
  const text = question.toLowerCase();
  const formulaMatch = findAlgebraFormulaInText(question);
  if (formulaMatch) return explainMatchedFormula(formulaMatch);

  const formulaNumber = text.match(/\b(?:formula|identity)\s*(?:number\s*)?(\d{1,2})\b/);
  if (formulaNumber) return explainFormulaNumber(formulaNumber[1]);
  if (/\b(formula|identity|algebra)\b/.test(text)) {
    return "I can explain formulas 1–10 from your reference. Type both sides of a formula with an equals sign, or ask for a formula by number.";
  }
  const percentOf = text.match(/(\d+(?:\.\d*)?|\.\d+)\s*%\s*(?:of|×|x)\s*(\d+(?:\.\d*)?|\.\d+)/);
  if (percentOf) return describeCalculation(`${percentOf[1]}% × ${percentOf[2]}`);

  if (/\b(fraction|fractions)\b/.test(text)) {
    return "A fraction shows part of a whole. The bottom number tells how many equal parts the whole is split into. The top number tells how many parts you have. For example, 3/4 means 3 of 4 equal parts.";
  }
  if (/\b(percent|percentage)\b/.test(text)) {
    return "Percent means “out of 100.” So 25% means 25 out of 100, which is the same as 25/100 or 1/4.";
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
  } else if (action === "equals") {
    const expression = display.value;
    if (/[a-z=]/i.test(expression)) {
      const match = matchAlgebraFormula(expression);
      if (match) {
        lastExpression = expression;
        calculatorHelp.textContent = `Recognized Formula ${match.formula.number}. Tap “Explain this calculation” to learn why.`;
      } else {
        calculatorHelp.textContent = "I can recognize formulas 1–10. Type both sides of a formula with an equals sign.";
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
    const startsNewNumber = /^[\d.(]$/.test(value);
    if (lastExpression && startsNewNumber) display.value = "0";
    lastExpression = "";
    display.value = display.value === "0" && (/^[\d.]$/.test(value) || value === "(")
      ? value
      : display.value + value;
    calculatorHelp.textContent = CALCULATOR_HELP;
  }
  scrollDisplayToEnd();
  saveState();
}

document.querySelector(".keypad").addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (button) useCalculatorButton(button);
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
}
scrollDisplayToEnd();
if (messages.length === 0) {
  messages = [{
    role: "assistant",
    text: WELCOME_MESSAGE
  }];
  saveState();
}
renderMessages();
