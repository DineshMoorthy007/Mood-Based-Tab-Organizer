// Default mood configurations
const DEFAULT_CONFIG = {
  moods: {
    focused: {
      workDomains: [
        'slack.com',
        'github.com',
        'docs.google.com',
        'notion.so',
        'teams.microsoft.com',
        'asana.com',
        'trello.com',
        'jira.com'
      ],
      color: '#FFD700',
      theme: {
        images: {},
        colors: {
          frame: '#FFD700',
          tab_background_text: '#333333',
          tab_text: '#333333',
          toolbar: '#FFE44D',
          toolbar_text: '#333333',
          toolbar_field: '#FFFFFF',
          toolbar_field_text: '#333333',
          toolbar_top_separator: '#FFD700',
          toolbar_bottom_separator: '#FFD700',
          toolbar_vertical_separator: '#FFD700',
          toolbar_inactive_separator: '#FFD700',
          toolbar_button_icon: '#333333',
          button_background: '#FFD700'
        }
      }
    },
    relaxed: {
      entertainmentDomains: [
        'youtube.com',
        'spotify.com',
        'netflix.com',
        'twitch.tv',
        'hulu.com',
        'disney.com'
      ],
      playlistUrl: 'https://www.youtube.com/watch?v=jfKfPfyJRdk&list=PL6NdkXsPL07IOu1AZ2Y2lPx8sl8F8B-sH',
      color: '#87CEEB',
      theme: {
        images: {},
        colors: {
          frame: '#87CEEB',
          tab_background_text: '#FFFFFF',
          tab_text: '#FFFFFF',
          toolbar: '#B0E0E6',
          toolbar_text: '#FFFFFF',
          toolbar_field: '#FFFFFF',
          toolbar_field_text: '#333333',
          toolbar_top_separator: '#87CEEB',
          toolbar_bottom_separator: '#87CEEB',
          toolbar_vertical_separator: '#87CEEB',
          toolbar_inactive_separator: '#87CEEB',
          toolbar_button_icon: '#FFFFFF',
          button_background: '#87CEEB'
        }
      }
    },
    creative: {
      designTools: [
        'figma.com',
        'canva.com',
        'dribbble.com',
        'behance.net',
        'pinterest.com',
        'unsplash.com'
      ],
      color: '#FF69B4',
      theme: {
        images: {},
        colors: {
          frame: '#FF69B4',
          tab_background_text: '#FFFFFF',
          tab_text: '#FFFFFF',
          toolbar: '#FF8CC8',
          toolbar_text: '#FFFFFF',
          toolbar_field: '#FFFFFF',
          toolbar_field_text: '#333333',
          toolbar_top_separator: '#FF69B4',
          toolbar_bottom_separator: '#FF69B4',
          toolbar_vertical_separator: '#FF69B4',
          toolbar_inactive_separator: '#FF69B4',
          toolbar_button_icon: '#FFFFFF',
          button_background: '#FF69B4'
        }
      }
    }
  }
};

// Initialize storage with defaults if not present
chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.sync.get(['moods'], (result) => {
    if (chrome.runtime.lastError) {
      console.error('[Background] Error getting moods from storage:', chrome.runtime.lastError);
      return;
    }
    
    if (!result.moods) {
      chrome.storage.sync.set(DEFAULT_CONFIG, () => {
        if (chrome.runtime.lastError) {
          console.error('[Background] Error setting default config:', chrome.runtime.lastError);
        }
      });
    } else {
      // Deep merge with defaults to ensure all properties exist, especially theme structure
      const merged = {
        moods: {
          focused: deepMerge(DEFAULT_CONFIG.moods.focused, result.moods.focused || {}),
          relaxed: deepMerge(DEFAULT_CONFIG.moods.relaxed, result.moods.relaxed || {}),
          creative: deepMerge(DEFAULT_CONFIG.moods.creative, result.moods.creative || {})
        }
      };
      chrome.storage.sync.set(merged, () => {
        if (chrome.runtime.lastError) {
          console.error('[Background] Error saving merged config:', chrome.runtime.lastError);
        }
      });
    }
  });
  
  // Reapply theme on install/update
  reapplyCurrentTheme();
});

// Reapply current theme (useful when extension restarts or theme is lost)
async function reapplyCurrentTheme() {
  return new Promise((resolve) => {
    try {
      chrome.storage.sync.get(['currentMood', 'currentMoodIsCustom'], async (result) => {
        if (chrome.runtime.lastError) {
          console.error('[Background] Error getting current mood for theme reapply:', chrome.runtime.lastError);
          resolve();
          return;
        }
        
        const currentMood = result.currentMood;
        const isCustom = result.currentMoodIsCustom === true;
        
        if (currentMood && currentMood !== 'none') {
          console.log('[Background] Reapplying theme for mood:', currentMood);
          const config = await getMoodConfig(currentMood, isCustom);
          if (config && config.theme) {
            await applyTheme(config.theme);
            console.log('[Background] Theme reapplied successfully');
          }
        }
        resolve();
      });
    } catch (error) {
      console.error('[Background] Error reapplying theme:', error);
      resolve();
    }
  });
}

// Reapply theme when browser starts
chrome.runtime.onStartup.addListener(() => {
  console.log('[Background] Extension started, reapplying theme...');
  reapplyCurrentTheme();
});

// Reapply theme when tabs are activated (ensures theme persists)
// Use debouncing to avoid excessive theme reapplications
let themeReapplyTimeout = null;
chrome.tabs.onActivated.addListener(async (activeInfo) => {
  // Debounce: clear previous timeout and set new one
  if (themeReapplyTimeout) {
    clearTimeout(themeReapplyTimeout);
  }
  themeReapplyTimeout = setTimeout(() => {
    reapplyCurrentTheme();
    themeReapplyTimeout = null;
  }, 500); // Increased delay to reduce frequency
});

// Reapply theme when tabs are updated (e.g., when navigating)
chrome.tabs.onUpdated.addListener(async (tabId, changeInfo, tab) => {
  // Only reapply when tab is complete and active, and debounce
  if (changeInfo.status === 'complete' && tab && tab.active) {
    if (themeReapplyTimeout) {
      clearTimeout(themeReapplyTimeout);
    }
    themeReapplyTimeout = setTimeout(() => {
      reapplyCurrentTheme();
      themeReapplyTimeout = null;
    }, 500);
  }
});

// Helper function to get domain from URL
function getDomain(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace('www.', '').toLowerCase();
  } catch (e) {
    return '';
  }
}

// Helper function to check if domain matches any in list (improved matching)
function matchesDomain(url, domainList) {
  if (!url || !domainList || domainList.length === 0) return false;
  
  const domain = getDomain(url);
  if (!domain) return false;
  
  return domainList.some(d => {
    const checkDomain = d.toLowerCase().replace('www.', '');
    // Exact match
    if (domain === checkDomain) return true;
    // Subdomain match (e.g., sub.example.com matches example.com)
    if (domain.endsWith('.' + checkDomain)) return true;
    return false;
  });
}

// Deep merge helper function
function deepMerge(target, source) {
  const output = { ...target };
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach(key => {
      if (isObject(source[key])) {
        if (!(key in target)) {
          Object.assign(output, { [key]: source[key] });
        } else {
          output[key] = deepMerge(target[key], source[key]);
        }
      } else {
        Object.assign(output, { [key]: source[key] });
      }
    });
  }
  return output;
}

function isObject(item) {
  return item && typeof item === 'object' && !Array.isArray(item);
}

// Wait for tab to load and get its final URL
async function waitForTabLoad(tabId, maxWait = 5000) {
  return new Promise((resolve) => {
    const startTime = Date.now();
    
    const checkTab = async () => {
      try {
        const tab = await chrome.tabs.get(tabId);
        if (!tab) {
          console.warn(`[Background] Tab ${tabId} not found`);
          resolve(null);
          return;
        }
        
        // Check if tab is complete and has a valid URL (not chrome:// or chrome-extension://)
        if (tab.status === 'complete' && tab.url && 
            !tab.url.startsWith('chrome://') && 
            !tab.url.startsWith('chrome-extension://') &&
            !tab.url.startsWith('about:')) {
          resolve(tab);
          return;
        }
        
        if (Date.now() - startTime > maxWait) {
          // Timeout - return whatever we have (even if it's chrome://)
          console.warn(`[Background] Timeout waiting for tab ${tabId} to load`);
          resolve(tab);
          return;
        }
        
        // Check again in 100ms
        setTimeout(checkTab, 100);
      } catch (error) {
        // Tab might have been closed or doesn't exist
        if (error.message && error.message.includes('No tab with id')) {
          console.warn(`[Background] Tab ${tabId} was closed or doesn't exist`);
        } else {
          console.warn(`[Background] Error checking tab ${tabId}:`, error);
        }
        resolve(null);
      }
    };
    
    checkTab();
  });
}

// Wait for multiple tabs to load
async function waitForTabsLoad(tabIds, maxWait = 5000) {
  const promises = tabIds.map(id => waitForTabLoad(id, maxWait));
  return Promise.all(promises);
}

// Get current window ID
async function getCurrentWindowId() {
  try {
    const window = await chrome.windows.getCurrent();
    return window ? window.id : null;
  } catch (error) {
    console.warn('[Background] Error getting current window:', error);
    // Fallback: get the last focused window
    try {
      const windows = await chrome.windows.getAll({ populate: false });
      if (windows.length > 0) {
        return windows[0].id;
      }
    } catch (fallbackError) {
      console.warn('[Background] Error getting fallback window:', fallbackError);
    }
    return null;
  }
}

// Group tabs ensuring they're in the same window
async function groupTabsSafely(tabIds, groupTitle, groupColor) {
  if (!tabIds || tabIds.length < 2) {
    console.log(`[Background] Cannot group: need 2+ tabs, got ${tabIds.length}`);
    return null;
  }
  
  try {
    // Get all tabs to check their windows and groups
    const tabs = await chrome.tabs.query({});
    const tabsToGroup = [];
    const windowIds = new Set();
    const tabsToUngroup = [];
    
    // Filter and collect tabs that exist
    for (const tabId of tabIds) {
      const tab = tabs.find(t => t.id === tabId);
      if (tab && tab.url) {
        tabsToGroup.push(tabId);
        windowIds.add(tab.windowId);
        // Check if tab is already in a group (groupId !== -1 means it's grouped)
        if (tab.groupId !== undefined && tab.groupId !== -1) {
          tabsToUngroup.push(tabId);
        }
      }
    }
    
    if (tabsToGroup.length < 2) {
      console.log(`[Background] Cannot group: only ${tabsToGroup.length} valid tabs found`);
      return null;
    }
    
    console.log(`[Background] Preparing to group ${tabsToGroup.length} tabs: ${tabsToGroup.join(', ')}`);
    
    // Ungroup tabs that are already in groups (Chrome requires this)
    if (tabsToUngroup.length > 0) {
      console.log(`[Background] Ungrouping ${tabsToUngroup.length} tabs that are already in groups`);
      try {
        // Use chrome.tabs.group with groupId: -1 to ungroup tabs
        // This is the correct Chrome API method to ungroup tabs
        await chrome.tabs.group({ tabIds: tabsToUngroup, groupId: -1 });
        // Wait for ungrouping to complete
        await new Promise(resolve => setTimeout(resolve, 200));
      } catch (error) {
        console.warn('[Background] Error ungrouping tabs:', error);
        // If grouping with -1 fails, try removing groups individually
        try {
          // Refresh tabs list to get current group IDs
          const tabsToUngroupInfo = await chrome.tabs.query({});
          const groupIds = new Set();
          for (const tabId of tabsToUngroup) {
            const tab = tabsToUngroupInfo.find(t => t.id === tabId);
            if (tab && tab.groupId !== undefined && tab.groupId !== -1) {
              groupIds.add(tab.groupId);
            }
          }
          // Remove groups (this will ungroup all tabs in those groups)
          for (const groupId of groupIds) {
            try {
              await chrome.tabGroups.remove(groupId);
            } catch (removeError) {
              console.warn(`[Background] Could not remove group ${groupId}:`, removeError);
            }
          }
          await new Promise(resolve => setTimeout(resolve, 200));
        } catch (fallbackError) {
          console.warn('[Background] Fallback ungrouping also failed:', fallbackError);
          // Last resort: try ungrouping by moving tabs (this should preserve grouping for other tabs)
          // But we'll skip this as it's unreliable
        }
      }
    }
    
    // If tabs are in different windows, move them to the first window
    if (windowIds.size > 1) {
      console.log(`[Background] Tabs are in ${windowIds.size} different windows, moving to first window`);
      const firstWindowId = Array.from(windowIds)[0];
      
      // Refresh tabs list after ungrouping
      const updatedTabs = await chrome.tabs.query({});
      
      for (const tabId of tabsToGroup) {
        const tab = updatedTabs.find(t => t.id === tabId);
        if (tab && tab.windowId !== firstWindowId) {
          try {
            await chrome.tabs.move(tabId, { windowId: firstWindowId, index: -1 });
          } catch (error) {
            console.warn(`[Background] Could not move tab ${tabId} to window ${firstWindowId}:`, error);
          }
        }
      }
      
      // Wait a bit for moves to complete
      await new Promise(resolve => setTimeout(resolve, 200));
    }
    
    // Refresh tabs list one more time before grouping
    const finalTabs = await chrome.tabs.query({});
    const finalTabsToGroup = tabsToGroup.filter(tabId => {
      const tab = finalTabs.find(t => t.id === tabId);
      return tab && tab.url; // Ensure tab still exists and has URL
    });
    
    if (finalTabsToGroup.length < 2) {
      console.log(`[Background] Cannot group: only ${finalTabsToGroup.length} valid tabs after processing`);
      return null;
    }
    
    console.log(`[Background] Grouping ${finalTabsToGroup.length} tabs: ${finalTabsToGroup.join(', ')}`);
    
    // Now group the tabs
    const groupId = await chrome.tabs.group({ tabIds: finalTabsToGroup });
    await chrome.tabGroups.update(groupId, {
      title: groupTitle,
      color: groupColor
    });
    
    console.log(`[Background] Successfully grouped ${finalTabsToGroup.length} tabs: ${groupTitle}`);
    return groupId;
  } catch (error) {
    console.error('[Background] Error grouping tabs:', error);
    console.error('[Background] Error details:', error.message);
    throw error; // Re-throw so caller knows it failed
  }
}

// Message handler
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('[Background] Received message:', message);
  
  if (message.action === 'setMood') {
    // Validate mood parameter
    if (!message.mood || typeof message.mood !== 'string') {
      console.error('[Background] Invalid mood parameter:', message.mood);
      sendResponse({ success: false, error: 'Invalid mood parameter' });
      return false;
    }
    
    const isCustom = message.isCustom === true;
    
    // Validate mood exists (for default moods only - custom moods validated in handleMoodChange)
    if (!isCustom) {
      const validMoods = ['focused', 'relaxed', 'creative'];
      if (!validMoods.includes(message.mood)) {
        console.error('[Background] Unknown mood:', message.mood);
        sendResponse({ success: false, error: `Unknown mood: ${message.mood}` });
        return false;
      }
    }
    
    console.log('[Background] Setting mood to:', message.mood, 'isCustom:', isCustom);
    
    // Wrap in try-catch to ensure we always respond
    handleMoodChange(message.mood, isCustom)
      .then(() => {
        console.log('[Background] Mood change successful:', message.mood);
        sendResponse({ success: true });
      })
      .catch((error) => {
        console.error('[Background] Mood change failed:', error);
        sendResponse({ 
          success: false, 
          error: error.message || 'Unknown error occurred' 
        });
      });
    
    return true; // Keep channel open for async response
  } else if (message.action === 'reapplyTheme') {
    // Reapply current theme (called from popup/options pages)
    reapplyCurrentTheme()
      .then(() => {
        sendResponse({ success: true });
      })
      .catch((error) => {
        console.error('[Background] Error reapplying theme:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep channel open for async response
  } else {
    // Unknown action
    console.warn('[Background] Unknown action:', message.action);
    sendResponse({ success: false, error: `Unknown action: ${message.action}` });
    return false;
  }
});

// Main mood change handler
async function handleMoodChange(mood, isCustom = false) {
  console.log('[Background] handleMoodChange called with mood:', mood, 'isCustom:', isCustom);
  
  try {
    const config = await getMoodConfig(mood, isCustom);
    console.log('[Background] Retrieved config for mood:', mood, config);
    
    if (!config) {
      throw new Error(`Invalid mood: ${mood}`);
    }
    
    if (isCustom) {
      // Handle custom mood
      await handleCustomMood(config);
    } else {
      // Execute mood-specific actions for default moods
      console.log('[Background] Executing mood-specific actions for:', mood);
      switch (mood) {
        case 'focused':
          await handleFocusedMode(config);
          break;
        case 'relaxed':
          await handleRelaxedMode(config);
          break;
        case 'creative':
          await handleCreativeMode(config);
          break;
      }
      console.log('[Background] Mood-specific actions completed for:', mood);
    }
    
    // Apply theme - validate first
    console.log('[Background] Applying theme...');
    if (config.theme && config.theme.colors) {
      await applyTheme(config.theme);
      console.log('[Background] Theme applied successfully');
    } else {
      console.warn('[Background] No theme found in config, skipping theme application');
      console.warn('[Background] Config keys:', Object.keys(config));
      console.warn('[Background] Config:', config);
    }
    
    // Save current mood
    console.log('[Background] Saving current mood to storage:', mood);
    chrome.storage.sync.set({ currentMood: mood, currentMoodIsCustom: isCustom }, () => {
      if (chrome.runtime.lastError) {
        console.error('[Background] Error saving mood to storage:', chrome.runtime.lastError);
      } else {
        console.log('[Background] Mood saved to storage successfully');
      }
    });
  } catch (error) {
    console.error('[Background] Error in handleMoodChange:', error);
    throw error; // Re-throw to be caught by message handler
  }
}

// Get mood configuration from storage
async function getMoodConfig(mood, isCustom = false) {
  return new Promise((resolve) => {
    if (isCustom) {
      chrome.storage.sync.get(['customMoods'], (result) => {
        if (chrome.runtime.lastError) {
          console.error('[Background] Error getting custom moods:', chrome.runtime.lastError);
          resolve(null);
          return;
        }
        const customMoods = result.customMoods || {};
        resolve(customMoods[mood]);
      });
    } else {
      chrome.storage.sync.get(['moods'], (result) => {
        if (chrome.runtime.lastError) {
          console.error('[Background] Error getting moods:', chrome.runtime.lastError);
          resolve(DEFAULT_CONFIG.moods[mood] || null);
          return;
        }
        const moods = result.moods || DEFAULT_CONFIG.moods;
        resolve(moods[mood] || DEFAULT_CONFIG.moods[mood]);
      });
    }
  });
}

// Apply Chrome theme
async function applyTheme(theme) {
  return new Promise((resolve) => {
    // Check if chrome.theme API is available
    if (!chrome.theme || typeof chrome.theme.update !== 'function') {
      console.warn('[Background] chrome.theme API is not available. Theme will not be applied.');
      resolve();
      return;
    }
    
    // Validate theme structure
    if (!theme) {
      console.error('[Background] Theme is null or undefined');
      resolve();
      return;
    }
    
    if (!theme.colors || typeof theme.colors !== 'object') {
      console.error('[Background] Invalid theme structure - missing or invalid colors:', theme);
      resolve();
      return;
    }
    
    // Ensure theme has required structure with all necessary color properties
    const themeToApply = {
      images: theme.images || {},
      colors: {
        ...theme.colors
      }
    };
    
    console.log('[Background] Updating theme with colors:', Object.keys(themeToApply.colors));
    console.log('[Background] Theme colors:', themeToApply.colors);
    
    // Apply theme
    chrome.theme.update(themeToApply, () => {
      if (chrome.runtime.lastError) {
        console.error('[Background] Theme update error:', chrome.runtime.lastError.message);
        console.error('[Background] Full error object:', chrome.runtime.lastError);
        resolve();
      } else {
        console.log('[Background] Theme update call completed successfully');
        // Small delay before verification to ensure theme is applied
        setTimeout(() => {
          chrome.theme.getCurrent((currentTheme) => {
            if (chrome.runtime.lastError) {
              console.warn('[Background] Could not verify theme:', chrome.runtime.lastError);
            } else {
              console.log('[Background] Verified theme applied. Frame color:', currentTheme?.colors?.frame);
            }
            resolve();
          });
        }, 100);
      }
    });
  });
}

// Helper function to find tab by URL (flexible matching for query parameters)
async function findTabByUrl(urlPattern) {
  try {
    // Try exact match first
    let tabs = await chrome.tabs.query({ url: urlPattern });
    if (tabs.length > 0) {
      return tabs[0];
    }
    
    // If exact match fails, try matching by base URL (without query params)
    try {
      const urlObj = new URL(urlPattern);
      const baseUrl = `${urlObj.protocol}//${urlObj.host}${urlObj.pathname}`;
      tabs = await chrome.tabs.query({});
      return tabs.find(tab => {
        if (!tab.url) return false;
        try {
          const tabUrlObj = new URL(tab.url);
          const tabBaseUrl = `${tabUrlObj.protocol}//${tabUrlObj.host}${tabUrlObj.pathname}`;
          return tabBaseUrl === baseUrl || tab.url.includes(baseUrl);
        } catch (e) {
          return tab.url.includes(baseUrl);
        }
      });
    } catch (e) {
      // If URL parsing fails, try simple includes match
      tabs = await chrome.tabs.query({});
      return tabs.find(tab => tab.url && tab.url.includes(urlPattern));
    }
  } catch (error) {
    console.warn('[Background] Error finding tab by URL:', error);
    return null;
  }
}

// Focused mode: Open work tabs and group them
async function handleFocusedMode(config) {
  console.log('[Background] handleFocusedMode started');
  const tabs = await chrome.tabs.query({});
  const workDomains = config.workDomains || [];
  const currentWindowId = await getCurrentWindowId();
  
  // Track existing and newly created tabs
  const existingWorkTabs = [];
  const newlyCreatedTabs = [];
  const workDomainUrls = {};
  
  // Check which work domains are already open - collect ALL matching tabs, not just first
  for (const domain of workDomains) {
    const domainUrl = `https://${domain}`;
    workDomainUrls[domain] = domainUrl;
    
    for (const tab of tabs) {
      if (tab.url && matchesDomain(tab.url, [domain])) {
        if (!existingWorkTabs.includes(tab.id)) {
          existingWorkTabs.push(tab.id);
        }
      }
    }
  }
  
  // Open missing work domains in current window
  for (const [domain, url] of Object.entries(workDomainUrls)) {
    const isOpen = tabs.some(tab => tab.url && matchesDomain(tab.url, [domain]));
    if (!isOpen) {
      try {
        console.log('[Background] Opening work domain:', domain);
        const tabOptions = { url, active: false };
        if (currentWindowId) {
          tabOptions.windowId = currentWindowId;
        }
        const newTab = await chrome.tabs.create(tabOptions);
        newlyCreatedTabs.push(newTab.id);
      } catch (error) {
        console.error(`[Background] Error opening ${domain}:`, error);
      }
    }
  }
  
  // Wait for newly created tabs to load
  if (newlyCreatedTabs.length > 0) {
    console.log(`[Background] Waiting for ${newlyCreatedTabs.length} tabs to load...`);
    await waitForTabsLoad(newlyCreatedTabs);
  }
  
  // Collect all work tabs (both existing and newly opened) - track by ID first
  const allWorkTabs = [...existingWorkTabs];
  
  // Add newly created tabs by ID (they should match, but verify)
  for (const tabId of newlyCreatedTabs) {
    try {
      const tab = await chrome.tabs.get(tabId);
      if (tab && tab.url && matchesDomain(tab.url, workDomains)) {
        if (!allWorkTabs.includes(tabId)) {
          allWorkTabs.push(tabId);
        }
      }
    } catch (error) {
      // Tab might have been closed
      console.warn(`[Background] Tab ${tabId} no longer exists, skipping`);
    }
  }
  
  // Get updated tabs list and check for any other matching tabs we might have missed
  const allTabs = await chrome.tabs.query({});
  for (const tab of allTabs) {
    if (tab.url && matchesDomain(tab.url, workDomains)) {
      if (!allWorkTabs.includes(tab.id)) {
        allWorkTabs.push(tab.id);
      }
    }
  }
  
  console.log(`[Background] Found ${allWorkTabs.length} work tabs to process`);
  console.log(`[Background] Work tab IDs: ${allWorkTabs.join(', ')}`);
  
  // Group work tabs first (before moving)
  if (allWorkTabs.length > 1) {
    try {
      await groupTabsSafely(allWorkTabs, 'Work Tabs', 'yellow');
    } catch (error) {
      console.error('[Background] Failed to group work tabs:', error);
    }
  } else if (allWorkTabs.length === 1) {
    console.log('[Background] Only 1 work tab, skipping grouping (requires 2+ tabs)');
  } else {
    console.log('[Background] No work tabs found to group');
  }
  
  // Move work tabs to front (after grouping)
  if (allWorkTabs.length > 0) {
    try {
      await chrome.tabs.move(allWorkTabs, { index: 0 });
    } catch (error) {
      console.error('[Background] Error moving work tabs:', error);
    }
  }
}

// Relaxed mode: Open entertainment tabs, group them, pin them, and open playlist
async function handleRelaxedMode(config) {
  console.log('[Background] handleRelaxedMode started');
  const tabs = await chrome.tabs.query({});
  const entertainmentDomains = config.entertainmentDomains || [];
  const playlistUrl = config.playlistUrl || '';
  const currentWindowId = await getCurrentWindowId();
  
  // Track existing and newly created tabs
  const existingEntertainmentTabs = [];
  const newlyCreatedTabs = [];
  const entertainmentDomainUrls = {};
  
  // Check which entertainment domains are already open - collect ALL matching tabs, not just first
  for (const domain of entertainmentDomains) {
    const domainUrl = `https://${domain}`;
    entertainmentDomainUrls[domain] = domainUrl;
    
    for (const tab of tabs) {
      if (tab.url && matchesDomain(tab.url, [domain])) {
        if (!existingEntertainmentTabs.includes(tab.id)) {
          existingEntertainmentTabs.push(tab.id);
        }
      }
    }
  }
  
  // Open missing entertainment domains in current window
  for (const [domain, url] of Object.entries(entertainmentDomainUrls)) {
    const isOpen = tabs.some(tab => tab.url && matchesDomain(tab.url, [domain]));
    if (!isOpen) {
      try {
        console.log('[Background] Opening entertainment domain:', domain);
        const tabOptions = { url, active: false };
        if (currentWindowId) {
          tabOptions.windowId = currentWindowId;
        }
        const newTab = await chrome.tabs.create(tabOptions);
        newlyCreatedTabs.push(newTab.id);
      } catch (error) {
        console.error(`[Background] Error opening ${domain}:`, error);
      }
    }
  }
  
  // Wait for newly created tabs to load
  if (newlyCreatedTabs.length > 0) {
    console.log(`[Background] Waiting for ${newlyCreatedTabs.length} tabs to load...`);
    await waitForTabsLoad(newlyCreatedTabs);
  }
  
  // Collect all entertainment tabs (both existing and newly opened) - track by ID first
  const allEntertainmentTabs = [...existingEntertainmentTabs];
  
  // Add newly created tabs by ID (they should match, but verify)
  for (const tabId of newlyCreatedTabs) {
    try {
      const tab = await chrome.tabs.get(tabId);
      if (tab && tab.url && matchesDomain(tab.url, entertainmentDomains)) {
        if (!allEntertainmentTabs.includes(tabId)) {
          allEntertainmentTabs.push(tabId);
        }
      }
    } catch (error) {
      // Tab might have been closed
      console.warn(`[Background] Tab ${tabId} no longer exists, skipping`);
    }
  }
  
  // Get updated tabs list and check for any other matching tabs we might have missed
  const allTabs = await chrome.tabs.query({});
  for (const tab of allTabs) {
    if (tab.url && matchesDomain(tab.url, entertainmentDomains)) {
      if (!allEntertainmentTabs.includes(tab.id)) {
        allEntertainmentTabs.push(tab.id);
      }
    }
  }
  
  console.log(`[Background] Found ${allEntertainmentTabs.length} entertainment tabs to process`);
  console.log(`[Background] Entertainment tab IDs: ${allEntertainmentTabs.join(', ')}`);
  
  // Pin entertainment tabs
  for (const tabId of allEntertainmentTabs) {
    try {
      await chrome.tabs.update(tabId, { pinned: true });
    } catch (error) {
      console.error('[Background] Error pinning tab:', error);
    }
  }
  
  // Group entertainment tabs first (before moving)
  if (allEntertainmentTabs.length > 1) {
    try {
      await groupTabsSafely(allEntertainmentTabs, 'Entertainment', 'blue');
    } catch (error) {
      console.error('[Background] Failed to group entertainment tabs:', error);
    }
  } else if (allEntertainmentTabs.length === 1) {
    console.log('[Background] Only 1 entertainment tab, skipping grouping (requires 2+ tabs)');
  } else {
    console.log('[Background] No entertainment tabs found to group');
  }
  
  // Move pinned tabs to front (after grouping)
  if (allEntertainmentTabs.length > 0) {
    try {
      await chrome.tabs.move(allEntertainmentTabs, { index: 0 });
    } catch (error) {
      console.error('[Background] Error moving entertainment tabs:', error);
    }
  }
  
  // Open playlist if URL is provided
  if (playlistUrl) {
    try {
      // Check if playlist is already open (flexible URL matching)
      const existingTab = await findTabByUrl(playlistUrl);
      if (!existingTab) {
        const tabOptions = { url: playlistUrl, active: false };
        if (currentWindowId) {
          tabOptions.windowId = currentWindowId;
        }
        const newTab = await chrome.tabs.create(tabOptions);
        await waitForTabLoad(newTab.id);
        await chrome.tabs.move(newTab.id, { index: 0 });
        await chrome.tabs.update(newTab.id, { pinned: true });
      } else {
        // Activate existing playlist tab
        await chrome.tabs.update(existingTab.id, { active: true });
        await chrome.tabs.move(existingTab.id, { index: 0 });
      }
    } catch (error) {
      console.error('[Background] Error opening playlist:', error);
    }
  }
}

// Custom mood handler: Execute custom mood actions
async function handleCustomMood(config) {
  console.log('[Background] handleCustomMood started');
  const tabs = await chrome.tabs.query({});
  const actions = config.actions || [];
  const autoLaunchDomains = config.autoLaunchDomains || [];
  const matchDomains = config.matchDomains || [];
  const musicUrl = config.musicUrl;
  const currentWindowId = await getCurrentWindowId();
  
  // Track newly created tabs
  const newlyCreatedTabs = [];
  
  // Auto-launch websites
  if (autoLaunchDomains.length > 0) {
    console.log('[Background] Auto-launching websites:', autoLaunchDomains);
    
    for (const domainOrUrl of autoLaunchDomains) {
      // Check if it's already open
      const isOpen = tabs.some(tab => {
        if (!tab.url) return false;
        if (domainOrUrl.startsWith('http://') || domainOrUrl.startsWith('https://')) {
          return tab.url === domainOrUrl || tab.url.startsWith(domainOrUrl);
        }
        return matchesDomain(tab.url, [domainOrUrl]);
      });
      
      if (!isOpen) {
        try {
          const url = domainOrUrl.startsWith('http') ? domainOrUrl : `https://${domainOrUrl}`;
          const tabOptions = { url, active: false };
          if (currentWindowId) {
            tabOptions.windowId = currentWindowId;
          }
          const newTab = await chrome.tabs.create(tabOptions);
          newlyCreatedTabs.push(newTab.id);
          console.log('[Background] Opened:', url);
        } catch (error) {
          console.error(`[Background] Error opening ${domainOrUrl}:`, error);
        }
      }
    }
    
    // Wait for newly created tabs to load
    if (newlyCreatedTabs.length > 0) {
      console.log(`[Background] Waiting for ${newlyCreatedTabs.length} tabs to load...`);
      await waitForTabsLoad(newlyCreatedTabs);
    }
  }
  
  // Collect tabs to process based on match domains or all tabs
  const tabsToProcess = [];
  
  // Collect tabs based on match domains
  if (matchDomains.length > 0) {
    const allTabs = await chrome.tabs.query({});
    for (const tab of allTabs) {
      if (tab.url && matchesDomain(tab.url, matchDomains)) {
        tabsToProcess.push(tab.id);
      }
    }
  } else if (autoLaunchDomains.length > 0) {
    // If no match domains but we have auto-launch domains, use those
    // First add newly created tabs by ID (verify they still exist)
    for (const tabId of newlyCreatedTabs) {
      try {
        const tab = await chrome.tabs.get(tabId);
        if (tab && tab.url && matchesDomain(tab.url, autoLaunchDomains)) {
          if (!tabsToProcess.includes(tabId)) {
            tabsToProcess.push(tabId);
          }
        }
      } catch (error) {
        // Tab might have been closed
        console.warn(`[Background] Tab ${tabId} no longer exists, skipping`);
      }
    }
    // Then check all tabs
    const allTabs = await chrome.tabs.query({});
    for (const tab of allTabs) {
      if (tab.url && matchesDomain(tab.url, autoLaunchDomains)) {
        if (!tabsToProcess.includes(tab.id)) {
          tabsToProcess.push(tab.id);
        }
      }
    }
  } else {
    // If no match domains, process all tabs
    const allTabs = await chrome.tabs.query({});
    tabsToProcess.push(...allTabs.map(tab => tab.id));
  }
  
  console.log('[Background] Processing', tabsToProcess.length, 'tabs with actions:', actions);
  console.log('[Background] Tabs to process IDs:', tabsToProcess.join(', '));
  
  // Process tab actions
  if (actions.length > 0) {
    // Pin tabs
    if (actions.includes('pin')) {
      for (const tabId of tabsToProcess) {
        try {
          await chrome.tabs.update(tabId, { pinned: true });
        } catch (error) {
          console.error('[Background] Error pinning tab:', error);
        }
      }
    }
    
    // Close non-matching tabs
    if (actions.includes('close')) {
      // Get fresh tab list for closing operation
      const allTabs = await chrome.tabs.query({});
      const tabsToClose = allTabs
        .filter(tab => {
          if (matchDomains.length === 0) return false; // Don't close all tabs if no match domains
          return tab.url && !matchesDomain(tab.url, matchDomains);
        })
        .map(tab => tab.id);
      
      if (tabsToClose.length > 0) {
        try {
          await chrome.tabs.remove(tabsToClose);
          console.log('[Background] Closed', tabsToClose.length, 'non-matching tabs');
        } catch (error) {
          console.error('[Background] Error closing tabs:', error);
        }
      }
    }
  }
  
  // Group tabs first (before moving) - always group if we have tabs to process
  if (tabsToProcess.length > 1) {
    try {
      await groupTabsSafely(tabsToProcess, config.name || 'Custom Mood', 'blue');
    } catch (error) {
      console.error('[Background] Failed to group tabs for custom mood:', error);
    }
  } else if (tabsToProcess.length === 1) {
    console.log('[Background] Only 1 tab to process, skipping grouping (requires 2+ tabs)');
  }
  
  // Move processed tabs to front (after grouping)
  if (tabsToProcess.length > 0) {
    try {
      await chrome.tabs.move(tabsToProcess, { index: 0 });
    } catch (error) {
      console.error('[Background] Error moving tabs:', error);
    }
  }
  
  // Open music/ambient sound
  if (musicUrl) {
    try {
      // Check if music URL is already open (flexible URL matching)
      const existingMusicTab = await findTabByUrl(musicUrl);
      if (!existingMusicTab) {
        const tabOptions = { url: musicUrl, active: false };
        if (currentWindowId) {
          tabOptions.windowId = currentWindowId;
        }
        const musicTab = await chrome.tabs.create(tabOptions);
        await waitForTabLoad(musicTab.id);
        await chrome.tabs.move(musicTab.id, { index: 0 });
        await chrome.tabs.update(musicTab.id, { pinned: true });
        console.log('[Background] Opened music/ambient sound:', musicUrl);
      } else {
        await chrome.tabs.update(existingMusicTab.id, { active: true });
        await chrome.tabs.move(existingMusicTab.id, { index: 0 });
      }
    } catch (error) {
      console.error('[Background] Error opening music URL:', error);
    }
  }
  
  console.log('[Background] handleCustomMood completed');
}

// Creative mode: Open design tools and rearrange tabs
async function handleCreativeMode(config) {
  console.log('[Background] handleCreativeMode started');
  const tabs = await chrome.tabs.query({});
  const designTools = config.designTools || [];
  const currentWindowId = await getCurrentWindowId();
  
  // Track existing and newly created tabs
  const existingDesignTabs = [];
  const newlyCreatedTabs = [];
  const designToolUrls = {};
  
  // Check which design tools are already open - collect ALL matching tabs, not just first
  for (const tool of designTools) {
    const toolUrl = `https://${tool}`;
    designToolUrls[tool] = toolUrl;
    
    for (const tab of tabs) {
      if (tab.url && matchesDomain(tab.url, [tool])) {
        if (!existingDesignTabs.includes(tab.id)) {
          existingDesignTabs.push(tab.id);
        }
      }
    }
  }
  
  // Open missing design tools in current window
  for (const [tool, url] of Object.entries(designToolUrls)) {
    const isOpen = tabs.some(tab => tab.url && matchesDomain(tab.url, [tool]));
    if (!isOpen) {
      try {
        console.log('[Background] Opening design tool:', tool);
        const tabOptions = { url, active: false };
        if (currentWindowId) {
          tabOptions.windowId = currentWindowId;
        }
        const newTab = await chrome.tabs.create(tabOptions);
        newlyCreatedTabs.push(newTab.id);
      } catch (error) {
        console.error(`[Background] Error opening ${tool}:`, error);
      }
    }
  }
  
  // Wait for newly created tabs to load
  if (newlyCreatedTabs.length > 0) {
    console.log(`[Background] Waiting for ${newlyCreatedTabs.length} tabs to load...`);
    await waitForTabsLoad(newlyCreatedTabs);
  }
  
  // Collect all design tool tabs (both existing and newly opened) - track by ID first
  const allDesignTabs = [...existingDesignTabs];
  
  // Add newly created tabs by ID (they should match, but verify)
  for (const tabId of newlyCreatedTabs) {
    try {
      const tab = await chrome.tabs.get(tabId);
      if (tab && tab.url && matchesDomain(tab.url, designTools)) {
        if (!allDesignTabs.includes(tabId)) {
          allDesignTabs.push(tabId);
        }
      }
    } catch (error) {
      // Tab might have been closed
      console.warn(`[Background] Tab ${tabId} no longer exists, skipping`);
    }
  }
  
  // Get updated tabs list and check for any other matching tabs we might have missed
  const allTabs = await chrome.tabs.query({});
  for (const tab of allTabs) {
    if (tab.url && matchesDomain(tab.url, designTools)) {
      if (!allDesignTabs.includes(tab.id)) {
        allDesignTabs.push(tab.id);
      }
    }
  }
  
  console.log(`[Background] Found ${allDesignTabs.length} design tool tabs to process`);
  console.log(`[Background] Design tool tab IDs: ${allDesignTabs.join(', ')}`);
  
  // Group design tool tabs first (before moving)
  if (allDesignTabs.length > 1) {
    try {
      await groupTabsSafely(allDesignTabs, 'Design Tools', 'pink');
    } catch (error) {
      console.error('[Background] Failed to group design tabs:', error);
    }
  } else if (allDesignTabs.length === 1) {
    console.log('[Background] Only 1 design tool tab, skipping grouping (requires 2+ tabs)');
  } else {
    console.log('[Background] No design tool tabs found to group');
  }
  
  // Move design tabs to front (after grouping)
  if (allDesignTabs.length > 0) {
    try {
      await chrome.tabs.move(allDesignTabs, { index: 0 });
    } catch (error) {
      console.error('[Background] Error moving design tabs:', error);
    }
  }
}

