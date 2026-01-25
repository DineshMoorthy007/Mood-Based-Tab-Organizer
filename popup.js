// Load and refresh current mood display
function refreshCurrentMood() {
  chrome.storage.sync.get(['currentMood', 'currentMoodIsCustom', 'customMoods'], (result) => {
    let currentMood = result.currentMood || 'none';
    let isCustom = result.currentMoodIsCustom === true;
    
    // Validate that the stored mood still exists
    if (isCustom && currentMood !== 'none') {
      const customMoods = result.customMoods || {};
      if (!customMoods[currentMood]) {
        // Custom mood no longer exists, reset to none
        console.log('[Popup] Custom mood no longer exists, resetting to none');
        currentMood = 'none';
        isCustom = false;
        chrome.storage.sync.set({ currentMood: 'none', currentMoodIsCustom: false });
      }
    } else if (!isCustom && currentMood !== 'none') {
      // Validate default mood
      const validMoods = ['focused', 'relaxed', 'creative'];
      if (!validMoods.includes(currentMood)) {
        console.log('[Popup] Invalid mood stored, resetting to none');
        currentMood = 'none';
        chrome.storage.sync.set({ currentMood: 'none', currentMoodIsCustom: false });
      }
    }
    
    // Update display with proper name
    updateCurrentMoodDisplay(currentMood, isCustom, result.customMoods);
    
    // Load and display custom moods
    if (result.customMoods && Object.keys(result.customMoods).length > 0) {
      loadCustomMoods(result.customMoods);
    }
  });
}

// Initial load
refreshCurrentMood();

// Request theme reapplication when popup opens
chrome.runtime.sendMessage({ action: 'reapplyTheme' }, (response) => {
  if (chrome.runtime.lastError) {
    console.log('[Popup] Could not reapply theme:', chrome.runtime.lastError);
  } else if (response && response.success) {
    console.log('[Popup] Theme reapplied successfully');
  }
});

// Refresh when popup becomes visible (in case it was already open)
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    refreshCurrentMood();
  }
});

// Also refresh on window focus (when popup is opened)
window.addEventListener('focus', refreshCurrentMood);

// Load and display custom moods
function loadCustomMoods(customMoods) {
  const section = document.getElementById('customMoodsSection');
  const list = document.getElementById('customMoodsList');
  
  if (!customMoods || Object.keys(customMoods).length === 0) {
    section.style.display = 'none';
    return;
  }
  
  section.style.display = 'block';
  list.innerHTML = '';
  
  Object.entries(customMoods).forEach(([moodId, mood]) => {
    const btn = document.createElement('button');
    btn.className = 'custom-mood-btn';
    btn.dataset.mood = moodId;
    btn.dataset.isCustom = 'true';
    
    // Set background color from mood color
    const rgb = hexToRgb(mood.color || '#667eea');
    btn.style.background = `linear-gradient(135deg, ${mood.color || '#667eea'} 0%, ${adjustBrightness(mood.color || '#667eea', -20)} 100%)`;
    btn.style.color = getContrastColor(mood.color || '#667eea');
    
    btn.innerHTML = `
      <span class="custom-mood-icon-small">${mood.icon || '🎨'}</span>
      <span class="custom-mood-label">${mood.name}</span>
    `;
    
    list.appendChild(btn);
  });
  
  // Add click handlers for custom mood buttons
  document.querySelectorAll('.custom-mood-btn').forEach(button => {
    button.addEventListener('click', async (e) => {
      const moodId = e.currentTarget.dataset.mood;
      handleMoodClick(moodId, true);
    });
  });
}

// Helper functions for colors
function hexToRgb(hex) {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result ? {
    r: parseInt(result[1], 16),
    g: parseInt(result[2], 16),
    b: parseInt(result[3], 16)
  } : null;
}

function adjustBrightness(hex, percent) {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  
  const r = Math.max(0, Math.min(255, rgb.r + percent));
  const g = Math.max(0, Math.min(255, rgb.g + percent));
  const b = Math.max(0, Math.min(255, rgb.b + percent));
  
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

function getContrastColor(hex) {
  const rgb = hexToRgb(hex);
  if (!rgb) return '#fff';
  
  const brightness = (rgb.r * 299 + rgb.g * 587 + rgb.b * 114) / 1000;
  return brightness > 128 ? '#333' : '#fff';
}

// Update current mood display
function updateCurrentMoodDisplay(mood, isCustom = false, customMoods = null) {
  const currentMoodValue = document.getElementById('currentMoodValue');
  
  if (mood === 'none' || !mood) {
    currentMoodValue.textContent = 'None';
    currentMoodValue.style.opacity = '0.6';
    return;
  }
  
  // Get the proper mood name
  let moodName = mood;
  
  if (isCustom && customMoods && customMoods[mood]) {
    // Custom mood - use the actual name
    moodName = customMoods[mood].name || mood;
  } else if (isCustom) {
    // Custom mood but customMoods not provided, fetch it
    chrome.storage.sync.get(['customMoods'], (result) => {
      const customMoods = result.customMoods || {};
      const customMood = customMoods[mood];
      if (customMood) {
        currentMoodValue.textContent = customMood.name || mood;
        currentMoodValue.style.opacity = '1';
      } else {
        // Custom mood not found, reset to none
        currentMoodValue.textContent = 'None';
        currentMoodValue.style.opacity = '0.6';
        chrome.storage.sync.set({ currentMood: 'none', currentMoodIsCustom: false });
      }
    });
    return;
  } else {
    // Default mood - capitalize first letter
    moodName = mood.charAt(0).toUpperCase() + mood.slice(1);
  }
  
  currentMoodValue.textContent = moodName;
  currentMoodValue.style.opacity = '1';
}

// Show error message
function showError(message) {
  const errorEl = document.getElementById('errorMessage');
  errorEl.textContent = message;
  errorEl.style.display = 'block';
  
  // Hide after 5 seconds
  setTimeout(() => {
    errorEl.style.display = 'none';
  }, 5000);
}

// Show status message
function showStatus(message) {
  const statusEl = document.getElementById('statusMessage');
  statusEl.textContent = message;
  statusEl.style.display = 'block';
  
  // Hide after 3 seconds
  setTimeout(() => {
    statusEl.style.display = 'none';
  }, 3000);
}

// Hide all messages
function hideMessages() {
  document.getElementById('errorMessage').style.display = 'none';
  document.getElementById('statusMessage').style.display = 'none';
}

// Handle mood button clicks (both default and custom)
function handleMoodClick(mood, isCustom = false) {
  console.log('[Popup] Mood button clicked:', mood, 'isCustom:', isCustom);
  
  const button = isCustom 
    ? document.querySelector(`[data-mood="${mood}"][data-is-custom="true"]`)
    : document.querySelector(`[data-mood="${mood}"]`);
  
  if (!button) return;
  
  processMoodChange(mood, isCustom, button);
}

// Process mood change
async function processMoodChange(mood, isCustom, button) {
    
  // Hide any previous messages
  hideMessages();
  
  // Disable button and show loading state
  button.classList.add('loading', 'active');
  const allButtons = document.querySelectorAll('.mood-btn, .custom-mood-btn');
  allButtons.forEach(btn => btn.disabled = true);
  
  try {
    console.log('[Popup] Sending message to background script...');
    
    // Send message to background script with timeout
    const response = await Promise.race([
      chrome.runtime.sendMessage({
        action: 'setMood',
        mood: mood,
        isCustom: isCustom
      }),
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Request timeout: Service worker may be inactive')), 10000)
      )
    ]);
      
      console.log('[Popup] Received response:', response);
      
      // Check if response exists (service worker might be inactive)
      if (!response) {
        console.error('[Popup] No response from background script - service worker may be inactive');
        showError('Unable to connect to extension. Please reload the extension and try again.');
        return;
      }
      
    if (response.success) {
      console.log('[Popup] Mood change successful');
      
      // Get mood name for display
      let moodName = mood;
      if (isCustom) {
        chrome.storage.sync.get(['customMoods'], (result) => {
          const customMoods = result.customMoods || {};
          moodName = customMoods[mood]?.name || mood;
        });
      } else {
        moodName = mood.charAt(0).toUpperCase() + mood.slice(1);
      }
      
      // Save current mood to storage first
      chrome.storage.sync.set({ currentMood: mood, currentMoodIsCustom: isCustom }, () => {
        if (chrome.runtime.lastError) {
          console.error('[Popup] Error saving mood to storage:', chrome.runtime.lastError);
        } else {
          // Update display after saving
          chrome.storage.sync.get(['customMoods'], (result) => {
            updateCurrentMoodDisplay(mood, isCustom, result.customMoods);
          });
        }
      });
      
      // Show success message
      showStatus(`Switched to ${moodName} mode! 🎉`);
      
      // Close popup after a brief delay
      setTimeout(() => {
        window.close();
      }, 800);
    } else {
      const errorMsg = response.error || 'Unknown error occurred';
      console.error('[Popup] Failed to set mood:', errorMsg);
      showError(`Failed to switch mood: ${errorMsg}`);
    }
  } catch (error) {
    console.error('[Popup] Error setting mood:', error);
    
    // Check if it's a connection error
    if (error.message && error.message.includes('timeout')) {
      showError('Extension service worker is inactive. Please reload the extension and try again.');
    } else if (error.message && error.message.includes('Could not establish connection')) {
      showError('Unable to connect to extension background. Please reload the extension.');
    } else {
      showError(`Error: ${error.message || 'Unknown error occurred'}`);
    }
  } finally {
    // Re-enable buttons
    allButtons.forEach(btn => {
      btn.disabled = false;
      btn.classList.remove('loading');
    });
    
    // Remove active class after animation
    setTimeout(() => {
      button.classList.remove('active');
    }, 500);
  }
}

// Handle mood button clicks
document.querySelectorAll('.mood-btn').forEach(button => {
  button.addEventListener('click', async (e) => {
    const mood = e.currentTarget.dataset.mood;
    handleMoodClick(mood, false);
  });
});

