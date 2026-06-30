window.toggleTheme = function() {
  const html = document.documentElement;
  const toggle = document.getElementById('settings-darkmode-toggle');
  
  if (html.getAttribute('data-theme') === 'dark') {
    html.setAttribute('data-theme', 'light');
    window.state.theme = 'light';
    if (toggle) toggle.checked = false;
    document.getElementById('theme-icon').setAttribute('data-lucide', 'sun');
  } else {
    html.setAttribute('data-theme', 'dark');
    window.state.theme = 'dark';
    if (toggle) toggle.checked = true;
    document.getElementById('theme-icon').setAttribute('data-lucide', 'moon');
  }
  lucide.createIcons();
};

window.formatTime = function(isoString) {
  if (!isoString) return '-';
  const d = new Date(isoString);
  return d.toTimeString().split(' ')[0];
};
