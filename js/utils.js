window.toggleTheme = function() {
  const html = document.documentElement;
  const toggle = document.getElementById('settings-darkmode-toggle');
  const icon = document.getElementById('theme-icon');

  if (html.getAttribute('data-theme') === 'dark') {
    html.setAttribute('data-theme', 'light');
    window.state.theme = 'light';
    if (toggle) toggle.checked = false;
    if (icon) icon.setAttribute('data-lucide', 'sun');
  } else {
    html.setAttribute('data-theme', 'dark');
    window.state.theme = 'dark';
    if (toggle) toggle.checked = true;
    if (icon) icon.setAttribute('data-lucide', 'moon');
  }
  if (typeof lucide !== 'undefined') lucide.createIcons();
};

window.formatTime = function(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return '-';
  return d.toTimeString().split(' ')[0];
};

// ================= XSS PROTECTION UTILITIES =================

/**
 * Escape HTML special characters to prevent XSS
 * @param {string} str - Input string to escape
 * @returns {string} HTML-escaped string
 */
window.escapeHtml = function(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
};

/**
 * Sanitize string for safe display - escapes HTML but preserves line breaks
 * @param {string} str - Input string
 * @returns {string} Safe string for display
 */
window.sanitizeForDisplay = function(str) {
  if (str === null || str === undefined) return '';
  return window.escapeHtml(String(str)).replace(/\n/g, '<br>');
};

/**
 * Safe version of innerHTML assignment that escapes content
 * @param {HTMLElement} element - Target element
 * @param {string} content - Content to set (will be escaped)
 */
window.setSafeHTML = function(element, content) {
  if (element) element.textContent = content;
};

/**
 * Create a text node safely (no HTML parsing)
 * @param {string} content - Text content
 * @returns {Text} Text node
 */
window.createSafeText = function(content) {
  return document.createTextNode(content === null || content === undefined ? '' : String(content));
};