/**
 * Universal Launcher Module
 * 
 * Handles "Open [Target]" commands with the following priority:
 * 1. Known Websites (instant lookup)
 * 2. Local Applications (system search with fuzzy matching)
 * 3. Fallback to Google Search
 * 
 * To add more websites, simply add entries to the KNOWN_WEBSITES object below.
 */

import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

// ============================================================================
// KNOWN WEBSITES DICTIONARY
// Add your custom websites here! Format: "alias": "https://url.com"
// ============================================================================
const KNOWN_WEBSITES: Record<string, string> = {
  // Social Media
  "youtube": "https://youtube.com",
  "facebook": "https://facebook.com",
  "instagram": "https://instagram.com",
  "twitter": "https://twitter.com",
  "x": "https://twitter.com",
  "linkedin": "https://linkedin.com",
  "reddit": "https://reddit.com",
  "tiktok": "https://tiktok.com",
  "pinterest": "https://pinterest.com",
  "snapchat": "https://web.snapchat.com",
  "discord": "https://discord.com/app",
  "twitch": "https://twitch.tv",
  
  // Messaging
  "whatsapp": "https://web.whatsapp.com",
  "telegram": "https://web.telegram.org",
  "messenger": "https://messenger.com",
  "slack": "https://slack.com",
  "teams": "https://teams.microsoft.com",
  
  // Email
  "gmail": "https://mail.google.com",
  "outlook": "https://outlook.live.com",
  "yahoo mail": "https://mail.yahoo.com",
  "protonmail": "https://mail.proton.me",
  
  // Productivity
  "google": "https://google.com",
  "google drive": "https://drive.google.com",
  "google docs": "https://docs.google.com",
  "google sheets": "https://sheets.google.com",
  "google slides": "https://slides.google.com",
  "notion": "https://notion.so",
  "trello": "https://trello.com",
  "asana": "https://asana.com",
  "monday": "https://monday.com",
  "airtable": "https://airtable.com",
  "evernote": "https://evernote.com",
  "dropbox": "https://dropbox.com",
  "onedrive": "https://onedrive.live.com",
  
  // Development
  "github": "https://github.com",
  "gitlab": "https://gitlab.com",
  "bitbucket": "https://bitbucket.org",
  "stackoverflow": "https://stackoverflow.com",
  "stack overflow": "https://stackoverflow.com",
  "codepen": "https://codepen.io",
  "codesandbox": "https://codesandbox.io",
  "replit": "https://replit.com",
  "vercel": "https://vercel.com",
  "netlify": "https://netlify.com",
  "heroku": "https://heroku.com",
  "aws": "https://aws.amazon.com",
  "azure": "https://portal.azure.com",
  "firebase": "https://console.firebase.google.com",
  
  // Entertainment
  "netflix": "https://netflix.com",
  "spotify": "https://open.spotify.com",
  "amazon prime": "https://primevideo.com",
  "prime video": "https://primevideo.com",
  "disney plus": "https://disneyplus.com",
  "disney+": "https://disneyplus.com",
  "hulu": "https://hulu.com",
  "hbo max": "https://max.com",
  "apple music": "https://music.apple.com",
  "soundcloud": "https://soundcloud.com",
  "pandora": "https://pandora.com",
  
  // Shopping
  "amazon": "https://amazon.com",
  "ebay": "https://ebay.com",
  "flipkart": "https://flipkart.com",
  "alibaba": "https://alibaba.com",
  "etsy": "https://etsy.com",
  "walmart": "https://walmart.com",
  "target": "https://target.com",
  
  // News & Information
  "wikipedia": "https://wikipedia.org",
  "bbc": "https://bbc.com",
  "cnn": "https://cnn.com",
  "nytimes": "https://nytimes.com",
  "new york times": "https://nytimes.com",
  "medium": "https://medium.com",
  "quora": "https://quora.com",
  
  // Finance
  "paypal": "https://paypal.com",
  "venmo": "https://venmo.com",
  "robinhood": "https://robinhood.com",
  "coinbase": "https://coinbase.com",
  "binance": "https://binance.com",
  
  // AI & Tools
  "chatgpt": "https://chat.openai.com",
  "openai": "https://openai.com",
  "claude": "https://claude.ai",
  "perplexity": "https://perplexity.ai",
  "midjourney": "https://midjourney.com",
  "canva": "https://canva.com",
  "figma": "https://figma.com",
  
  // Calendar & Meetings
  "google calendar": "https://calendar.google.com",
  "calendar": "https://calendar.google.com",
  "zoom": "https://zoom.us",
  "google meet": "https://meet.google.com",
  "meet": "https://meet.google.com",
  
  // Maps
  "google maps": "https://maps.google.com",
  "maps": "https://maps.google.com",
  "waze": "https://waze.com",
};

// ============================================================================
// KNOWN APPLICATIONS - Common app names and their executable names
// ============================================================================
const KNOWN_APPS: Record<string, { mac: string; windows: string }> = {
  // Browsers
  "chrome": { mac: "Google Chrome", windows: "chrome" },
  "google chrome": { mac: "Google Chrome", windows: "chrome" },
  "firefox": { mac: "Firefox", windows: "firefox" },
  "safari": { mac: "Safari", windows: "" },
  "edge": { mac: "Microsoft Edge", windows: "msedge" },
  "brave": { mac: "Brave Browser", windows: "brave" },
  "opera": { mac: "Opera", windows: "opera" },
  "arc": { mac: "Arc", windows: "" },
  
  // Development
  "vs code": { mac: "Visual Studio Code", windows: "code" },
  "vscode": { mac: "Visual Studio Code", windows: "code" },
  "visual studio code": { mac: "Visual Studio Code", windows: "code" },
  "terminal": { mac: "Terminal", windows: "cmd" },
  "iterm": { mac: "iTerm", windows: "" },
  "sublime": { mac: "Sublime Text", windows: "sublime_text" },
  "atom": { mac: "Atom", windows: "atom" },
  "webstorm": { mac: "WebStorm", windows: "webstorm64" },
  "pycharm": { mac: "PyCharm", windows: "pycharm64" },
  "intellij": { mac: "IntelliJ IDEA", windows: "idea64" },
  "xcode": { mac: "Xcode", windows: "" },
  "android studio": { mac: "Android Studio", windows: "studio64" },
  "postman": { mac: "Postman", windows: "Postman" },
  "docker": { mac: "Docker", windows: "docker" },
  
  // Office
  "word": { mac: "Microsoft Word", windows: "winword" },
  "microsoft word": { mac: "Microsoft Word", windows: "winword" },
  "excel": { mac: "Microsoft Excel", windows: "excel" },
  "microsoft excel": { mac: "Microsoft Excel", windows: "excel" },
  "powerpoint": { mac: "Microsoft PowerPoint", windows: "powerpnt" },
  "microsoft powerpoint": { mac: "Microsoft PowerPoint", windows: "powerpnt" },
  "outlook": { mac: "Microsoft Outlook", windows: "outlook" },
  "onenote": { mac: "Microsoft OneNote", windows: "onenote" },
  "pages": { mac: "Pages", windows: "" },
  "numbers": { mac: "Numbers", windows: "" },
  "keynote": { mac: "Keynote", windows: "" },
  
  // Communication
  "zoom": { mac: "zoom.us", windows: "Zoom" },
  "slack": { mac: "Slack", windows: "slack" },
  "discord": { mac: "Discord", windows: "Discord" },
  "teams": { mac: "Microsoft Teams", windows: "Teams" },
  "skype": { mac: "Skype", windows: "skype" },
  "telegram": { mac: "Telegram", windows: "Telegram" },
  "whatsapp": { mac: "WhatsApp", windows: "WhatsApp" },
  
  // Media
  "spotify": { mac: "Spotify", windows: "Spotify" },
  "vlc": { mac: "VLC", windows: "vlc" },
  "itunes": { mac: "iTunes", windows: "iTunes" },
  "music": { mac: "Music", windows: "" },
  "apple music": { mac: "Music", windows: "" },
  "quicktime": { mac: "QuickTime Player", windows: "" },
  "photos": { mac: "Photos", windows: "ms-photos:" },
  
  // Utilities
  "finder": { mac: "Finder", windows: "explorer" },
  "explorer": { mac: "Finder", windows: "explorer" },
  "file explorer": { mac: "Finder", windows: "explorer" },
  "calculator": { mac: "Calculator", windows: "calc" },
  "calendar": { mac: "Calendar", windows: "outlookcal:" },
  "notes": { mac: "Notes", windows: "ms-todo:" },
  "reminders": { mac: "Reminders", windows: "" },
  "settings": { mac: "System Preferences", windows: "ms-settings:" },
  "system preferences": { mac: "System Preferences", windows: "ms-settings:" },
  "system settings": { mac: "System Settings", windows: "ms-settings:" },
  "preview": { mac: "Preview", windows: "" },
  "activity monitor": { mac: "Activity Monitor", windows: "taskmgr" },
  "task manager": { mac: "Activity Monitor", windows: "taskmgr" },
  
  // Design
  "photoshop": { mac: "Adobe Photoshop 2024", windows: "Photoshop" },
  "illustrator": { mac: "Adobe Illustrator 2024", windows: "Illustrator" },
  "figma": { mac: "Figma", windows: "Figma" },
  "sketch": { mac: "Sketch", windows: "" },
  "affinity designer": { mac: "Affinity Designer 2", windows: "Affinity Designer 2" },
  
  // Other
  "notion": { mac: "Notion", windows: "Notion" },
  "obsidian": { mac: "Obsidian", windows: "Obsidian" },
  "1password": { mac: "1Password", windows: "1Password" },
  "lastpass": { mac: "LastPass", windows: "LastPass" },
};

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Detect the current operating system
 */
function getOS(): 'mac' | 'windows' | 'linux' {
  const platform = process.platform;
  if (platform === 'darwin') return 'mac';
  if (platform === 'win32') return 'windows';
  return 'linux';
}

/**
 * Clean and normalize the input target
 */
function cleanTarget(input: string): string {
  return input
    .toLowerCase()
    .replace(/^(open|launch|start|run)\s+/i, '')
    .replace(/^(the|a|an)\s+/i, '')
    .replace(/\s+(app|application|website|site|page)$/i, '')
    .trim();
}

/**
 * Calculate similarity score between two strings (simple fuzzy matching)
 */
function similarity(s1: string, s2: string): number {
  const longer = s1.length > s2.length ? s1 : s2;
  const shorter = s1.length > s2.length ? s2 : s1;
  
  if (longer.length === 0) return 1.0;
  
  // Check if shorter is contained in longer
  if (longer.includes(shorter)) {
    return shorter.length / longer.length + 0.3;
  }
  
  // Simple character-by-character comparison
  let matches = 0;
  for (let i = 0; i < shorter.length; i++) {
    if (longer.includes(shorter[i])) matches++;
  }
  
  return matches / longer.length;
}

/**
 * Find best matching app from known apps dictionary
 */
function findBestAppMatch(target: string): { name: string; app: { mac: string; windows: string } } | null {
  let bestMatch: { name: string; app: { mac: string; windows: string }; score: number } | null = null;
  
  for (const [name, app] of Object.entries(KNOWN_APPS)) {
    // Exact match
    if (name === target) {
      return { name, app };
    }
    
    // Fuzzy match
    const score = similarity(target, name);
    if (score > 0.6 && (!bestMatch || score > bestMatch.score)) {
      bestMatch = { name, app, score };
    }
  }
  
  return bestMatch ? { name: bestMatch.name, app: bestMatch.app } : null;
}

/**
 * Find best matching website from known websites dictionary
 */
function findBestWebsiteMatch(target: string): { name: string; url: string } | null {
  // Exact match first
  if (KNOWN_WEBSITES[target]) {
    return { name: target, url: KNOWN_WEBSITES[target] };
  }
  
  // Fuzzy match
  let bestMatch: { name: string; url: string; score: number } | null = null;
  
  for (const [name, url] of Object.entries(KNOWN_WEBSITES)) {
    const score = similarity(target, name);
    if (score > 0.7 && (!bestMatch || score > bestMatch.score)) {
      bestMatch = { name, url, score };
    }
  }
  
  return bestMatch ? { name: bestMatch.name, url: bestMatch.url } : null;
}

// ============================================================================
// MAIN LAUNCHER FUNCTIONS
// ============================================================================

export interface LaunchResult {
  success: boolean;
  type: 'website' | 'application' | 'search';
  target: string;
  message: string;
  voiceFeedback: string;
}

/**
 * Open a URL in the default browser
 */
async function openWebsite(url: string, name: string): Promise<LaunchResult> {
  const os = getOS();
  
  try {
    if (os === 'mac') {
      await execAsync(`open "${url}"`);
    } else if (os === 'windows') {
      await execAsync(`start "" "${url}"`);
    } else {
      await execAsync(`xdg-open "${url}"`);
    }
    
    return {
      success: true,
      type: 'website',
      target: name,
      message: `Opened ${name}`,
      voiceFeedback: `Opening ${name}`
    };
  } catch (error) {
    return {
      success: false,
      type: 'website',
      target: name,
      message: `Failed to open ${name}: ${error}`,
      voiceFeedback: `Sorry, I couldn't open ${name}`
    };
  }
}

/**
 * Open a local application
 */
async function openApplication(appName: string, originalTarget: string): Promise<LaunchResult> {
  const os = getOS();
  
  try {
    if (os === 'mac') {
      // Try to open the app directly
      await execAsync(`open -a "${appName}"`);
    } else if (os === 'windows') {
      // Try start command for Windows
      await execAsync(`start "" "${appName}"`);
    } else {
      // Linux - try direct execution
      await execAsync(`${appName.toLowerCase().replace(/\s+/g, '-')} &`);
    }
    
    return {
      success: true,
      type: 'application',
      target: originalTarget,
      message: `Opened ${appName}`,
      voiceFeedback: `Opening ${appName}`
    };
  } catch {
    // Return failure - will trigger fallback
    return {
      success: false,
      type: 'application',
      target: originalTarget,
      message: `Could not find application: ${appName}`,
      voiceFeedback: `I couldn't find ${originalTarget}`
    };
  }
}

/**
 * Search on macOS for apps using mdfind (Spotlight)
 */
async function searchMacApp(target: string): Promise<string | null> {
  try {
    const { stdout } = await execAsync(
      `mdfind "kMDItemKind == 'Application'" | grep -i "${target}" | head -1`
    );
    
    if (stdout.trim()) {
      // Extract app name from path
      const match = stdout.trim().match(/([^/]+)\.app$/i);
      if (match) {
        return match[1];
      }
    }
  } catch {
    // No results found
  }
  return null;
}

/**
 * Fallback: Open Google Search for the target
 */
async function searchGoogle(target: string): Promise<LaunchResult> {
  const searchUrl = `https://www.google.com/search?q=${encodeURIComponent(target)}`;
  const os = getOS();
  
  try {
    if (os === 'mac') {
      await execAsync(`open "${searchUrl}"`);
    } else if (os === 'windows') {
      await execAsync(`start "" "${searchUrl}"`);
    } else {
      await execAsync(`xdg-open "${searchUrl}"`);
    }
    
    return {
      success: true,
      type: 'search',
      target: target,
      message: `Searching Google for "${target}"`,
      voiceFeedback: `I couldn't find an app called ${target}, so I'm searching for it on Google`
    };
  } catch (error) {
    return {
      success: false,
      type: 'search',
      target: target,
      message: `Failed to search: ${error}`,
      voiceFeedback: `Sorry, I couldn't complete that request`
    };
  }
}

/**
 * MAIN FUNCTION: Universal Launcher
 * 
 * This is the main entry point. Call this with any "open [target]" command.
 * 
 * @param input - The full command string (e.g., "Open YouTube", "Open Calculator")
 * @returns Promise<LaunchResult> - Result object with success status and feedback
 */
export async function universalLaunch(input: string): Promise<LaunchResult> {
  // Step 1: Clean the input
  const target = cleanTarget(input);
  console.log(`🚀 Universal Launcher: Processing "${target}"`);
  
  if (!target) {
    return {
      success: false,
      type: 'search',
      target: input,
      message: 'No target specified',
      voiceFeedback: 'What would you like me to open?'
    };
  }
  
  // Step 2: Priority 1 - Check known websites
  const websiteMatch = findBestWebsiteMatch(target);
  if (websiteMatch) {
    console.log(`🌐 Found website match: ${websiteMatch.name} -> ${websiteMatch.url}`);
    return await openWebsite(websiteMatch.url, websiteMatch.name);
  }
  
  // Step 3: Priority 2 - Check known applications
  const os = getOS();
  const appMatch = findBestAppMatch(target);
  
  if (appMatch) {
    const appName = os === 'mac' ? appMatch.app.mac : appMatch.app.windows;
    if (appName) {
      console.log(`📱 Found app match: ${appMatch.name} -> ${appName}`);
      const result = await openApplication(appName, target);
      if (result.success) {
        return result;
      }
    }
  }
  
  // Step 4: Try system search for the app (macOS Spotlight)
  if (os === 'mac') {
    console.log(`🔍 Searching system for app: ${target}`);
    const foundApp = await searchMacApp(target);
    if (foundApp) {
      console.log(`✅ Found via Spotlight: ${foundApp}`);
      const result = await openApplication(foundApp, target);
      if (result.success) {
        return result;
      }
    }
  }
  
  // Step 5: Try opening directly (user might have specified exact name)
  console.log(`🎯 Trying direct open: ${target}`);
  const directResult = await openApplication(target, target);
  if (directResult.success) {
    return directResult;
  }
  
  // Step 6: Priority 3 - Fallback to Google Search
  console.log(`🔎 Falling back to Google search for: ${target}`);
  return await searchGoogle(target);
}

/**
 * Check if input looks like an "open" command
 */
export function isOpenCommand(input: string): boolean {
  const normalized = input.toLowerCase().trim();
  return /^(open|launch|start|run)\s+.+/i.test(normalized);
}

/**
 * Add a custom website to the known websites dictionary at runtime
 */
export function addCustomWebsite(alias: string, url: string): void {
  KNOWN_WEBSITES[alias.toLowerCase()] = url;
}

/**
 * Add a custom application to the known apps dictionary at runtime
 */
export function addCustomApp(alias: string, macName: string, windowsName: string): void {
  KNOWN_APPS[alias.toLowerCase()] = { mac: macName, windows: windowsName };
}

/**
 * Get all known websites (for debugging/listing)
 */
export function getKnownWebsites(): Record<string, string> {
  return { ...KNOWN_WEBSITES };
}

/**
 * Get all known apps (for debugging/listing)
 */
export function getKnownApps(): Record<string, { mac: string; windows: string }> {
  return { ...KNOWN_APPS };
}
