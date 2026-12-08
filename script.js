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
    if ("+-−×÷*/()".includes(character)) {
      const value = character === "−" ? "-" : character === "×" ? "*" : character === "÷" ? "/" : character;
      tokens.push({ type: "operator", value });
      position += 1;
      continue;
    }

    throw new Error("Use numbers, brackets, and +, −, × or ÷.");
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

    if (token.type === "number") {
      position += 1;
      return { type: "number", value: token.value };
    }

    if (token.value === "(") {
      position += 1;
      const node = parseSum();
      if (!tokens[position] || tokens[position].value !== ")") {
        throw new Error("Add a closing bracket.");
      }
      position += 1;
      return node;
    }

    throw new Error("Add a number or an opening bracket.");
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

function formatExpression(expression) {
  return expression.replace(/−/g, "-").replace(/×/g, "×").replace(/÷/g, "÷");
}

function explainTree(node, steps, explainedOperators = new Set()) {
  if (node.type === "number") return node.value;
  if (node.type === "unary") {
    const value = explainTree(node.child, steps, explainedOperators);
    return node.operator === "-" ? -value : value;
  }

  const left = explainTree(node.left, steps, explainedOperators);
  const right = explainTree(node.right, steps, explainedOperators);
  const result = evaluate(node);
  const leftText = tidyNumber(left);
  const rightText = tidyNumber(right);
  const resultText = tidyNumber(result);
  const symbol = { "+": "+", "-": "−", "*": "×", "/": "÷" }[node.operator];
  const lessons = {
    "+": `Addition joins amounts: ${leftText} plus ${rightText} equals ${resultText}.`,
    "-": `Subtraction finds what is left or the difference: ${leftText} minus ${rightText} equals ${resultText}.`,
    "*": `Multiplication makes equal groups: ${leftText} groups of ${rightText} makes ${resultText}.`,
    "/": `Division shares equally: ${leftText} shared into ${rightText} groups gives ${resultText} in each group.`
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
  const tree = parseExpression(expression);
  const steps = [];
  const result = evaluate(tree);
  const explainedResult = explainTree(tree, steps);
  if (result !== explainedResult) throw new Error("Could not explain that calculation.");
  if (steps.length === 0) return `The answer is ${tidyNumber(result)}. Try adding an operation if you'd like to practise a step.`;
  return `Let's work through ${formatExpression(expression)}:\n${steps.join("\n")}\nSo the answer is ${tidyNumber(result)}.`;
}

function answerQuestion(question) {
  const text = question.toLowerCase();
  if (/\b(fraction|fractions)\b/.test(text)) {
    return "A fraction shows part of a whole. The bottom number tells how many equal parts the whole is split into; the top number tells how many parts you have. For example, 3/4 means 3 out of 4 equal parts.";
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

  const expressionMatch = question.match(/[-+−]?(?:\d+(?:\.\d*)?|\.\d+|\()[\d\s.+\-−×÷*/()]*/);
  const expression = expressionMatch ? expressionMatch[0].trim() : "";
  if (expression && /[+−\-×÷*/]/.test(expression)) {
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
    calculatorHelp.textContent = "Use +, −, ×, ÷ and brackets.";
  } else if (action === "backspace") {
    display.value = display.value.length > 1 ? display.value.slice(0, -1) : "0";
    lastExpression = "";
  } else if (action === "equals") {
    const expression = display.value;
    try {
      const result = tidyNumber(evaluate(parseExpression(expression)));
      lastExpression = expression;
      display.value = result;
      calculatorHelp.textContent = `${formatExpression(expression)} = ${result}`;
    } catch (error) {
      calculatorHelp.textContent = error.message;
    }
  } else if (button.dataset.value !== undefined) {
    const value = button.dataset.value;
    const startsNewNumber = /^[\d.(]$/.test(value);
    if (lastExpression && startsNewNumber) display.value = "0";
    lastExpression = "";
    display.value = display.value === "0" && (/^[\d.]$/.test(value) || value === "(")
      ? value
      : display.value + value;
    calculatorHelp.textContent = "Use +, −, ×, ÷ and brackets.";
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
  calculatorHelp.textContent = "Use +, −, ×, ÷ and brackets.";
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
