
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
 * @property {number} correspondingBracket Index of the only corresponding opening / closing bracket
 * in the symbol table. -1 indicates that this property is not applicable or there is no single
 * corresponding bracket.
 */

/**
 * @typedef {object} SymbolTable An object describing all available tokens
 * @property {boolean} valid Whether this table is valid (i.e. no double tokens)
 * @property {Token[]} symbols An array with all the tokens
 * @property {number} leftQ Index of left bracket qualifier
 * @property {number} middleQ Index of middle bracket qualifier
 * @property {number} rightQ Index of right bracket qualifier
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
 * @property {boolean} [outOfRange] Whether this expression contained out of range characters
 * @property {boolean} [unexpected] Whether this expression is unexpected here (but was still
 * parsed)
 * @property {number} [bracket] For brackets: one of CLOSING_B, OPENING_B or MIDDLE_B, indicating
 * if this bracket was qualified as closing, opening or middle
 * @property {MathExpression} [qualifierRef] For brackets: reference to the qualifier
 * @property {boolean} [wSpaceSkip] Whether expression was preceded by whitespace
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
    console.warn('Symbol table contains duplicates or no bracket qualifiers!');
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
      correspondingBracket: (typeof symTab[i][5] === 'string' ? symTab[i][5] : -1),
    };
    if ((symTab[i].flags & BRACKET_QUALIFIER) != 0) {
      if ((symTab[i].flags & OPENING_B) != 0) retObj.leftQ = i;
      else if ((symTab[i].flags & CLOSING_B) != 0) retObj.rightQ = i;
      else retObj.middleQ = i;
    }
  }
  const findIdx = str => { // find a certain token in the symbol table
    let l = 0, r = symTab.length;
    if (symTab[l].str < str) {
      while (r - l > 1) { let m = Math.floor((l + r) / 2); if (symTab[m].str < str) l = m;
        else r = m; }
    }
    if (r < symTab.length && symTab[r].str === str) return r;
    return -1;
  };
  for (let i = 0; i < symTab.length; i++) { // determine only corresponding brackets if applicable
    if (typeof symTab[i].correspondingBracket === 'string')
      symTab[i].correspondingBracket = findIdx(symTab[i].correspondingBracket);
  }
  retObj.symbols = symTab;
  if ((typeof retObj.leftQ !== 'number') || (typeof retObj.rightQ !== 'number')
    || (typeof retObj.middleQ !== 'number'))
    retObj.valid = false;
  return retObj;
}

/**
 * Tokenize a math expression
 * @param {string} expr The expression as a string
 * @param {boolean} [log] Whether to log the result in the console
 * @return {MathExpression} The tokenized expression (in .groups)
 */
function tokenizeMath(expr, log = false) {
  if (!PARSER_INITIALIZED)
    console.warn('Executing parseMath() even though parser was not yet initialized!');
  let idx = 0; // index in string
  /** @type {MathExpression} */
  const retObj = {
    startIdx: idx, // incl.
    endIdx: idx, // excl.
    groups: [],
    type: 'groupList',
    inline: true,
  };
  const symTab = PROCESSED_SYMBOLS.symbols;
  const groups = [];

  // skip white space
  const skipWhitespace = () => {
    while (idx < expr.length && (expr[idx] === ' ' || expr[idx] === '\n' || expr[idx] === '\r'))
      idx++;
  };
  skipWhitespace();
  retObj.startIdx = retObj.endIdx = idx;
  // nothing to parse
  if (idx >= expr.length)
    return retObj;

  const isValid = c => (c >= ' ' && c <= '~') || c === '\n' || c === '\r' || c === '\t';
  const isAlpha = c => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
  const isNumeric = c => (c >= '0' && c <= '9');

  // ============================================= Token parsing =============================================
  // parse a single token starting at index i. Will return an object with startIdx = i,
  // endIdx = last parsed character (exclusive), inline set correctly, and type one of 'latex'
  // (indicating a direct latex command was read), 'token' (a token was parsed, its index will be
  // saved in tokenID), or 'string' (none of these two). outOfRange may be set to true if applicable.
  /** @param {number} i @return {MathExpression} */
  const parseToken = i => {
    let cTok = expr[i], startIdx = i;
    if (!isValid(cTok)) {
      return { startIdx, endIdx: i + 1, type: 'string', inline: false, outOfRange: true };
    } else if (cTok === '\\' && i + 1 < expr.length && expr[i + 1] !== ' ' && expr[i + 1] !== '\n' && expr[i + 1] !== '\r' && expr[i + 1] !== '\t') {
      // LaTeX command parse mode!
      if (!isAlpha(expr[i + 1])) // next character is no letter: single character command
        return { startIdx, endIdx: i + 2, type: 'latex', inline: true };
      while (i + 1 < expr.length && isAlpha(expr[i + 1])) i++;
      return { startIdx, endIdx: i + 1, type: 'latex', inline: true };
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
          if (i + 1 >= expr.length || !( (isAlpha(expr[i]) && isAlpha(expr[i + 1]))
            || (isNumeric(expr[i]) && isNumeric(expr[i + 1])) ) || (
            (symTab[minIdx].flags & SINGLE_LETTER) != 0 && (i + 1 < expr.length
              && ( (isAlpha(expr[i + 1]) && (i + 2 >= expr.length || !isAlpha(expr[i + 2])))
              || (isNumeric(expr[i + 1]) && (i + 2 >= expr.length || !isNumeric(expr[i + 2]))) )))) {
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
          if (lastMatchIdx < expr.length && ( (isAlpha(expr[lastMatchIdx]) &&
              (lastMatchIdx + 1 >= expr.length || !isAlpha(expr[lastMatchIdx + 1])))
            || (isNumeric(expr[lastMatchIdx])
              && (lastMatchIdx + 1 >= expr.length || !isNumeric(expr[lastMatchIdx + 1]))) )) {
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

  // ============================================= Actual expression parsing =============================================
  let skippedW = true; let lastBracketQualif = -1; // whether white space was skipped, and whether
    // the last token was a bracket qualifier (-1 if not; otherwise OPENING_B, CLOSING_B or MIDDLE_B)
  while (idx < expr.length) { // as long as there is still something to parse
    const tok = parseToken(idx); // parse next token
    idx = retObj.endIdx = tok.endIdx; // update index
    tok.wSpaceSkip = skippedW;

    // Bracket special cases
    if (lastBracketQualif != -1) { // if last token was bracket qualifier
      if (tok.type === 'token' && (symTab[tok.tokenID].type != BRACKETS
        || (symTab[tok.tokenID].flags & BRACKET_QUALIFIER) != 0)) {
        // this token is definitely not a bracket, convert the last token back to a simple string
        groups[groups.length - 1].type = 'string';
      } else {
        if (tok.type !== 'token' && tok.type !== 'latex')
          tok.unexpected = true; // brackets are usually listed in symTab or should at least be some LaTeX code
        tok.bracket = lastBracketQualif; // save correct qualification in current token
        const addTok = groups.pop();
        tok.qualifierRef = addTok; // save reference to bracket in last token
        tok.wSpaceSkip = addTok.wSpaceSkip; addTok.wSpaceSkip = false;
      }
    } else if (tok.type === 'token' && ((symTab[tok.tokenID].flags & DEFAULT_B) != 0
      || (symTab[tok.tokenID].flags & DEFAULT2_B) != 0 || (symTab[tok.tokenID].flags & GROUPING_B) != 0)) {
      // not preceded by bracket qualifier, but \left, \right or \midd should be inserted by default
      // (but only for DEFAULT_B type, DEFAULT2_B and GROUPING_B require special treatment)
      const qualifType = (symTab[tok.tokenID].flags & OPENING_B) != 0 ? OPENING_B : CLOSING_B;
      const tokID = qualifType == OPENING_B ? PROCESSED_SYMBOLS.leftQ : PROCESSED_SYMBOLS.rightQ;
      const addTok = { startIdx: tok.startIdx, endIdx: tok.startIdx, type: 'token',
        tokenID: tokID, inline: true, wSpaceSkip: false };
      tok.qualifierRef = (symTab[tok.tokenID].flags & DEFAULT_B) != 0 ? addTok : null;
      tok.bracket = qualifType;
    }

    skipWhitespace(); if (idx > retObj.endIdx) skippedW = true; else skippedW = false;
    lastBracketQualif = -1;

    // Bracket special cases
    if (tok.type === 'token' && (symTab[tok.tokenID].flags & BRACKET_QUALIFIER) != 0) {
      if (skippedW || idx >= expr.length || (isAlpha(expr[idx]) || isNumeric(expr[idx])))
        tok.type = 'string'; // not a bracket qualifier if followed by whitespace or alphanumeric
      else {
        if ((symTab[tok.tokenID].flags & OPENING_B) != 0) lastBracketQualif = OPENING_B;
        else if ((symTab[tok.tokenID].flags & CLOSING_B) != 0) lastBracketQualif = CLOSING_B;
        else lastBracketQualif = MIDDLE_B;
      }
    }

    groups.push(tok); // add token to group list
  }

  if (log) {
    console.log(`tokenizeMath(${expr}):`);
    let res = '';
    for (let i = 0; i < groups.length; i++) {
      if (i > 0) res += ', ';
      if ((i + 1) % 5 == 0) res += '\n';
      let tok = groups[i];
      if (tok.type === 'token') {
        res += `TOK[ ${symTab[tok.tokenID].str} ]`;
        if ((symTab[tok.tokenID].flags & SINGLE_LETTER) != 0 && tok.arguments)
          res += expr.substring(tok.arguments[0].startIdx, tok.arguments[0].endIdx);
        if (tok.qualifierRef)
          res += symTab[tok.qualifierRef.tokenID].str;
      } else if (tok.type === 'string') res += `STR[ ${expr.substring(tok.startIdx, tok.endIdx)} ]`;
      else if (tok.type === 'latex') res += `TEX[ ${expr.substring(tok.startIdx, tok.endIdx)} ]`;
    }
    console.log(res);
  }

  return groups;
}

/**
 * Group a tokenized math expression according to grouping rules
 * @param {MathExpression} tokens A tokenized expression (returned by tokenizeMath)
 * @param {boolean} [log] Whether to log the result in the console
 * @return {MathExpression} The grouped tokens
 */
function groupTokens(tokens, log = false) {
}