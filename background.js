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
    if (!result.moods) {
      chrome.storage.sync.set(DEFAULT_CONFIG);
    } else {
      // Merge with defaults to ensure all properties exist
      const merged = {
        moods: {
          focused: { ...DEFAULT_CONFIG.moods.focused, ...result.moods.focused },
          relaxed: { ...DEFAULT_CONFIG.moods.relaxed, ...result.moods.relaxed },
          creative: { ...DEFAULT_CONFIG.moods.creative, ...result.moods.creative }
        }
      };
      chrome.storage.sync.set(merged);
    }
  });
});

// Helper function to get domain from URL
function getDomain(url) {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname.replace('www.', '');
  } catch (e) {
    return '';
  }
}

// Helper function to check if domain matches any in list
function matchesDomain(url, domainList) {
  const domain = getDomain(url);
  return domainList.some(d => domain.includes(d) || domain.endsWith('.' + d));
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
    
    // Apply theme
    console.log('[Background] Applying theme...');
    await applyTheme(config.theme);
    console.log('[Background] Theme applied successfully');
    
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
        const customMoods = result.customMoods || {};
        resolve(customMoods[mood]);
      });
    } else {
      chrome.storage.sync.get(['moods'], (result) => {
        const moods = result.moods || DEFAULT_CONFIG.moods;
        resolve(moods[mood] || DEFAULT_CONFIG.moods[mood]);
      });
    }
  });
}

// Apply Chrome theme
async function applyTheme(theme) {
  return new Promise((resolve, reject) => {
    // Check if chrome.theme API is available
    if (!chrome.theme || typeof chrome.theme.update !== 'function') {
      console.warn('[Background] chrome.theme API is not available. Theme will not be applied.');
      // Don't reject - just resolve without applying theme
      // This allows mood switching to continue even if theme API is unavailable
      resolve();
      return;
    }
    
    console.log('[Background] Updating theme with:', theme);
    chrome.theme.update(theme, () => {
      if (chrome.runtime.lastError) {
        console.error('[Background] Theme update error:', chrome.runtime.lastError);
        // Don't reject - just log the error and continue
        // This allows mood switching to succeed even if theme fails
        console.warn('[Background] Continuing without theme update');
        resolve();
      } else {
        console.log('[Background] Theme updated successfully');
        resolve();
      }
    });
  });
}

// Focused mode: Open work tabs and group them by domain
async function handleFocusedMode(config) {
  console.log('[Background] handleFocusedMode started');
  const tabs = await chrome.tabs.query({});
  const workDomains = config.workDomains || [];
  
  // Check which work domains are already open
  const openWorkTabs = [];
  const workDomainUrls = {};
  
  for (const domain of workDomains) {
    const domainUrl = `https://${domain}`;
    workDomainUrls[domain] = domainUrl;
    
    for (const tab of tabs) {
      if (tab.url && matchesDomain(tab.url, [domain])) {
        openWorkTabs.push(tab.id);
        break;
      }
    }
  }
  
  // Open missing work domains
  for (const [domain, url] of Object.entries(workDomainUrls)) {
    const isOpen = tabs.some(tab => tab.url && matchesDomain(tab.url, [domain]));
    if (!isOpen) {
      try {
        console.log('[Background] Opening work domain:', domain);
        const newTab = await chrome.tabs.create({ url, active: false });
        openWorkTabs.push(newTab.id);
      } catch (error) {
        console.error(`[Background] Error opening ${domain}:`, error);
      }
    }
  }
  
  // Get updated tabs list after opening new ones
  const allTabs = await chrome.tabs.query({});
  
  // Collect all work tabs (both existing and newly opened)
  const allWorkTabs = [];
  for (const tab of allTabs) {
    if (tab.url && matchesDomain(tab.url, workDomains)) {
      allWorkTabs.push(tab.id);
    }
  }
  
  // Group work tabs by domain
  const domainGroups = {};
  for (const tab of allTabs) {
    if (tab.url && matchesDomain(tab.url, workDomains)) {
      const domain = getDomain(tab.url);
      if (domain) {
        if (!domainGroups[domain]) {
          domainGroups[domain] = [];
        }
        domainGroups[domain].push(tab.id);
      }
    }
  }
  
  // Create groups for each domain (only if 2+ tabs)
  if (allWorkTabs.length > 1) {
    try {
      const groupId = await chrome.tabs.group({ tabIds: allWorkTabs });
      await chrome.tabGroups.update(groupId, {
        title: 'Work Tabs',
        color: 'yellow'
      });
    } catch (error) {
      console.error('[Background] Error grouping work tabs:', error);
      // Try grouping by domain if single group fails
      for (const [domain, tabIds] of Object.entries(domainGroups)) {
        if (tabIds.length > 1) {
          try {
            const groupId = await chrome.tabs.group({ tabIds });
            await chrome.tabGroups.update(groupId, {
              title: domain,
              color: 'yellow'
            });
          } catch (domainError) {
            console.error(`[Background] Error grouping tabs for ${domain}:`, domainError);
          }
        }
      }
    }
  }
  
  // Move work tabs to front
  if (allWorkTabs.length > 0) {
    try {
      await chrome.tabs.move(allWorkTabs, { index: 0 });
    } catch (error) {
      console.error('[Background] Error moving work tabs:', error);
    }
  }
}

// Relaxed mode: Pin entertainment tabs and open playlist
async function handleRelaxedMode(config) {
  const tabs = await chrome.tabs.query({});
  const entertainmentDomains = config.entertainmentDomains || [];
  const playlistUrl = config.playlistUrl || '';
  
  // Pin entertainment tabs
  const entertainmentTabs = [];
  for (const tab of tabs) {
    if (tab.url && matchesDomain(tab.url, entertainmentDomains)) {
      entertainmentTabs.push(tab.id);
    }
  }
  
  for (const tabId of entertainmentTabs) {
    try {
      await chrome.tabs.update(tabId, { pinned: true });
    } catch (error) {
      console.error('Error pinning tab:', error);
    }
  }
  
  // Move pinned tabs to front
  if (entertainmentTabs.length > 0) {
    try {
      await chrome.tabs.move(entertainmentTabs, { index: 0 });
    } catch (error) {
      console.error('Error moving entertainment tabs:', error);
    }
  }
  
  // Open playlist if URL is provided
  if (playlistUrl) {
    try {
      // Check if playlist is already open
      const existingTabs = await chrome.tabs.query({ url: playlistUrl });
      if (existingTabs.length === 0) {
        const newTab = await chrome.tabs.create({ url: playlistUrl, active: false });
        await chrome.tabs.move(newTab.id, { index: 0 });
        await chrome.tabs.update(newTab.id, { pinned: true });
      } else {
        // Activate existing playlist tab
        await chrome.tabs.update(existingTabs[0].id, { active: true });
        await chrome.tabs.move(existingTabs[0].id, { index: 0 });
      }
    } catch (error) {
      console.error('Error opening playlist:', error);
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
  
  // Auto-launch websites
  if (autoLaunchDomains.length > 0) {
    console.log('[Background] Auto-launching websites:', autoLaunchDomains);
    const openedTabs = [];
    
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
          const newTab = await chrome.tabs.create({ url, active: false });
          openedTabs.push(newTab.id);
          console.log('[Background] Opened:', url);
        } catch (error) {
          console.error(`[Background] Error opening ${domainOrUrl}:`, error);
        }
      }
    }
    
    // Get updated tabs after opening
    const allTabs = await chrome.tabs.query({});
    
    // Process tab actions
    if (actions.length > 0) {
      const tabsToProcess = [];
      
      // Collect tabs based on match domains
      if (matchDomains.length > 0) {
        for (const tab of allTabs) {
          if (tab.url && matchesDomain(tab.url, matchDomains)) {
            tabsToProcess.push(tab.id);
          }
        }
      } else {
        // If no match domains, process all tabs
        tabsToProcess.push(...allTabs.map(tab => tab.id));
      }
      
      console.log('[Background] Processing', tabsToProcess.length, 'tabs with actions:', actions);
      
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
      
      // Group tabs
      if (actions.includes('group') && tabsToProcess.length > 1) {
        try {
          const groupId = await chrome.tabs.group({ tabIds: tabsToProcess });
          await chrome.tabGroups.update(groupId, {
            title: config.name || 'Custom Mood',
            color: 'blue'
          });
          console.log('[Background] Grouped', tabsToProcess.length, 'tabs');
        } catch (error) {
          console.error('[Background] Error grouping tabs:', error);
        }
      }
      
      // Close non-matching tabs
      if (actions.includes('close')) {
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
      
      // Move processed tabs to front
      if (tabsToProcess.length > 0) {
        try {
          await chrome.tabs.move(tabsToProcess, { index: 0 });
        } catch (error) {
          console.error('[Background] Error moving tabs:', error);
        }
      }
    }
    
    // Open music/ambient sound
    if (musicUrl) {
      try {
        const existingMusicTabs = await chrome.tabs.query({ url: musicUrl });
        if (existingMusicTabs.length === 0) {
          const musicTab = await chrome.tabs.create({ url: musicUrl, active: false });
          await chrome.tabs.move(musicTab.id, { index: 0 });
          await chrome.tabs.update(musicTab.id, { pinned: true });
          console.log('[Background] Opened music/ambient sound:', musicUrl);
        } else {
          await chrome.tabs.update(existingMusicTabs[0].id, { active: true });
          await chrome.tabs.move(existingMusicTabs[0].id, { index: 0 });
        }
      } catch (error) {
        console.error('[Background] Error opening music URL:', error);
      }
    }
  }
  
  console.log('[Background] handleCustomMood completed');
}

// Creative mode: Open design tools and rearrange tabs
async function handleCreativeMode(config) {
  const tabs = await chrome.tabs.query({});
  const designTools = config.designTools || [];
  
  // Check which design tools are already open
  const openDesignTabs = [];
  const designToolUrls = {};
  
  for (const tool of designTools) {
    const toolUrl = `https://${tool}`;
    designToolUrls[tool] = toolUrl;
    
    for (const tab of tabs) {
      if (tab.url && matchesDomain(tab.url, [tool])) {
        openDesignTabs.push(tab.id);
        break;
      }
    }
  }
  
  // Open missing design tools
  for (const [tool, url] of Object.entries(designToolUrls)) {
    const isOpen = tabs.some(tab => tab.url && matchesDomain(tab.url, [tool]));
    if (!isOpen) {
      try {
        const newTab = await chrome.tabs.create({ url, active: false });
        openDesignTabs.push(newTab.id);
      } catch (error) {
        console.error(`Error opening ${tool}:`, error);
      }
    }
  }
  
  // Group design tool tabs
  if (openDesignTabs.length > 1) {
    try {
      const groupId = await chrome.tabs.group({ tabIds: openDesignTabs });
      await chrome.tabGroups.update(groupId, {
        title: 'Design Tools',
        color: 'pink'
      });
    } catch (error) {
      console.error('Error grouping design tabs:', error);
    }
  }
  
  // Move design tabs to front
  if (openDesignTabs.length > 0) {
    try {
      await chrome.tabs.move(openDesignTabs, { index: 0 });
    } catch (error) {
      console.error('Error moving design tabs:', error);
    }
  }
}

