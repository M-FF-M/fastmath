
/**
 * @typedef {object} Token Can be used to describe a token and how it should be parsed
 * @property {string} str The string uniquely identifying this token
 * @property {string|object[]} symbol The syntax for this token. Can be a string (the token simply
 * consists of a sequence of characters which should be parsed), or an array of strings and numbers
 * (in this case, the strings in the array represent the characters to be parsed and the numbers
 * represent arbitrary groups which act as arguments of the token). One of the numbers in the array
 * may be TO_OF_GROUP, indicating the special ... to ... of structure which should be compiled to
 * _{...}^{...} where both arguments are optional.
 * @property {string|object[]|function} latex The corresponding LaTeX code. Can be a string (the
 * token simply renders to a static LaTeX string), an array of strings and numbers (as for the
 * symbol property, the strings represent static LaTeX code and the numbers indicate where the
 * parsed argument groups of the token should be inserted), or a function returning one of these
 * two previous types (as arguments, this function takes the unparsed argument groups of the
 * token; it will then return the corresponding LaTeX code; this is used for tokens where the
 * specific LaTeX code depends on the arguments).
 * @property {number} importance The importance of this token (between 1 (important) and 4 (not so
 * important)). This value will be used to automatically generate an overview of the available
 * tokens with a certain detail level and for autocompletion.
 * @property {number} type Defines which group this token belongs to. Available groups can be
 * found in symbols.js and include BRACKETS, RELATIONS, etc.
 * @property {number} flags Additional flags. See symbols.js, examples are CLOSING_B, SINGLE_LETTER, 
 * etc.
 */

/**
 * @typedef {object} SymbolTable An object describing all available tokens
 * @property {boolean} valid Whether this table is valid (i.e. no double tokens)
 * @property {Token[]} symbols An array with all the tokens
 */

/**
 * @typedef {object} MathExpression An object describing a parsed math expression
 * @property {number} startIdx This objects represents the part from startIdx to endIdx in the
 * given (unparsed) expression (which is a string)
 * @property {number} endIdx This objects represents the part from startIdx to endIdx in the
 * given (unparsed) expression (which is a string)
 * @property {MathExpression[]} [groups] A list containing all subgroups (in correct order)
 * @property {string} type The type of this expression. Can be: groupList (this object contains
 * a list of subgroups), latex (this object represents a direct LaTeX command), token (this
 * object represents a token from the symbol table), or string (none of these)
 * @property {boolean} inline Whether the represented math structure is single-line, i.e. does
 * not contain sub- or superscripts. Used to determine whether LaTeX grouping parentheses should
 * be used.
 * @property {MathExpression[]} [arguments] A list containing all arguments (in order)
 * @property {number} [tokenID] The index of the represented token in the symbol table
 * (PROCESSED_SYMBOLS.symbols)
 * @property {boolean} [outOfRange] whether this expression contained out of range characters
 */

/**
 * Global variable containing the processed symbol table
 * @type {SymbolTable}
 */
let PROCESSED_SYMBOLS = null;
/**
 * Global variable indicating whether initialization was done
 * @type {boolean}
 */
let PARSER_INITIALIZED = false;

/**
 * Initialize the parser. Should be called before using any of the following functions.
 */
function initParser() {
  PROCESSED_SYMBOLS = prepareSymbols();
  if (!PROCESSED_SYMBOLS.valid)
    console.warn('Symbol table contains duplicates!');
  PARSER_INITIALIZED = true;
}

/**
 * Prepare symbol table for use. Reads symbols from SYMBOL_TABLE in symbols.js. Will be called
 * in initParser() and should not be called manually.
 * @return {SymbolTable} The processed tokens (in the .symbols property) sorted by their .str
 * property (in ascending order). .valid indicates whether the tokens are unique.
 */
function prepareSymbols() {
  if (PARSER_INITIALIZED)
    console.warn('Executing prepareSymbols() even though parser was already initialized!');
  const retObj = { valid: true };
  // getStr extracts a unique string identifying a token in SYMBOL_TABLE: either just the first
  // entry of an element in the table (if it is a string) or the first entry which is a string
  // of the first entry (if the latter is an array)
  const getStr = a => {
    a = a[0];
    if (a instanceof Array) {
      if (a.length == 0)
        return '_ERROR_arrlen_';
      let i = 0;
      while (i < a.length && typeof a[i] !== 'string')
        i++;
      return a[i];
    } else if (typeof a === 'string') {
      return a;
    }
    return '_ERROR_type_';
  };
  const symTab = [...SYMBOL_TABLE]; // clone table
  symTab.sort((a, b) => { // sort by identifying string, ascending
    let c = getStr(a), d = getStr(b);
    if (c < d) return -1;
    else if (c > d) return 1;
    else return 0;
  });
  for (let i = 0; i < symTab.length; i++) { // convert table into better format and check for duplicates
    if (getStr(symTab[i]) === '_ERROR_arrlen_' || getStr(symTab[i]) === '_ERROR_type_') {
      console.warn(`Invalid format for symbol table entry: ${JSON.stringify(symTab[i])}!`)
      retObj.valid = false;
    }
    if (i + 1 < symTab.length && getStr(symTab[i]) === getStr(symTab[i + 1])) {
      console.warn(`${getStr(symTab[i])} appears twice in symbol table!`);
      retObj.valid = false;
    }
    symTab[i] = {
      str: getStr(symTab[i]),
      symbol: symTab[i][0],
      latex: symTab[i][1],
      importance: symTab[i][2],
      type: symTab[i][3],
      flags: (typeof symTab[i][4] === 'number' ? symTab[i][4] : 0),
    };
  }
  retObj.symbols = symTab;
  return retObj;
}

/**
 * Parse a math expression
 * @param {string} expr The expression as a string
 * @param {number} [idx] The index from which processing should start
 * @param {MathExpression[]} [groups] The groups which have been parsed so far on this level
 * @return {MathExpression} The parsed expression. The .endIdx property will indicate how much of
 * the string was parsed.
 */
function parseMath(expr, idx = 0, groups = []) {
  if (!PARSER_INITIALIZED)
    console.warn('Executing parseMath() even though parser was not yet initialized!');
  /** @type {MathExpression} */
  const retObj = {
    startIdx: idx, // incl.
    endIdx: idx, // excl.
    groups,
    type: 'groupList',
    inline: true,
  };
  const symTab = PROCESSED_SYMBOLS.symbols;

  // skip white space
  const skipWhitespace = () => {
    while (idx < expr.length && (expr[idx] === ' ' || expr[idx] === '\n' || expr[idx] === '\r'))
      idx++;
  };
  skipWhitespace();
  // nothing to parse
  if (idx >= expr.length) {
    retObj.endIdx = idx;
    return retObj;
  }

  const isValid = c => (c >= ' ' && c <= '~') || c === '\n' || c === '\r' || c === '\t';
  const isAlpha = c => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
  const isNumeric = c => (c >= '0' && c <= '9');

  // parse a single token starting at index i. Will return an object with startIdx = i,
  // endIdx = last parsed character (exclusive), inline set correctly, and type one of 'latex'
  // (indicating a direct latex command was read), 'token' (a token was parsed, its index will be
  // saved in tokenID), or 'string' (none of these two). outOfRange may be set to true if applicable.
  /** @param {number} i @return {MathExpression} */
  const parseToken = i => {
    let cTok = expr[i], startIdx = i;
    if (!isValid(cTok)) {
      return { startIdx, endIdx: i + 1, type: 'string', inline: false, outOfRange: true };
    } else if (cTok === '\\' && (i + 1 >= expr.length || (expr[i + 1] !== ' ' && expr[i + 1] !== '\n' && expr[i + 1] !== '\r' && expr[i + 1] !== '\t'))) {
      // LaTeX command parse mode!
    } else {
      let minIdx = 0, maxIdx = symTab.length; // minIdx (incl.), maxIdx (excl.):
        // range to which the currently parsed string could belong
      let lastMatchIdx = -1, lastMatchId = -1; // last index at which a full token was matched
        // (excl.) and index of the matched token in the symbol table
      const adapt = () => { // adapt minIdx and maxIdx according to 
        let l = minIdx, r = maxIdx;
        if (symTab[minIdx].str < cTok) {
          while (r - l > 1) { let m = Math.floor((l + r) / 2); if (symTab[m].str < cTok) l = m;
            else r = m; }
          minIdx = r; l = minIdx, r = maxIdx;
        }
        while (r - l > 1) { let m = Math.floor((l + r) / 2);
          if (symTab[m].str.substr(0, cTok.length) === cTok) l = m; else r = m; }
        maxIdx = r;
        if (minIdx < symTab.length && !(symTab[minIdx].str.substr(0, cTok.length) === cTok))
          minIdx = symTab.length;
        if (maxIdx <= minIdx) minIdx = symTab.length;
      };
      while (true) {
        adapt(); // update the range to which cTok could belong
        if (minIdx >= symTab.length) break; // no more matches in symbol table
        if (symTab[minIdx].str === cTok) { // full token match
          if (i + 1 >= expr.length || !(
            (((symTab[minIdx].flags & SINGLE_LETTER) == 0) && isAlpha(expr[i]) && isAlpha(expr[i + 1]))
            || (isNumeric(expr[i]) && isNumeric(expr[i + 1])) )) {
            // if full token match and token can end here (i.e. token cannot end in middle of string
            // of english characters or numbers; exception for english characters: single-letter
            // arguments)
            lastMatchIdx = i + 1;
            lastMatchId = minIdx;
          }
        }
        if (i + 1 >= expr.length) break; // nothing to read anymore
        i++; cTok += expr[i]; // add one more character
        if (!isValid(expr[i])) break;
      }
      if (lastMatchIdx >= 0) { // a token was matched
        if ((symTab[lastMatchId].flags & SINGLE_LETTER) != 0) { // single-letter argument
          if (lastMatchIdx + 1 < expr.length && (isAlpha(expr[lastMatchIdx + 1])
            || isNumeric(expr[lastMatchIdx + 1]))) {
            // single-letter argument applicable => "parse" argument right away and include in
            // return object
            return { startIdx, endIdx: lastMatchIdx + 1, type: 'token', tokenID: lastMatchId,
              inline: (symTab[lastMatchId].flags & NOT_INLINE) == 0,
              arguments: [{
                startIdx: lastMatchIdx, endIdx: lastMatchIdx + 1, type: 'string', inline: true
              }] };
          }
        }
        // return matched token
        return { startIdx, endIdx: lastMatchIdx, type: 'token', tokenID: lastMatchId,
          inline: (symTab[lastMatchId].flags & NOT_INLINE) == 0 };
      } else { // no token was matched, return single character match or string containing only
          // numbers or letters
        i = startIdx + 1;
        let alpha = isAlpha(expr[startIdx]), numeric = isNumeric(expr[startIdx]);
        while ((alpha && i < expr.length && isAlpha(expr[i]))
          || (numeric && i < expr.length && isNumeric(expr[i])))
          i++;
        return { startIdx, endIdx: i, type: 'string', inline: true };
      }
    }
  };

  while (idx < expr.length) {
    const tok = parseToken(idx); idx = tok.endIdx; skipWhitespace();
    if (tok.type === 'token') console.log(`TOKEN: ${symTab[tok.tokenID].str}`);
    else if (tok.type === 'string') console.log(`STRING: ${expr.substring(tok.startIdx, tok.endIdx)}`);
    // console.log(JSON.stringify(tok));
  }
}
