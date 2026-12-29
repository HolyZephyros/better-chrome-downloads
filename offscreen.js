(() => {
  const isLight = window.matchMedia('(prefers-color-scheme: light)').matches;
  chrome.runtime.sendMessage({ type: 'OFFSCREEN_THEME_RESULT', isLight }).catch(() => {});
})();
