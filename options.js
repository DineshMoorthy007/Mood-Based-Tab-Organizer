// Default configurations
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

// Helper function to generate theme colors from base color
function generateThemeColors(baseColor) {
  // Convert hex to RGB
  const hex = baseColor.replace('#', '');
  const r = parseInt(hex.substr(0, 2), 16);
  const g = parseInt(hex.substr(2, 2), 16);
  const b = parseInt(hex.substr(4, 2), 16);
  
  // Calculate brightness to determine text color
  const brightness = (r * 299 + g * 587 + b * 114) / 1000;
  const textColor = brightness > 128 ? '#333333' : '#FFFFFF';
  
  // Create lighter variant for toolbar
  const lighterR = Math.min(255, r + 30);
  const lighterG = Math.min(255, g + 30);
  const lighterB = Math.min(255, b + 30);
  const lighterColor = `#${lighterR.toString(16).padStart(2, '0')}${lighterG.toString(16).padStart(2, '0')}${lighterB.toString(16).padStart(2, '0')}`;
  
  return {
    frame: baseColor,
    tab_background_text: textColor,
    tab_text: textColor,
    toolbar: lighterColor,
    toolbar_text: textColor,
    toolbar_field: '#FFFFFF',
    toolbar_field_text: '#333333',
    toolbar_top_separator: baseColor,
    toolbar_bottom_separator: baseColor,
    toolbar_vertical_separator: baseColor,
    toolbar_inactive_separator: baseColor,
    toolbar_button_icon: textColor,
    button_background: baseColor
  };
}

// Load current preferences
function loadPreferences() {
  chrome.storage.sync.get(['moods'], (result) => {
    const moods = result.moods || DEFAULT_CONFIG.moods;
    
    // Load Focused mode
    document.getElementById('focused-color').value = moods.focused.color;
    document.getElementById('focused-domains').value = moods.focused.workDomains.join('\n');
    
    // Load Relaxed mode
    document.getElementById('relaxed-color').value = moods.relaxed.color;
    document.getElementById('relaxed-domains').value = moods.relaxed.entertainmentDomains.join('\n');
    document.getElementById('relaxed-playlist').value = moods.relaxed.playlistUrl || '';
    
    // Load Creative mode
    document.getElementById('creative-color').value = moods.creative.color;
    document.getElementById('creative-tools').value = moods.creative.designTools.join('\n');
  });
}

// Save preferences
function savePreferences() {
  // Get values from form
  const focusedColor = document.getElementById('focused-color').value;
  const focusedDomains = document.getElementById('focused-domains').value
    .split('\n')
    .map(d => d.trim())
    .filter(d => d.length > 0);
  
  const relaxedColor = document.getElementById('relaxed-color').value;
  const relaxedDomains = document.getElementById('relaxed-domains').value
    .split('\n')
    .map(d => d.trim())
    .filter(d => d.length > 0);
  const relaxedPlaylist = document.getElementById('relaxed-playlist').value.trim();
  
  const creativeColor = document.getElementById('creative-color').value;
  const creativeTools = document.getElementById('creative-tools').value
    .split('\n')
    .map(d => d.trim())
    .filter(d => d.length > 0);
  
  // Validate URLs
  if (relaxedPlaylist && !isValidUrl(relaxedPlaylist)) {
    showStatus('Please enter a valid URL for the playlist', 'error');
    return;
  }
  
  // Build configuration
  const config = {
    moods: {
      focused: {
        workDomains: focusedDomains.length > 0 ? focusedDomains : DEFAULT_CONFIG.moods.focused.workDomains,
        color: focusedColor,
        theme: {
          images: {},
          colors: generateThemeColors(focusedColor)
        }
      },
      relaxed: {
        entertainmentDomains: relaxedDomains.length > 0 ? relaxedDomains : DEFAULT_CONFIG.moods.relaxed.entertainmentDomains,
        playlistUrl: relaxedPlaylist || DEFAULT_CONFIG.moods.relaxed.playlistUrl,
        color: relaxedColor,
        theme: {
          images: {},
          colors: generateThemeColors(relaxedColor)
        }
      },
      creative: {
        designTools: creativeTools.length > 0 ? creativeTools : DEFAULT_CONFIG.moods.creative.designTools,
        color: creativeColor,
        theme: {
          images: {},
          colors: generateThemeColors(creativeColor)
        }
      }
    }
  };
  
  // Save to storage
  chrome.storage.sync.set(config, () => {
    if (chrome.runtime.lastError) {
      showStatus('Error saving preferences: ' + chrome.runtime.lastError.message, 'error');
    } else {
      showStatus('Preferences saved successfully! 🎉', 'success');
    }
  });
}

// Reset to defaults
function resetToDefaults() {
  if (confirm('Are you sure you want to reset all preferences to defaults?')) {
    document.getElementById('focused-color').value = DEFAULT_CONFIG.moods.focused.color;
    document.getElementById('focused-domains').value = DEFAULT_CONFIG.moods.focused.workDomains.join('\n');
    
    document.getElementById('relaxed-color').value = DEFAULT_CONFIG.moods.relaxed.color;
    document.getElementById('relaxed-domains').value = DEFAULT_CONFIG.moods.relaxed.entertainmentDomains.join('\n');
    document.getElementById('relaxed-playlist').value = DEFAULT_CONFIG.moods.relaxed.playlistUrl;
    
    document.getElementById('creative-color').value = DEFAULT_CONFIG.moods.creative.color;
    document.getElementById('creative-tools').value = DEFAULT_CONFIG.moods.creative.designTools.join('\n');
    
    chrome.storage.sync.set(DEFAULT_CONFIG, () => {
      if (chrome.runtime.lastError) {
        showStatus('Error resetting preferences: ' + chrome.runtime.lastError.message, 'error');
      } else {
        showStatus('Reset to defaults successful!', 'success');
      }
    });
  }
}

// Validate URL
function isValidUrl(string) {
  try {
    const url = new URL(string);
    return url.protocol === 'http:' || url.protocol === 'https:';
  } catch (_) {
    return false;
  }
}

// Show status message
function showStatus(message, type = 'info') {
  const statusEl = document.getElementById('status-message');
  statusEl.textContent = message;
  statusEl.className = `status-message ${type} show`;
  
  setTimeout(() => {
    statusEl.classList.remove('show');
  }, 3000);
}

// Custom Moods Management
let customMoods = {};
let editingMoodId = null;

// Load custom moods
function loadCustomMoods() {
  chrome.storage.sync.get(['customMoods'], (result) => {
    customMoods = result.customMoods || {};
    renderCustomMoods();
  });
}

// Render custom moods list
function renderCustomMoods() {
  const container = document.getElementById('custom-moods-list');
  container.innerHTML = '';
  
  const moodIds = Object.keys(customMoods);
  if (moodIds.length === 0) {
    container.innerHTML = '<p style="text-align: center; color: #999; padding: 20px;">No custom moods yet. Click "Add Custom Mood" to create one!</p>';
    return;
  }
  
  moodIds.forEach(moodId => {
    const mood = customMoods[moodId];
    const item = document.createElement('div');
    item.className = 'custom-mood-item';
    item.innerHTML = `
      <div class="custom-mood-info">
        <div class="custom-mood-icon">${mood.icon || '🎨'}</div>
        <div class="custom-mood-details">
          <h3>${mood.name}</h3>
          <p>${mood.autoLaunchDomains?.length || 0} sites • ${mood.actions?.join(', ') || 'No actions'}</p>
        </div>
      </div>
      <div class="custom-mood-actions">
        <button class="btn btn-secondary btn-small edit-mood" data-mood-id="${moodId}">✏️ Edit</button>
        <button class="btn btn-danger btn-small delete-mood" data-mood-id="${moodId}">🗑️ Delete</button>
      </div>
    `;
    container.appendChild(item);
  });
  
  // Add event listeners
  document.querySelectorAll('.edit-mood').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const moodId = e.target.closest('.edit-mood').dataset.moodId;
      editCustomMood(moodId);
    });
  });
  
  document.querySelectorAll('.delete-mood').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const moodId = e.target.closest('.delete-mood').dataset.moodId;
      deleteCustomMood(moodId);
    });
  });
}

// Open modal for adding/editing
function openCustomMoodModal(moodId = null) {
  editingMoodId = moodId;
  const modal = document.getElementById('custom-mood-modal');
  const title = document.getElementById('modal-title');
  
  if (moodId && customMoods[moodId]) {
    // Edit mode
    title.textContent = 'Edit Custom Mood';
    const mood = customMoods[moodId];
    document.getElementById('custom-mood-name').value = mood.name || '';
    document.getElementById('custom-mood-icon').value = mood.icon || '';
    document.getElementById('custom-mood-color').value = mood.color || '#667eea';
    document.getElementById('custom-mood-domains').value = (mood.autoLaunchDomains || []).join('\n');
    document.getElementById('custom-mood-music').value = mood.musicUrl || '';
    document.getElementById('custom-mood-pin').checked = mood.actions?.includes('pin') || false;
    document.getElementById('custom-mood-group').checked = mood.actions?.includes('group') || false;
    document.getElementById('custom-mood-close').checked = mood.actions?.includes('close') || false;
    document.getElementById('custom-mood-match-domains').value = (mood.matchDomains || []).join('\n');
  } else {
    // Add mode
    title.textContent = 'Add Custom Mood';
    document.getElementById('custom-mood-name').value = '';
    document.getElementById('custom-mood-icon').value = '';
    document.getElementById('custom-mood-color').value = '#667eea';
    document.getElementById('custom-mood-domains').value = '';
    document.getElementById('custom-mood-music').value = '';
    document.getElementById('custom-mood-pin').checked = false;
    document.getElementById('custom-mood-group').checked = true;
    document.getElementById('custom-mood-close').checked = false;
    document.getElementById('custom-mood-match-domains').value = '';
  }
  
  modal.style.display = 'flex';
}

// Save custom mood
function saveCustomMood() {
  const name = document.getElementById('custom-mood-name').value.trim();
  if (!name) {
    showStatus('Please enter a mood name', 'error');
    return;
  }
  
  const icon = document.getElementById('custom-mood-icon').value.trim() || '🎨';
  const color = document.getElementById('custom-mood-color').value;
  const domains = document.getElementById('custom-mood-domains').value
    .split('\n')
    .map(d => d.trim())
    .filter(d => d.length > 0);
  
  const musicUrl = document.getElementById('custom-mood-music').value.trim();
  if (musicUrl && !isValidUrl(musicUrl)) {
    showStatus('Please enter a valid URL for music/ambient sound', 'error');
    return;
  }
  
  const actions = [];
  if (document.getElementById('custom-mood-pin').checked) actions.push('pin');
  if (document.getElementById('custom-mood-group').checked) actions.push('group');
  if (document.getElementById('custom-mood-close').checked) actions.push('close');
  
  const matchDomains = document.getElementById('custom-mood-match-domains').value
    .split('\n')
    .map(d => d.trim())
    .filter(d => d.length > 0);
  
  const moodId = editingMoodId || `custom_${Date.now()}`;
  const mood = {
    name,
    icon,
    color,
    autoLaunchDomains: domains,
    musicUrl: musicUrl || null,
    actions,
    matchDomains,
    theme: {
      images: {},
      colors: generateThemeColors(color)
    }
  };
  
  customMoods[moodId] = mood;
  
  chrome.storage.sync.set({ customMoods }, () => {
    if (chrome.runtime.lastError) {
      showStatus('Error saving custom mood: ' + chrome.runtime.lastError.message, 'error');
    } else {
      showStatus('Custom mood saved successfully! 🎉', 'success');
      renderCustomMoods();
      closeCustomMoodModal();
    }
  });
}

// Delete custom mood
function deleteCustomMood(moodId) {
  if (!confirm(`Are you sure you want to delete "${customMoods[moodId]?.name}"?`)) {
    return;
  }
  
  delete customMoods[moodId];
  chrome.storage.sync.set({ customMoods }, () => {
    if (chrome.runtime.lastError) {
      showStatus('Error deleting custom mood: ' + chrome.runtime.lastError.message, 'error');
    } else {
      showStatus('Custom mood deleted successfully', 'success');
      renderCustomMoods();
    }
  });
}

// Edit custom mood
function editCustomMood(moodId) {
  openCustomMoodModal(moodId);
}

// Close modal
function closeCustomMoodModal() {
  document.getElementById('custom-mood-modal').style.display = 'none';
  editingMoodId = null;
}

// Update savePreferences to preserve custom moods
const originalSavePreferences = savePreferences;
savePreferences = function() {
  originalSavePreferences();
  // Custom moods are saved separately, so we just ensure they're preserved
  chrome.storage.sync.get(['customMoods'], (result) => {
    if (result.customMoods) {
      customMoods = result.customMoods;
    }
  });
};

// Event listeners
document.addEventListener('DOMContentLoaded', () => {
  loadPreferences();
  loadCustomMoods();
  
  // Request theme reapplication when options page opens
  chrome.runtime.sendMessage({ action: 'reapplyTheme' }, (response) => {
    if (chrome.runtime.lastError) {
      console.log('[Options] Could not reapply theme:', chrome.runtime.lastError);
    } else if (response && response.success) {
      console.log('[Options] Theme reapplied successfully');
    }
  });
  
  document.getElementById('save-btn').addEventListener('click', savePreferences);
  document.getElementById('reset-btn').addEventListener('click', resetToDefaults);
  
  // Custom moods
  document.getElementById('add-custom-mood-btn').addEventListener('click', () => openCustomMoodModal());
  document.getElementById('modal-close').addEventListener('click', closeCustomMoodModal);
  document.getElementById('modal-cancel').addEventListener('click', closeCustomMoodModal);
  document.getElementById('modal-save').addEventListener('click', saveCustomMood);
  
  // Close modal on outside click
  document.getElementById('custom-mood-modal').addEventListener('click', (e) => {
    if (e.target.id === 'custom-mood-modal') {
      closeCustomMoodModal();
    }
  });
  
  // Update theme preview on color change
  document.querySelectorAll('.color-picker').forEach(picker => {
    picker.addEventListener('change', () => {
      // Visual feedback could be added here
    });
  });
});

