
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
 * @property {number} dotBracket Index of the dot bracket
 * @property {string} escapeChar The escape character
 * @property {string} stringDelim The string delimiter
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
 * object represents a token from the symbol table), string (none of these), or bracketedGroup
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
 * @property {MathExpression} [openingBracket] Will contain opening bracket for bracketed groups
 * @property {MathExpression} [closingBracket] Will contain closing bracket for bracketed groups
 * @property {boolean} [escChar] Whether the string was preceded by the escape character
 * @property {boolean} [explicitString] Whether the string was surrounded by string delimiters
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
    if (symTab[i].type == BRACKETS && symTab[i].latex === '.') retObj.dotBracket = i;
    if ((symTab[i].flags & BRACKET_QUALIFIER) != 0) {
      if ((symTab[i].flags & OPENING_B) != 0) retObj.leftQ = i;
      else if ((symTab[i].flags & CLOSING_B) != 0) retObj.rightQ = i;
      else retObj.middleQ = i;
    }
    if ((symTab[i].flags & ESC_CHAR) != 0) retObj.escapeChar = symTab[i].str;
    if ((symTab[i].flags & STRING_DELIM) != 0) retObj.stringDelim = symTab[i].str;
    if (symTab[i].str === TO_OF_TO_STR || symTab[i].str === TO_OF_OF_STR) {
      console.warn(`Token used reserved word ${symTab[i].str} for LaTeX ${JSON.stringify(symTab[i].latex)}`);
      retObj.valid = false;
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
    || (typeof retObj.middleQ !== 'number') || (typeof retObj.dotBracket !== 'number'))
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
          if ((symTab[minIdx].flags & ESC_CHAR) != 0) { // escape character
            return { startIdx: i + 1, endIdx: i + 2 <= expr.length ? i + 2 : i + 1, type: 'string',
              inline: true, escChar: true };
          } else if ((symTab[minIdx].flags & STRING_DELIM) != 0) { // string delimiter
            i++; const start = i; const strDelim = symTab[minIdx].symbol;
            while (i < expr.length && (i + strDelim.length > expr.length
              || expr.substr(i, strDelim.length) !== strDelim)) i++;
            return { startIdx: start, endIdx: i, type: 'string',
              inline: true, explicitString: true };
          } else if (i + 1 >= expr.length || !( (isAlpha(expr[i]) && isAlpha(expr[i + 1]))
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
    idx = retObj.endIdx = tok.endIdx + (tok.explicitString ? PROCESSED_SYMBOLS.stringDelim.length : 0); // update index
    if (idx > expr.length) idx = retObj.endIdx = expr.length;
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

  retObj.groups = groups;
  return retObj;
}

/**
 * Group a tokenized math expression according to grouping rules
 * @param {string} expr The original expression as a string
 * @param {MathExpression} tokens A tokenized expression (returned by tokenizeMath)
 * @param {boolean} [log] Whether to log the result in the console
 * @return {MathExpression} The grouped tokens
 */
function groupTokens(expr, tokens, log = false) {
  const tokGr = tokens.groups;
  const symTab = PROCESSED_SYMBOLS.symbols;

  // returns an empty group
  const emptyGroup = idx => {
    return {
      startIdx: idx,
      endIdx: idx,
      groups: [],
      type: 'groupList',
      inline: true,
    };
  };

  // adapt the return object: elems contains a list of parsed groups
  const adaptRet = (retObj, elems) => {
    if (elems.length == 0)
      retObj.elem = emptyGroup(0);
    else if (elems.length == 1)
      retObj.elem = elems[0];
    else
      retObj.elem = {
        startIdx: elems[0].startIdx,
        endIdx: elems[elems.length - 1].endIdx,
        groups: elems,
        type: 'groupList',
        inline: true,
      };
  }

  // simply parse a group
  const parseGroup = i => {
    let startIdx = i, retObj = { elem: null, startIdx, endIdx: startIdx }, elems = [];
    while (i < tokGr.length) {
      const group = parseWhitespaceGroup(i);
      if (i == group.endIdx) break;
      i = group.endIdx;
      elems.push(group.elem);
    }
    adaptRet(retObj, elems); retObj.endIdx = i;
    return retObj;
  };

  // parse a group which is not separated by whitespace
  const parseWhitespaceGroup = i => {
    let startIdx = i, retObj = { elem: null, startIdx, endIdx: startIdx };
    let elems = [];
    do {
      if (typeof tokGr[i].bracket === 'number') {
        if (tokGr[i].bracket == OPENING_B) { // opening bracket: parse subgroup
          let openingB = tokGr[i]; i++;
          const group = (i < tokGr.length) ? parseGroup(i) : {
            elem: emptyGroup(tokGr[i - 1].endIdx), startIdx: i, endIdx: i
          };
          i = group.endIdx; let closingB;
          // if i < tokGr.length, then tokGr[i] will be a closing bracket (otherwise, parsing of
          // the group would have continued)
          if (i >= tokGr.length || (tokGr[i].type === 'token' && !tokGr[i].qualifierRef
            && symTab[tokGr[i].tokenID].correspondingBracket >= 0
            && (openingB.type !== 'token'
              || symTab[tokGr[i].tokenID].correspondingBracket != openingB.tokenID)) ||
            (openingB.type === 'token' && !openingB.qualifierRef
            && symTab[openingB.tokenID].correspondingBracket >= 0
            && (tokGr[i].type !== 'token'
              || symTab[openingB.tokenID].correspondingBracket != tokGr[i].tokenID))) {
            // in this case, the bracket is not closed correctly; insert dummy closing bracket
            closingB = {
              startIdx: group.elem.endIdx, endIdx: group.elem.endIdx, bracket: CLOSING_B,
              type: 'token', tokenID: PROCESSED_SYMBOLS.dotBracket, inline: true,
              qualifierRef: { startIdx: group.elem.endIdx, endIdx: group.elem.endIdx, type: 'token',
                tokenID: PROCESSED_SYMBOLS.rightQ, inline: true }
            };
            if (openingB.type === 'token' && !openingB.qualifierRef
              && symTab[openingB.tokenID].correspondingBracket >= 0) {
              closingB = {
                startIdx: group.elem.endIdx, endIdx: group.elem.endIdx, bracket: CLOSING_B,
                type: 'token', tokenID: symTab[openingB.tokenID].correspondingBracket, inline: true,
              };
            }
          } else {
            // in this case, the bracket is closed correctly
            closingB = tokGr[i];
            i++;
          }
          elems.push({
            startIdx: openingB.startIdx, endIdx: closingB.endIdx, arguments: [group.elem],
            type: 'bracketedGroup', inline: true,
            openingBracket: openingB, closingBracket: closingB
          });
          continue;
        } else if (tokGr[i].bracket == CLOSING_B) { // closing bracket: stop subgroup parsing
          adaptRet(retObj, elems); retObj.endIdx = i;
          return retObj;
        }
      }
      elems.push(tokGr[i]);
      i++;
    } while (i < tokGr.length && !tokGr[i].wSpaceSkip)
    adaptRet(retObj, elems); retObj.endIdx = i;
    return retObj;
  };

  // parse tokens
  let idx = 0, elems = []; const retObj = { startIdx: 0 };
  while (idx < tokGr.length) {
    const group = parseGroup(idx); idx = group.endIdx; elems.push(group.elem);
    if (idx < tokGr.length) { // a closing bracket could not be parsed
      // insert dummy opening bracket
      let openingB;
      if (tokGr[idx].type === 'token' && !tokGr[idx].qualifierRef
        && symTab[tokGr[idx].tokenID].correspondingBracket >= 0) {
        openingB = {
          startIdx: elems[0].startIdx, endIdx: elems[0].startIdx, bracket: OPENING_B,
          type: 'token', tokenID: symTab[tokGr[idx].tokenID].correspondingBracket, inline: true,
        };
      } else {
        openingB = {
          startIdx: elems[0].startIdx, endIdx: elems[0].startIdx, bracket: OPENING_B,
          type: 'token', tokenID: PROCESSED_SYMBOLS.dotBracket, inline: true,
          qualifierRef: { startIdx: elems[0].startIdx, endIdx: elems[0].startIdx, type: 'token',
            tokenID: PROCESSED_SYMBOLS.leftQ, inline: true }
        };
      }
      adaptRet(retObj, elems);
      elems = [{
        startIdx: openingB.startIdx, endIdx: tokGr[idx].endIdx, arguments: [retObj.elem],
        type: 'bracketedGroup', inline: true,
        openingBracket: openingB, closingBracket: tokGr[idx]
      }];
      idx++;
    }
  }
  adaptRet(retObj, elems);

  if (log) {
    console.log(`groupTokens(${expr})`);
    const printElem = el => {
      if (el.type === 'bracketedGroup')
        return [`[ ${printElem(el.arguments[0])[0]} ]`, true];
      else if (el.type === 'groupList') {
        let strs = [], multilevel = false;
        for (let i = 0; i < el.groups.length; i++) {
          const [str, multi] = printElem(el.groups[i]);
          strs.push(str); multilevel = multilevel || multi;
        }
        return [multilevel ? `( ${strs.join(' )( ')} )` : strs.join(', '), true];
      } else if (el.type === 'string' || el.type === 'latex')
        return [expr.substring(el.startIdx, el.endIdx), false];
      else if (el.type === 'token')
        return [symTab[el.tokenID].str, false];
    };
    console.log(printElem(retObj.elem)[0]);
  }

  return retObj.elem;
}

/**
 * Apply the arguments to tokens requiring them
 * @param {string} expr The original expression as a string
 * @param {MathExpression} baseGroup The global expression object (as returned by groupTokens)
 * @param {boolean} [log] Whether to log the result in the console
 * @return {MathExpression} The new expression with arguments correctly applied
 */
function applyArguments(expr, baseGroup, log = false) {
  // TODO: to of group!
  const symTab = PROCESSED_SYMBOLS.symbols;

  // returns an empty group
  const emptyGroup = idx => {
    return {
      startIdx: idx,
      endIdx: idx,
      groups: [],
      type: 'groupList',
      inline: true,
    };
  };

  // apply arguments
  if (baseGroup.type === 'bracketedGroup')
    applyArguments(expr, baseGroup.arguments[0]);
  else if (baseGroup.type === 'groupList') {

    // ========== part 1: parse to-of-groups (right to left!) ==========
    let ofStack = [], toStack = [], ofIdx = -1, toIdx = -1;
    for (let j = baseGroup.groups.length - 1; j >= 0; j--) {
      const group = baseGroup.groups[j];
      if (group.type === 'token' && (symTab[group.tokenID].symbol instanceof Array
          && symTab[group.tokenID].symbol.length == 2 && symTab[group.tokenID].symbol[1] === TO_OF_GROUP)) {
        // this token expects a to-of-group
        const getElem = stack => {
          if (stack.length == 1) return stack[0];
          const ret = {
            startIdx: stack[stack.length - 1].startIdx,
            endIdx: stack[0].endIdx,
            groups: [],
            type: 'groupList',
            inline: true,
          };
          while (stack.length > 0) ret.groups.push(stack.pop());
          return ret;
        };
        group.arguments = [undefined, undefined];
        if (toIdx == -1 && ofIdx >= 0) { // only one argument
          if (ofStack.length > 0) { group.arguments[0] = getElem(ofStack); applyArguments(expr, group.arguments[0]); }
          baseGroup.groups.splice(j + 1, ofIdx - j);
        } else if (ofIdx == -1 && toIdx >= 0) { // should not be used with to but without of, but parse anyway
          while (baseGroup.groups.length - 1 > toIdx) ofStack.push(baseGroup.groups.pop());
          if (toStack.length > 0) { group.arguments[0] = getElem(toStack); applyArguments(expr, group.arguments[0]); }
          if (ofStack.length > 0) { group.arguments[1] = getElem(ofStack); applyArguments(expr, group.arguments[1]); }
          baseGroup.groups.splice(j + 1, baseGroup.groups.length - 1 - j);
        } else if (toIdx >= 0 && ofIdx >= 0) { // both arguments are given
          if (toStack.length > 0) { group.arguments[0] = getElem(toStack); applyArguments(expr, group.arguments[0]); }
          if (ofStack.length > 0) { group.arguments[1] = getElem(ofStack); applyArguments(expr, group.arguments[1]); }
          baseGroup.groups.splice(j + 1, ofIdx - j);
        }
        ofIdx = -1; toIdx = -1; ofStack = []; toStack = [];
      } else if (group.type === 'string' && expr.substring(group.startIdx, group.endIdx) === TO_OF_TO_STR) {
        toIdx = j; toStack = [];
      } else if (group.type === 'string' && expr.substring(group.startIdx, group.endIdx) === TO_OF_OF_STR) {
        ofIdx = j; toIdx = -1; ofStack = []; toStack = [];
      } else {
        if (toIdx >= 0) toStack.push(group);
        else if (ofIdx >= 0) ofStack.push(group);
      }
    }

    // ========== part 2: apply standard arguments ==========
    const newGroupList = [];
    for (let j = 0; j < baseGroup.groups.length; j++) { // iterate through all group elements
      const group = baseGroup.groups[j];
      if (group.type === 'token' && !(group.arguments instanceof Array && group.arguments.length > 0)) {
        // if the element is a token expecting arguments
        const tok = symTab[group.tokenID].symbol; let beforeCnt = 0, afterCnt = 0, bef = true;
        if (tok instanceof Array) {
          // determine number of expected arguments before and after token keyword
          for (let i = 0; i < tok.length; i++) {
            if (typeof tok[i] === 'string') bef = false;
            else {
              if (bef) beforeCnt++;
              else afterCnt++;
            }
          }
        }
        const beforeArgs = [];
        while (beforeCnt > 0) {
          // extract arguments before keyword from groups which were already parsed
          if (newGroupList.length > 0) beforeArgs.push(newGroupList.pop());
          else beforeArgs.push(emptyGroup(group.endIdx));
          beforeCnt--;
        }
        const afterArgs = [];
        while (afterCnt > 0) {
          // extract arguments after keyword from groups which follow
          if (baseGroup.groups.length - j - 1 > 0) {
            applyArguments(expr, baseGroup.groups[j + 1]);
            afterArgs.push(baseGroup.groups.splice(j + 1, 1)[0]);
          } else afterArgs.push(emptyGroup(group.endIdx));
          afterCnt--;
        }
        if (beforeArgs.length + afterArgs.length > 0) { // adapt .arguments array
          group.arguments = [];
          while (beforeArgs.length > 0) group.arguments.push(beforeArgs.pop());
          for (let i = 0; i < afterArgs.length; i++) group.arguments.push(afterArgs[i]);
        }
      } else
        applyArguments(expr, group); // this token / group doesn't expect arguments; applyArguments recursively
      newGroupList.push(group); // add adapted group to group list
    }
    baseGroup.groups = newGroupList;
    for (let j = 0; j <  baseGroup.groups.length; j++) { // check whether the resulting group is inline
      if (!baseGroup.groups[j].inline) {
        baseGroup.inline = false;
        break;
      }
    }

  } else if (baseGroup.type === 'string' || baseGroup.type === 'latex') {
    // nothing to do for strings or direct LaTeX commands
  } else if (baseGroup.type === 'token') {
    // token, but not as part of a groupList => no arguments available on this level => fill with empty arguments
    if (baseGroup.arguments instanceof Array && baseGroup.arguments.length > 0) {
      // nothing to do if agruments already set
    } else if (symTab[baseGroup.tokenID].symbol instanceof Array
      && symTab[baseGroup.tokenID].symbol.length == 2 && symTab[baseGroup.tokenID].symbol[1] === TO_OF_GROUP) {
      baseGroup.arguments = [undefined, undefined];
      // set arguments to undefined for to-of-group
    } else {
      const tok = symTab[baseGroup.tokenID].symbol; let cnt = 0;
      if (tok instanceof Array) {
        for (let i = 0; i < tok.length; i++) {
          if (typeof tok[i] === 'number') cnt++;
        }
      }
      if (cnt > 0) {
        baseGroup.arguments = [];
        for (let i = 0; i < cnt; i++)
          baseGroup.arguments.push(emptyGroup(baseGroup.endIdx));
      }
    }
  }

  if (log) {
    console.log(`applyArguments(${expr})`);
    const printElem = el => {
      if (el.type === 'bracketedGroup')
        return `${printElem(el.openingBracket)} ${printElem(el.arguments[0])} ${printElem(el.closingBracket)}`;
      else if (el.type === 'groupList') {
        let strs = [];
        for (let i = 0; i < el.groups.length; i++)
          strs.push(printElem(el.groups[i]));
        return strs.join(' ');
      } else if (el.type === 'string' || el.type === 'latex')
        return expr.substring(el.startIdx, el.endIdx);
      else if (el.type === 'token') {
        let sym = symTab[el.tokenID].latex;
        if (typeof sym === 'function') {
          const argStrs = [];
          for (let i = 0; el.arguments instanceof Array && i < el.arguments.length; i++)
            argStrs[i] = expr.substring(el.arguments[i].startIdx, el.arguments[i].endIdx);
          sym = sym(...argStrs);
        }
        if (sym instanceof Array) {
          let ret = '';
          for (let i = 0; i < sym.length; i++) {
            if (typeof sym[i] === 'string') ret += sym[i];
            else {
              if (sym[i] == TO_OF_GROUP) {
                if (el.arguments[0])
                  ret += '_{' + printElem(el.arguments[0]) + '}';
                if (el.arguments[1])
                  ret += '^{' + printElem(el.arguments[1]) + '}';
              } else
                ret += printElem(el.arguments[ sym[i] ]);
            }
          }
          return ret;
        } else
          return sym;
      }
    };
    console.log(printElem(baseGroup));
  }

  return baseGroup;
}

/**
 * Generate the LaTeX code
 * @param {string} expr The original expression as a string
 * @param {MathExpression} baseGroup The global expression object (as returned by applyArguments)
 * @param {boolean} [insertSpaces] Whether to insert spaces for better readability
 * @param {boolean} [noGroupingReq] Whether grouping is necessary for top level element
 * @return {string} The corresponding latex code
 */
function generateLatex(expr, baseGroup, insertSpaces = false, noGroupingReq = false) {
  const symTab = PROCESSED_SYMBOLS.symbols;
  const isAlpha = c => (c >= 'a' && c <= 'z') || (c >= 'A' && c <= 'Z');
  const isNumeric = c => (c >= '0' && c <= '9');
  // safely join two strings (in particular, letters should be separated by space if they belong to different tokens)
  const safeJoin = (a, b) => {
    if (a.length > 0 && b.length > 0) {
      if ((isAlpha(a[a.length - 1]) && isAlpha(b[0]))
        || (isNumeric(a[a.length - 1]) && isNumeric(b[0])))
        a += ' ';
    }
    a += b;
    return a;
  };

  if (baseGroup.type === 'bracketedGroup') { // just print brackets and group content
    const middleStr = generateLatex(expr, baseGroup.arguments[0], insertSpaces, true);
    const sp = insertSpaces && middleStr.length >= 20 ? ' ' : '';
    return safeJoin(safeJoin(generateLatex(expr, baseGroup.openingBracket, insertSpaces, noGroupingReq) + sp,
      middleStr), sp + generateLatex(expr, baseGroup.closingBracket, insertSpaces, noGroupingReq));
  } else if (baseGroup.type === 'groupList') {
    let ret = '';
    for (let i = 0; i < baseGroup.groups.length; i++) // print all group elements in order
      ret = safeJoin(ret, generateLatex(expr, baseGroup.groups[i], insertSpaces));
    return ret;
  } else if (baseGroup.type === 'string' || baseGroup.type === 'latex') // simply print original string
    return expr.substring(baseGroup.startIdx, baseGroup.endIdx);
  else if (baseGroup.type === 'token') {
    const sp = insertSpaces && (symTab[baseGroup.tokenID].type === RELATIONS
      || symTab[baseGroup.tokenID].type === OPERATORS || symTab[baseGroup.tokenID].type === ARROWS
      || (symTab[baseGroup.tokenID].type === BRACKETS && (
        (symTab[baseGroup.tokenID].latex === '<' && (symTab[baseGroup.tokenID].flags & DEFAULT_B) == 0 && !baseGroup.qualifierRef)
        || (symTab[baseGroup.tokenID].latex === '>' && (symTab[baseGroup.tokenID].flags & DEFAULT_B) == 0 && !baseGroup.qualifierRef)
      ))
      || symTab[baseGroup.tokenID].latex === '&' || symTab[baseGroup.tokenID].latex === '\\\\') ? ' ' : '';
    let sym = symTab[baseGroup.tokenID].latex; let str = '';
    if (typeof sym === 'function') { // LaTeX code depends on arguments; run function with args to get LaTeX code
      const argStrs = [];
      for (let i = 0; baseGroup.arguments instanceof Array && i < baseGroup.arguments.length; i++)
        argStrs[i] = expr.substring(baseGroup.arguments[i].startIdx, baseGroup.arguments[i].endIdx);
      sym = sym(...argStrs);
    }
    if (sym instanceof Array) { // token with arguments
      let ret = '';
      let nGrReq = true, manualBrAdd = false; // nGrReq: no grouping required, manualBrAdd: manually add brackets
      if (sym.length == 4 && sym[0] == 0 && (sym[1] === '^{' || sym[1] === '_{') && sym[2] == 1 && sym[3] == '}') {
        let argIsSubscript = false; // will be set to true if the argument is a subscript and this is the supscript operator
        if (sym[1] === '^{' && baseGroup.arguments[0].type === 'token') {
          const sym2 = symTab[baseGroup.arguments[0].tokenID].latex;
          if ((sym2 instanceof Array) && sym2.length == 4 && sym2[0] == 0 && sym2[1] === '_{' && sym2[2] == 1 && sym2[3] == '}')
            argIsSubscript = true;
        }
        if (!argIsSubscript) {
          if (!baseGroup.arguments[0].inline)
            manualBrAdd = true;
          else if (baseGroup.arguments[0].type === 'bracketedGroup' && !baseGroup.arguments[0].arguments[0].inline)
            nGrReq = false;
        }
      }
      for (let i = 0; i < sym.length; i++) { // create LaTeX code by inserting parsed arguments
        if (typeof sym[i] === 'string') ret = safeJoin(ret, sym[i]);
        else {
          if (sym[i] == TO_OF_GROUP) {
            if (baseGroup.arguments[0])
              ret = safeJoin(ret, '_{' + generateLatex(expr, baseGroup.arguments[0], insertSpaces, true) + '}');
            if (baseGroup.arguments[1])
              ret = safeJoin(ret, '^{' + generateLatex(expr, baseGroup.arguments[1], insertSpaces, true) + '}');
          } else {
            const opBr = manualBrAdd && sym[i] == 0 ? '{' : '';
            const clBr = manualBrAdd && sym[i] == 0 ? '}' : '';
            ret = safeJoin(ret, opBr + generateLatex(expr, baseGroup.arguments[ sym[i] ], insertSpaces, nGrReq) + clBr);
          }
        }
      }
      str = ret;
    } else
      str = sym;
    if (typeof baseGroup.bracket === 'number') { // special bracket cases
      if (!baseGroup.qualifierRef && (symTab[baseGroup.tokenID].flags & GROUPING_B) != 0) {
        // grouping bracket case
        if ((symTab[baseGroup.tokenID].flags & OPENING_B) != 0) str = '{';
        else str = '}';
        if (noGroupingReq) str = '';
      } else if (baseGroup.qualifierRef) { // possibly add bracket qualifier
        const id = baseGroup.qualifierRef.tokenID;
        str = safeJoin(symTab[id].latex, str);
      }
    }
    return `${sp}${str}${sp}`;
  }
}

/**
 * Generate LaTeX code from a math expression given as a string
 * @param {string} expr The math expression as a string
 * @param {boolean} [insertSpaces] Whether to insert spaces for better readability
 * @param {boolean} [log] Whether to log the result in the console
 * @return {string} The corresponding latex code
 */
function parseMath(expr, insertSpaces = false, log = false) {
  const tok = tokenizeMath(expr, log);
  const grp = groupTokens(expr, tok, log);
  const gra = applyArguments(expr, grp, log);
  return generateLatex(expr, gra, insertSpaces);
}