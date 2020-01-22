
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
    console.log(getStr(symTab[i]));
    if (i + 1 < symTab.length && getStr(symTab[i]) === getStr(symTab[i + 1])) {
      console.warn(`${getStr(symTab[i])} appears twice in symbol table!`);
      retObj.valid = false;
    }
  }
  retObj.symbols = symTab;
  return retObj;
}

function parseMath(expr) {
  
}
