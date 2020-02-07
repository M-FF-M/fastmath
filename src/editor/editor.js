
/**
 * Class for creating custom text editors in HTML
 */
class Editor {
  /**
   * Create a new custom text editor
   * @param {HTMLElement} element The element the editor should be inserted into (set to null if
   * editor should not yet be inserted anywhere)
   * @param {string} id The id of the editor (will also be the id of the outermost HTMLElement)
   * @param {string} [startTxt] The text to display within the editor after creation
   */
  constructor(element, id, startTxt = '') {
    /** The id of this editor
     * @type {string} */
    this.id = id;
    
    /*
    Element arrangement:
    <label class="c-ed-label" for="c-ed-[id]" id="[id]">
      <div class="c-ed-outer">
        <div class="c-ed-hidden-con">
          <textarea class="c-ed-hidden-txt" id="c-ed-[id]"></textarea>
        </div>
        <div class="c-ed-inner">
          <div class="c-ed-cursor"><div class="c-ed-cursor-inner"></div></div>
          <div class="c-ed-linenos">1</div>
          <div class="c-ed-text"></div>
        </div>
      </div>
    </label>
    */

    this._labelElement = document.createElement('label');
    this._labelElement.setAttribute('id', id);
    this._labelElement.setAttribute('class', 'c-ed-label');
    this._labelElement.setAttribute('for', `c-ed-${id}`);
    this._outerContainer = document.createElement('div');
    this._outerContainer.setAttribute('class', 'c-ed-outer');
    this._hiddenContainer = document.createElement('div');
    this._hiddenContainer.setAttribute('class', 'c-ed-hidden-con');
    this._textarea = document.createElement('textarea');
    this._textarea.setAttribute('class', 'c-ed-hidden-txt');
    this._textarea.setAttribute('id', `c-ed-${id}`);
    this._innerContainer = document.createElement('div');
    this._innerContainer.setAttribute('class', 'c-ed-inner');
    this._cursor = document.createElement('div');
    this._cursor.setAttribute('class', 'c-ed-cursor');
    this._cursorInner = document.createElement('div');
    this._cursorInner.setAttribute('class', 'c-ed-cursor-inner');
    this._lineNos = document.createElement('div');
    this._lineNos.setAttribute('class', 'c-ed-linenos');
    this._textContainer = document.createElement('div');
    this._textContainer.setAttribute('class', 'c-ed-text');

    this._outerContainer.appendChild(this._hiddenContainer);
    this._hiddenContainer.appendChild(this._textarea);
    this._outerContainer.appendChild(this._innerContainer);
    this._innerContainer.appendChild(this._cursor);
    this._cursor.appendChild(this._cursorInner);
    this._innerContainer.appendChild(this._lineNos);
    this._innerContainer.appendChild(this._textContainer);
    this._labelElement.appendChild(this._outerContainer);

    this._parentElement = element;
    if (this._parentElement !== null) this._parentElement.appendChild(this._labelElement);

    this._txt = startTxt;
    this._focused = false;
    this._cursorPosition = this._txt.length;
    this._blinkCnt = 0;
    
    this._textarea.addEventListener('focus', () => this._focusL());
    this._textarea.addEventListener('blur', () => this._blurL());
    this._textarea.addEventListener('keydown', e => this._keydownL(e));

    this._updateEditor();
  }

  _cursorBlink(blinkCnt, show) {
    if (blinkCnt == this._blinkCnt && this._focused) {
      if (show) this._cursorInner.style.backgroundColor = 'rgba(0, 0, 128, 1)';
      else this._cursorInner.style.backgroundColor = 'rgba(0, 0, 128, 0)';
      setTimeout(() => this._cursorBlink(blinkCnt, !show), 500);
    }
  }

  _focusL() {
    addClass(this._outerContainer, 'c-ed-focus');
    this._focused = true;
    this._cursorBlink(++this._blinkCnt, true);
  }
  
  _blurL() {
    removeClass(this._outerContainer, 'c-ed-focus');
    this._focused = false;
    this._cursorInner.style.backgroundColor = 'rgba(0, 0, 128, 0)';
  }

  _keydownL(evt) {
    if (evt.key === 'Tab') {
      evt.preventDefault();
      this._txt += '\t';
    } else if (!evt.ctrlKey && !evt.altKey) { // special cases for Edge!!!
      if (evt.key === 'Backspace')
        this._txt = this._txt.substring(0, this._txt.length > 0 ? this._txt.length - 1 : 0);
      else if (evt.key === 'Enter')
        this._txt += '\n';
      else if (evt.key.length == 1)
        this._txt += evt.key;
    }
    this._updateEditor();
  }

  _updateEditor() {
    const lineNo = this._txt.split(/\r?\n/gm).length;
    this._textContainer.innerHTML = escapeHtml(this._txt);
    let lnStr = '';
    for (let i = 0; i < lineNo; i++) {
      lnStr += `${i + 1}<br />`;
    }
    this._lineNos.innerHTML = lnStr;
    this._cursor.style.top = `${this._textContainer.clientHeight - 16}px`;
  }
}
