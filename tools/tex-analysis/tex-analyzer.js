const fs = require('fs');
const path = require('path');
const searchFolder = '../../Studium/';

console.log('============================== TeX Analyzer ==============================');
console.log('Analyzes commonly used math expressions in .tex files.');
console.log(`Searching directory: ${searchFolder}...`);
console.log('');
console.log('Results:');

let fileCounter = 0;
let matchCounter = 0;
let directoryCounter = 0;
let mintedCounter = 0;
let inkscapeCounter = 0;
let gitCounter = 0;
let vsCodeCounter = 0;
const statistics = {
  frequencies: {},
  commands: {},
  totalCmds: 0,
  totalChar: 0,
  nonWhitespace: 0,
  charList: [],
  cmdList: [],
};

function checkFolder(basePath) {
  directoryCounter++;
  const files = fs.readdirSync(basePath);
  files.forEach((file) => {
    const cPath = path.join(basePath, file);
    const stat = fs.statSync(cPath);
    const nSplit = file.split(/\./g);
    if (file == 'parity-learning') {
      console.log('Skipped parity-learning.');
    } else if (file == 'FunktionalePUndVerifikation') {
      console.log('Skipped FunktionalePUndVerifikation.');
    } else if (file.substr(0, 7) == '_minted') {
      mintedCounter++;
    } else if (file == 'svg-inkscape') {
      inkscapeCounter++;
    } else if (nSplit[nSplit.length - 1] == 'git') {
      gitCounter++;
    } else if (nSplit[nSplit.length - 1] == 'vscode') {
      vsCodeCounter++;
    } else if (stat.isFile()) {
      if (nSplit[nSplit.length - 1] == 'tex') {
        fileCounter++;
        const content = fs.readFileSync(cPath, 'utf8');
        let regex = /\\begin{(align\*?|gather\*?)}((?:.|\r|\n)*?)\\end{\1}|(\$\$?)((?:.|\r|\n)*?)\3/gm;
        let match;
        while ((match = regex.exec(content)) !== null) {
          const matchText = (typeof match[2] === 'undefined') ? match[4] : match[2];
          matchCounter++;
          let cmdMode = false, cmdStr = '';
          for (let i = 0; i < matchText.length; i++) {
            statistics.totalChar++;
            if (matchText[i] != ' ' && matchText[i] != '\r' && matchText[i] != '\n' && matchText[i] != '\t')
              statistics.nonWhitespace++;
            if (typeof statistics.frequencies[matchText[i]] !== 'number') {
              statistics.frequencies[matchText[i]] = 0;
              statistics.charList.push(matchText[i]);
            }
            statistics.frequencies[matchText[i]]++;
            let enterCmd = true;
            if (cmdMode) {
              if (matchText[i].search(/[a-zA-Z]/g) != -1) cmdStr += matchText[i];
              else {
                if (cmdStr == '') cmdStr = matchText[i];
                if (cmdStr == 'left' || cmdStr == 'right' || cmdStr == 'midd') {
                  cmdStr += matchText[i];
                  if (matchText[i] == '\\' && i + 1 < matchText.length) {
                    cmdStr += matchText[i + 1];
                    if (matchText[i + 1].search(/[a-zA-Z]/g) != -1) {
                      let j = 2;
                      while (i + j < matchText.length && matchText[i + j].search(/[a-zA-Z]/g) != -1) {
                        cmdStr += matchText[i + j];
                        j++;
                      }
                    }
                    enterCmd = false;
                  }
                }
                if (typeof statistics.commands[cmdStr] !== 'number') {
                  statistics.commands[cmdStr] = 0;
                  statistics.cmdList.push(cmdStr);
                }
                statistics.commands[cmdStr]++;
                statistics.totalCmds++;
                cmdStr = '';
                cmdMode = false;
              }
            }
            if (enterCmd && matchText[i] == '\\') cmdMode = true;
          }
        }
      }
    } else if (stat.isDirectory()) {
      checkFolder(cPath);
    }
  });
}

function printStats() {
  const printFreq = num => {
    num = Math.round(num * 100 * 1000) / 1000;
    let str = `${num}`.split('.');
    if (str.length == 1) str.push('');
    while (str[0].length < 3) str[0] = ` ${str[0]}`;
    while (str[1].length < 3) str[1] += '0';
    return str.join('.');
  };
  console.log('');
  console.log(`Characters: ${statistics.totalChar}, non-whitespace characters: ${statistics.nonWhitespace}`);
  console.log(`Different characters: ${statistics.charList.length}, different commands: ${statistics.cmdList.length}`);
  console.log('');

  // character log
  const charMax = 10;
  let logArr = [];
  for (let i = 0; i < statistics.charList.length; i++) {
    const c = statistics.charList[i];
    let logStr = `Character ${(c == ' ' ? 'space' : (c == '\r' ? '\\r' : (c == '\n' ? '\\n' : (c == '\t' ? '\\t' : c))))}`;
    while (logStr.length < 16) logStr += ' ';
    const addendum = (c != ' ' && c != '\r' && c != '\n' && c != '\t') ? `, Frequency under non-whitespace: ${printFreq(statistics.frequencies[c] / statistics.nonWhitespace)} %` : '';
    logArr.push([`${logStr}Frequency: ${printFreq(statistics.frequencies[c] / statistics.totalChar)} %${addendum}`, statistics.frequencies[c],
      (c == ' ' ? 'space' : (c == '\r' ? '\\r' : (c == '\n' ? '\\n' : (c == '\t' ? '\\t' : c))))]);
  }
  logArr.sort((a, b) => b[1] - a[1]);
  if (logArr.length > charMax) console.log(`Only printing ${charMax} most common charactes in all details; summary after that.`);
  for (let i = 0; i < logArr.length && i < charMax; i++)
    console.log(logArr[i][0]);
  for (let i = charMax; i < logArr.length; i += 10) {
    let str = '';
    for (let j = 0; j < (logArr.length - i) && j < 10; j++)
      str += (j > 0 ? ', ' : '') + logArr[i + j][2];
    console.log(str);
  }
  
  // command log
  const cmdMax = 100;
  logArr = [];
  for (let i = 0; i < statistics.cmdList.length; i++) {
    const c = statistics.cmdList[i];
    let logStr = `Command ${(c == ' ' ? 'space' : (c == '\r' ? '\\r' : (c == '\n' ? '\\n' : (c == '\t' ? '\\t' : c))))}`;
    while (logStr.length < 30) logStr += ' ';
    logArr.push([`${logStr}Frequency: ${printFreq(statistics.commands[c] / statistics.totalCmds)} %`, statistics.commands[c],
      (c == ' ' ? 'space' : (c == '\r' ? '\\r' : (c == '\n' ? '\\n' : (c == '\t' ? '\\t' : c))))]);
  }
  logArr.sort((a, b) => b[1] - a[1]);
  console.log('');
  if (logArr.length > cmdMax) console.log(`Only printing ${cmdMax} most common commands in all details; summary after that.`);
  for (let i = 0; i < logArr.length && i < cmdMax; i++)
    console.log(logArr[i][0]);
  for (let i = cmdMax; i < logArr.length; i += 10) {
    let str = '';
    for (let j = 0; j < (logArr.length - i) && j < 10; j++)
      str += (j > 0 ? ', ' : '') + logArr[i + j][2];
    console.log(str);
  }
}

checkFolder(searchFolder);

console.log(`Searched ${directoryCounter} directories and found ${fileCounter} tex files.`);
console.log(`Skipped ${gitCounter} git directories, ${vsCodeCounter} vscode directories,`
  + ` ${mintedCounter} _minted directories and ${inkscapeCounter} svg-inkscape directories.`);
console.log(`Found ${matchCounter} math expressions.`);

printStats();
