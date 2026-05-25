// Background service worker for side panel management

/**
 * Open side panel when extension icon is clicked
 * @param {chrome.tabs.Tab} tab - The tab where the icon was clicked
 */
chrome.action.onClicked.addListener(async (tab) => {
  await chrome.sidePanel.open({ tabId: tab.id });
});

/**
 * Log when extension is installed or updated
 */
chrome.runtime.onInstalled.addListener(() => {
  console.log('VanillaBean.ai extension installed/updated');
});
