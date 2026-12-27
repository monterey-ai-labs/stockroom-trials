// Small expression grammar. No evaluation of JavaScript or database commands.
const operators = {
  or: 1,
  and: 2,
  '=': 3,
  '==': 3,
  '!=': 3,
  '<>': 3,
  '>': 3,
  '<': 3,
  '>=': 3,
  '<=': 3,
  '+': 4,
  '-': 4,
  '*': 5,
  '/': 5,
}
const suffix = { '%': 0.01, k: 1e3, m: 1e6, b: 1e9, t: 1e12 }
export const privateFields = new Set(['entry', 'exit_return', 'id'])

function tokenize(text) {
  if (text.length > 3000) throw Error('Keep the rule under 3,000 characters.')
  const pattern =
    /\s+|[a-z_]\w*|(?:\d+(?:\.\d*)?|\.\d+)[%kmbt]?|"[^"]*"|'[^']*'|>=|<=|!=|==|<>|[<>=()+*/-]/iy
  const tokens = []
  let pos = 0
  while (pos < text.length) {
    pattern.lastIndex = pos
    const token = pattern.exec(text)?.[0]
    if (!token) throw Error('Check the quotes or symbol near “' + text.slice(pos, pos + 16) + '”.')
    if (token.trim()) tokens.push(token.toLowerCase())
    pos += token.length
  }
  return tokens
}

function binary(op, a, b) {
  // Unknown values stay unknown, including for != and NOT.
  if (op === 'and') return a === false || b === false ? false : a && b
  if (op === 'or') return a === true || b === true ? true : a === null || b === null ? null : false
  if (a == null || b == null) return null
  switch (op) {
    case '=':
    case '==':
      return a === b
    case '!=':
    case '<>':
      return a !== b
    case '>':
      return a > b
    case '<':
      return a < b
    case '>=':
      return a >= b
    case '<=':
      return a <= b
    case '+':
      return a + b
    case '-':
      return a - b
    case '*':
      return a * b
    case '/':
      return b === 0 ? null : a / b
  }
}

export function compile(text, fields) {
  const tokens = tokenize(text)
  let cursor = 0
  const used = new Set()
  function atom() {
    const token = tokens[cursor++]
    if (!token) throw Error('Add a field or value to finish the rule.')
    if (token === '(') {
      const inside = parse(1)
      if (tokens[cursor++] !== ')') throw Error('Close the parenthesis with “)”.')
      return inside
    }
    if (token === 'not' || token === '-' || token === '+') {
      const arg = parse(token === 'not' ? 3 : 6)
      if (arg.type !== (token === 'not' ? 'boolean' : 'number'))
        throw Error('Check the value after ' + token + '.')
      return {
        type: arg.type,
        read(row) {
          const value = arg.read(row)
          return value == null ? null : token === 'not' ? !value : token === '-' ? -value : value
        },
      }
    }
    if (/^['"]/.test(token)) return { type: 'string', read: () => token.slice(1, -1) }
    if (/^[.\d]/.test(token)) {
      const value = parseFloat(token) * (suffix[token.at(-1)] ?? 1)
      if (!Number.isFinite(value)) throw Error('That number is too large.')
      return { type: 'number', read: () => value }
    }
    if (['true', 'false'].includes(token)) return { type: 'boolean', read: () => token === 'true' }
    if (!fields.has(token))
      throw Error('Unknown field “' + token + '”. Open Fields or put text in quotes.')
    const { index, type } = fields.get(token)
    used.add(index)
    return {
      type,
      read: (row) => (typeof row[index] === 'string' ? row[index].toLowerCase() : row[index]),
    }
  }
  function parse(min) {
    let result = atom()
    while (Object.hasOwn(operators, tokens[cursor]) && operators[tokens[cursor]] >= min) {
      const op = tokens[cursor++]
      const priority = operators[op]
      const left = result
      const right = parse(priority + 1)
      const expected = priority < 3 ? 'boolean' : priority > 3 ? 'number' : null
      if (left.type !== right.type || (expected && left.type !== expected)) {
        throw Error('Incompatible values around “' + op + '”. Check quotes and comparisons.')
      }
      result = {
        type: priority > 3 ? 'number' : 'boolean',
        read: (row) => binary(op, left.read(row), right.read(row)),
      }
    }
    return result
  }
  const predicate = parse(1)
  if (cursor !== tokens.length)
    throw Error('Unexpected “' + tokens[cursor] + '”. Combine conditions with AND or OR.')
  if (predicate.type !== 'boolean') throw Error('Use a comparison such as cash / market_cap > 10%.')
  return { test: (row) => predicate.read(row) === true, used: [...used] }
}
