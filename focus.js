// Chrome and Brave put a new tab's cursor in the address bar, and a new tab page can't take it
// back. A page the tab moves on to gets the focus instead, so the new tab loads this page once
// more under its own address (marked with ?focus), where the search box can take the cursor.
// Runs before anything else is loaded. Settings > General > "Cursor in the search bar" turns it
// off; newtab.js copies that switch into localStorage, the only storage readable this early.
(() => {
  const FOCUS_KEY = "asciiNewtab.focusSearch";
  if (typeof chrome === "undefined" || !chrome.runtime || !chrome.runtime.getURL) return; // opened as a file
  if (new URLSearchParams(location.search).has("focus")) return;
  try {
    if (localStorage.getItem(FOCUS_KEY) === "0") return;
  } catch {
    /* no localStorage: keep the default, on */
  }
  window.focusRedirect = true; // newtab.js doesn't start on a page that's about to be replaced
  location.replace(chrome.runtime.getURL("newtab.html?focus"));
})();

// The page is laid out before the settings are read, so the layout is copied to localStorage too:
// without it, each new tab would show the Classic layout for a moment first.
try {
  document.documentElement.dataset.layout = localStorage.getItem("asciiNewtab.layout") || "classic";
} catch {
  /* newtab.js sets it once the settings are in */
}
