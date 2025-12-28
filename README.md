# Mood-Based Tab Organizer Chrome Extension

A playful Chrome extension that transforms your browsing environment based on your mood. Rearrange tabs, apply color themes, and trigger background music to match your emotional state.

## Features

### 🎭 Three Mood Modes

1. **⚡ Focused Mode**
   - Groups tabs by domain for better organization
   - Highlights work-related tabs (Slack, GitHub, Google Docs, etc.)
   - Applies a warm gold/yellow theme
   - Moves work tabs to the front

2. **🌊 Relaxed Mode**
   - Pins entertainment tabs (YouTube, Spotify, Netflix, etc.)
   - Opens a relaxing YouTube playlist automatically
   - Applies a calming sky-blue theme
   - Keeps entertainment content easily accessible

3. **✨ Creative Mode**
   - Opens design tools (Figma, Canva, Dribbble, etc.) if not already open
   - Groups and prioritizes design/inspiration tabs
   - Applies an inspiring pink theme
   - Rearranges tabs for creative workflow

### 🎨 Customization

- Customize work domains for Focused mode
- Set your own YouTube playlist URL for Relaxed mode
- Configure design tools for Creative mode
- Choose custom color schemes for each mood
- All preferences are saved and synced across devices

## Installation

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable "Developer mode" (toggle in top right)
4. Click "Load unpacked"
5. Select the extension directory
6. The extension icon should appear in your toolbar

## Usage

1. Click the extension icon in your Chrome toolbar
2. Select your desired mood (Focused, Relaxed, or Creative)
3. Watch as your tabs reorganize and your browser theme changes!
4. Click "Customize Moods" to personalize each mood to your preferences

## Customization

Click the "⚙️ Customize Moods" link in the popup to:
- Add/remove work domains for Focused mode
- Set your preferred YouTube playlist URL for Relaxed mode
- Configure which design tools to open in Creative mode
- Change color schemes for each mood

## Permissions

The extension requires the following permissions:
- **tabs**: To organize and rearrange your browser tabs
- **tabGroups**: To group related tabs together
- **storage**: To save your preferences
- **theme**: To apply color schemes to Chrome
- **host_permissions** (YouTube): To open playlist URLs

## Default Configurations

### Focused Mode
- Work domains: slack.com, github.com, docs.google.com, notion.so, teams.microsoft.com, asana.com, trello.com, jira.com
- Color: Gold (#FFD700)

### Relaxed Mode
- Entertainment domains: youtube.com, spotify.com, netflix.com, twitch.tv, hulu.com, disney.com
- Default playlist: Lofi Hip Hop playlist
- Color: Sky Blue (#87CEEB)

### Creative Mode
- Design tools: figma.com, canva.com, dribbble.com, behance.net, pinterest.com, unsplash.com
- Color: Hot Pink (#FF69B4)

## Technical Details

- Built with Manifest V3
- Uses Chrome's native tabGroups API
- Applies themes via Chrome's theme API
- Stores preferences in Chrome sync storage
- Lightweight and responsive design

## Notes

- Icon files (Assets/icon16.png, Assets/icon48.png, Assets/icon128.png) need to be added for the extension to display properly in Chrome
- The extension works best with multiple tabs open
- Tab grouping requires Chrome 88+ (tabGroups API)

## License

This project is open source and available for modification and distribution.

