
function prepareSymbols() {
  const retObj = { valid: true };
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
  const symTab = [...SYMBOL_TABLE];
  symTab.sort((a, b) => {
    let c = getStr(a), d = getStr(b);
    if (c < d) return -1;
    else if (c > d) return 1;
    else return 0;
  });
  for (let i = 0; i < symTab.length; i++) {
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

function parseMath(expr, idx = 0, groups = []) {
  while (idx < expr.length && expr[idx] == ' ') {

  }
}
