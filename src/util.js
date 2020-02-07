
/**
 * Remove a css class from a given element
 * @param {HTMLElement} elem The element
 * @param {string} classStr The class to remove
 */
function removeClass(elem, classStr) {
  const cl = elem.getAttribute('class').split(/ +/g).filter(val => val !== '' && val !== classStr);
  elem.setAttribute('class', cl.join(' '));
}

/**
 * Add a css class to a given element
 * @param {HTMLElement} elem The element
 * @param {string} classStr The class to add
 */
function addClass(elem, classStr) {
  const cl = elem.getAttribute('class').split(/ +/g).filter(val => val !== '' && val !== classStr);
  cl.push(classStr);
  elem.setAttribute('class', cl.join(' '));
}

/**
 * Convert a string to a safe HTML string (replacing & by &amp; and so on)
 * @param {string} unsafe The input string
 * @param {string} [tabReplacement] How \t should be replaced
 * @return {string} The string converted to a HTML string which can be used safely and which forces
 * whitespace to appear
 */
function escapeHtml(unsafe, tabReplacement = '&nbsp;&nbsp;') {
  // &#8203; = zero-width space (to force empty lines to appear)
  return `&#8203;${unsafe.replace(/&/gm, '&amp;').replace(/</gm, '&lt;').replace(/>/gm, '&gt;')
    .replace(/"/gm, '&quot;').replace(/'/gm, '&#039;').replace(/ /gm, '&nbsp;')
    .replace(/\r?\n/gm, '&#8203;<br />&#8203;').replace(/\t/gm, tabReplacement)}`;
}
