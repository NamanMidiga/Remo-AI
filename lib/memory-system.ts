/**
 * Long-Term Memory System for Remo AI
 * 
 * This module allows the AI to learn facts about the user and recall them
 * in future conversations using a simple JSON-based storage system.
 * 
 * Features:
 * - Save memories with automatic fact extraction
 * - Search memories using keyword matching
 * - Automatic memory detection from user input
 * - Memory injection into AI prompts
 */

import { promises as fs } from 'fs';
import path from 'path';

// ============================================================================
// TYPES AND INTERFACES
// ============================================================================

export interface Memory {
  id: string;
  category: 'preference' | 'personal' | 'location' | 'work' | 'relationship' | 'health' | 'general';
  fact: string;
  keywords: string[];
  timestamp: string;
  source?: string; // Original text that triggered the memory
}

export interface MemorySearchResult {
  memories: Memory[];
  contextString: string;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

const MEMORY_DB_PATH = path.join(process.cwd(), 'data', 'memory_db.json');
const MAX_MEMORIES_TO_RETURN = 5;

// Phrases that trigger automatic memory saving
const MEMORY_TRIGGER_PHRASES = [
  'remember that',
  'remember this',
  'don\'t forget',
  'keep in mind',
  'i like',
  'i love',
  'i hate',
  'i prefer',
  'my name is',
  'i am',
  'i\'m',
  'my favorite',
  'my favourite',
  'i live',
  'i work',
  'i have a',
  'i own a',
  'my dog',
  'my cat',
  'my pet',
  'my wife',
  'my husband',
  'my girlfriend',
  'my boyfriend',
  'my mom',
  'my dad',
  'my mother',
  'my father',
  'my brother',
  'my sister',
  'my friend',
  'my birthday',
  'i was born',
  'i moved to',
  'i started',
  'i quit',
  'i\'m allergic',
  'i can\'t eat',
  'i don\'t eat',
  'my phone number',
  'my email',
  'my address',
  'call me',
  'i put',
  'i left',
  'i placed',
  'i stored',
];

// Phrases that should NOT be saved as memories
const IGNORE_PHRASES = [
  'what is',
  'what\'s',
  'where is',
  'where\'s',
  'how do',
  'how to',
  'can you',
  'could you',
  'please',
  'turn on',
  'turn off',
  'set a',
  'play',
  'open',
  'close',
  'stop',
  'start',
  'send',
  'call',
  'schedule',
  'remind me',
  'what time',
  'tell me',
];

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Generate a unique ID for a memory
 */
function generateId(): string {
  return `mem_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * Get current date in ISO format
 */
function getCurrentDate(): string {
  return new Date().toISOString().split('T')[0];
}

/**
 * Extract keywords from text
 */
function extractKeywords(text: string): string[] {
  // Common stop words to filter out
  const stopWords = new Set([
    'a', 'an', 'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
    'have', 'has', 'had', 'do', 'does', 'did', 'will', 'would', 'could',
    'should', 'may', 'might', 'must', 'shall', 'can', 'need', 'dare',
    'ought', 'used', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by',
    'from', 'as', 'into', 'through', 'during', 'before', 'after', 'above',
    'below', 'between', 'under', 'again', 'further', 'then', 'once',
    'here', 'there', 'when', 'where', 'why', 'how', 'all', 'each', 'few',
    'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only',
    'own', 'same', 'so', 'than', 'too', 'very', 'just', 'and', 'but',
    'if', 'or', 'because', 'until', 'while', 'although', 'though',
    'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you',
    'your', 'yours', 'yourself', 'yourselves', 'he', 'him', 'his', 'himself',
    'she', 'her', 'hers', 'herself', 'it', 'its', 'itself', 'they', 'them',
    'their', 'theirs', 'themselves', 'what', 'which', 'who', 'whom', 'this',
    'that', 'these', 'those', 'am', 'been', 'being', 'have', 'having',
    'that\'s', 'it\'s', 'i\'m', 'i\'ve', 'i\'ll', 'i\'d', 'don\'t', 'doesn\'t',
    'didn\'t', 'won\'t', 'wouldn\'t', 'couldn\'t', 'shouldn\'t', 'can\'t',
    'cannot', 'let\'s', 'actually', 'really', 'basically', 'literally',
    'like', 'know', 'think', 'want', 'get', 'got', 'going', 'go', 'put',
    'say', 'said', 'says', 'tell', 'told', 'now', 'new', 'way', 'thing',
    'things', 'something', 'anything', 'nothing', 'everything', 'someone',
    'anyone', 'everyone', 'nobody', 'everybody', 'somewhere', 'anywhere',
    'remember', 'also', 'even', 'still', 'already', 'always', 'never',
    'ever', 'often', 'sometimes', 'usually', 'probably', 'maybe', 'perhaps',
  ]);

  return text
    .toLowerCase()
    .replace(/[^\w\s']/g, ' ')
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.has(word))
    .filter((word, index, self) => self.indexOf(word) === index); // Remove duplicates
}

/**
 * Determine the category of a memory based on its content
 */
function categorizeMemory(text: string): Memory['category'] {
  const lowerText = text.toLowerCase();
  
  if (/\b(like|love|hate|prefer|favorite|favourite)\b/.test(lowerText)) {
    return 'preference';
  }
  if (/\b(live|address|city|country|moved|apartment|house|home)\b/.test(lowerText)) {
    return 'location';
  }
  if (/\b(work|job|office|company|boss|colleague|career|profession)\b/.test(lowerText)) {
    return 'work';
  }
  if (/\b(wife|husband|girlfriend|boyfriend|mom|dad|mother|father|brother|sister|friend|family|son|daughter|child|baby)\b/.test(lowerText)) {
    return 'relationship';
  }
  if (/\b(allergic|allergy|diet|health|doctor|medicine|sick|pain|exercise|workout)\b/.test(lowerText)) {
    return 'health';
  }
  if (/\b(name|born|birthday|age|i am|i'm)\b/.test(lowerText)) {
    return 'personal';
  }
  
  return 'general';
}

/**
 * Clean and format a fact for storage
 * Converts first-person statements to third-person "User" format
 */
function cleanFact(rawText: string): string {
  let fact = rawText.trim();
  
  // Remove common filler phrases
  const fillerPhrases = [
    /^(by the way,?\s*)/i,
    /^(oh,?\s*)/i,
    /^(well,?\s*)/i,
    /^(so,?\s*)/i,
    /^(actually,?\s*)/i,
    /^(you know,?\s*)/i,
    /^(i think\s+)/i,
    /^(i guess\s+)/i,
    /^(i believe\s+)/i,
    /^(remember that\s+)/i,
    /^(remember this:?\s*)/i,
    /^(don't forget\s+)/i,
    /^(keep in mind\s+)/i,
    /^(just so you know,?\s*)/i,
    /^(fyi,?\s*)/i,
  ];
  
  for (const phrase of fillerPhrases) {
    fact = fact.replace(phrase, '');
  }
  
  // Convert first-person to "User" format
  fact = fact
    .replace(/^i am\b/i, 'User is')
    .replace(/^i'm\b/i, 'User is')
    .replace(/^i have\b/i, 'User has')
    .replace(/^i've\b/i, 'User has')
    .replace(/^i like\b/i, 'User likes')
    .replace(/^i love\b/i, 'User loves')
    .replace(/^i hate\b/i, 'User hates')
    .replace(/^i prefer\b/i, 'User prefers')
    .replace(/^i work\b/i, 'User works')
    .replace(/^i live\b/i, 'User lives')
    .replace(/^i own\b/i, 'User owns')
    .replace(/^i want\b/i, 'User wants')
    .replace(/^i need\b/i, 'User needs')
    .replace(/^i put\b/i, 'User put')
    .replace(/^i left\b/i, 'User left')
    .replace(/^i placed\b/i, 'User placed')
    .replace(/^i stored\b/i, 'User stored')
    .replace(/\bmy name is\b/i, 'User\'s name is')
    .replace(/\bmy favorite\b/i, 'User\'s favorite')
    .replace(/\bmy favourite\b/i, 'User\'s favourite')
    .replace(/\bmy wife\b/i, 'User\'s wife')
    .replace(/\bmy husband\b/i, 'User\'s husband')
    .replace(/\bmy girlfriend\b/i, 'User\'s girlfriend')
    .replace(/\bmy boyfriend\b/i, 'User\'s boyfriend')
    .replace(/\bmy mom\b/i, 'User\'s mom')
    .replace(/\bmy dad\b/i, 'User\'s dad')
    .replace(/\bmy mother\b/i, 'User\'s mother')
    .replace(/\bmy father\b/i, 'User\'s father')
    .replace(/\bmy brother\b/i, 'User\'s brother')
    .replace(/\bmy sister\b/i, 'User\'s sister')
    .replace(/\bmy friend\b/i, 'User\'s friend')
    .replace(/\bmy dog\b/i, 'User\'s dog')
    .replace(/\bmy cat\b/i, 'User\'s cat')
    .replace(/\bmy pet\b/i, 'User\'s pet')
    .replace(/\bmy car\b/i, 'User\'s car')
    .replace(/\bmy phone\b/i, 'User\'s phone')
    .replace(/\bmy email\b/i, 'User\'s email')
    .replace(/\bmy address\b/i, 'User\'s address')
    .replace(/\bmy birthday\b/i, 'User\'s birthday')
    .replace(/\bmy job\b/i, 'User\'s job')
    .replace(/\bmy work\b/i, 'User\'s work')
    .replace(/\bmy house\b/i, 'User\'s house')
    .replace(/\bmy home\b/i, 'User\'s home')
    .replace(/\bmy apartment\b/i, 'User\'s apartment')
    .replace(/\bmy keys\b/i, 'User\'s keys')
    .replace(/^my\b/i, 'User\'s');
  
  // Ensure first letter is capitalized
  fact = fact.charAt(0).toUpperCase() + fact.slice(1);
  
  // Ensure it ends with a period
  if (!/[.!?]$/.test(fact)) {
    fact += '.';
  }
  
  return fact;
}

/**
 * Calculate relevance score between a query and a memory
 */
function calculateRelevance(queryKeywords: string[], memory: Memory): number {
  let score = 0;
  const memoryKeywords = new Set(memory.keywords);
  const memoryFact = memory.fact.toLowerCase();
  
  for (const keyword of queryKeywords) {
    // Direct keyword match in memory keywords
    if (memoryKeywords.has(keyword)) {
      score += 3;
    }
    // Keyword appears in the fact text
    if (memoryFact.includes(keyword)) {
      score += 2;
    }
    // Partial match (keyword is part of a memory keyword)
    for (const memKeyword of memoryKeywords) {
      if (memKeyword.includes(keyword) || keyword.includes(memKeyword)) {
        score += 1;
      }
    }
  }
  
  // Bonus for recent memories (decay over time)
  const daysSinceCreation = Math.floor(
    (Date.now() - new Date(memory.timestamp).getTime()) / (1000 * 60 * 60 * 24)
  );
  const recencyBonus = Math.max(0, 1 - daysSinceCreation / 365); // Decay over a year
  score += recencyBonus;
  
  return score;
}

// ============================================================================
// DATABASE OPERATIONS
// ============================================================================

/**
 * Ensure the data directory and memory database file exist
 */
async function ensureDatabase(): Promise<void> {
  const dataDir = path.dirname(MEMORY_DB_PATH);
  
  try {
    await fs.access(dataDir);
  } catch {
    await fs.mkdir(dataDir, { recursive: true });
  }
  
  try {
    await fs.access(MEMORY_DB_PATH);
  } catch {
    await fs.writeFile(MEMORY_DB_PATH, '[]', 'utf-8');
  }
}

/**
 * Load all memories from the database
 */
async function loadMemories(): Promise<Memory[]> {
  await ensureDatabase();
  
  try {
    const data = await fs.readFile(MEMORY_DB_PATH, 'utf-8');
    return JSON.parse(data) as Memory[];
  } catch (error) {
    console.error('Error loading memories:', error);
    return [];
  }
}

/**
 * Save memories to the database
 */
async function saveMemories(memories: Memory[]): Promise<void> {
  await ensureDatabase();
  await fs.writeFile(MEMORY_DB_PATH, JSON.stringify(memories, null, 2), 'utf-8');
}

// ============================================================================
// CORE MEMORY FUNCTIONS
// ============================================================================

/**
 * Save a new memory to the database
 * 
 * @param text - The raw text to convert into a memory
 * @returns The created memory object, or null if not saved
 */
export async function saveMemory(text: string): Promise<Memory | null> {
  if (!text || text.trim().length < 5) {
    return null;
  }
  
  const cleanedFact = cleanFact(text);
  const keywords = extractKeywords(cleanedFact);
  
  // Don't save if we couldn't extract meaningful keywords
  if (keywords.length < 1) {
    return null;
  }
  
  const memory: Memory = {
    id: generateId(),
    category: categorizeMemory(cleanedFact),
    fact: cleanedFact,
    keywords,
    timestamp: getCurrentDate(),
    source: text,
  };
  
  // Load existing memories
  const memories = await loadMemories();
  
  // Check for duplicates (similar facts)
  const isDuplicate = memories.some(existing => {
    const similarity = calculateSimilarity(existing.fact.toLowerCase(), memory.fact.toLowerCase());
    return similarity > 0.8; // 80% similarity threshold
  });
  
  if (isDuplicate) {
    console.log('🧠 Memory already exists (duplicate detected)');
    return null;
  }
  
  // Add and save
  memories.push(memory);
  await saveMemories(memories);
  
  console.log(`🧠 Memory saved: "${memory.fact}" [${memory.category}]`);
  return memory;
}

/**
 * Calculate simple text similarity (Jaccard index)
 */
function calculateSimilarity(text1: string, text2: string): number {
  const words1 = new Set(text1.split(/\s+/));
  const words2 = new Set(text2.split(/\s+/));
  
  const intersection = new Set([...words1].filter(x => words2.has(x)));
  const union = new Set([...words1, ...words2]);
  
  return intersection.size / union.size;
}

/**
 * Search memories for relevant facts
 * 
 * @param query - The user's query to search for relevant memories
 * @returns Search results with memories and a formatted context string
 */
export async function searchMemory(query: string): Promise<MemorySearchResult> {
  const memories = await loadMemories();
  const queryKeywords = extractKeywords(query);
  
  console.log(`🔍 Searching memories for: "${query}"`);
  console.log(`🔑 Query keywords: [${queryKeywords.join(', ')}]`);
  
  if (queryKeywords.length === 0 || memories.length === 0) {
    return { memories: [], contextString: '' };
  }
  
  // Score and rank memories
  const scoredMemories = memories
    .map(memory => ({
      memory,
      score: calculateRelevance(queryKeywords, memory),
    }))
    .filter(item => item.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, MAX_MEMORIES_TO_RETURN);
  
  if (scoredMemories.length === 0) {
    console.log('🧠 No relevant memories found');
    return { memories: [], contextString: '' };
  }
  
  const relevantMemories = scoredMemories.map(item => item.memory);
  
  // Format context string for injection into prompt
  const contextString = `RELEVANT MEMORIES ABOUT THE USER:\n${relevantMemories
    .map((m, i) => `${i + 1}. ${m.fact}`)
    .join('\n')}`;
  
  console.log(`🧠 Found ${relevantMemories.length} relevant memories`);
  
  return { memories: relevantMemories, contextString };
}

/**
 * Check if user input should trigger automatic memory saving
 * 
 * @param text - User's input text
 * @returns true if the text should be saved as a memory
 */
export function shouldSaveAsMemory(text: string): boolean {
  const lowerText = text.toLowerCase().trim();
  
  // Check if it's a question or command (should NOT be saved)
  for (const phrase of IGNORE_PHRASES) {
    if (lowerText.startsWith(phrase)) {
      return false;
    }
  }
  
  // Check if it contains a memory trigger phrase
  for (const trigger of MEMORY_TRIGGER_PHRASES) {
    if (lowerText.includes(trigger)) {
      return true;
    }
  }
  
  return false;
}

/**
 * Process user input for automatic memory extraction
 * 
 * @param text - User's input text
 * @returns The saved memory if one was created, null otherwise
 */
export async function processForMemory(text: string): Promise<Memory | null> {
  if (shouldSaveAsMemory(text)) {
    console.log('🧠 Auto-detecting memory from user input...');
    return await saveMemory(text);
  }
  return null;
}

/**
 * Get all memories (for debugging or display)
 */
export async function getAllMemories(): Promise<Memory[]> {
  return await loadMemories();
}

/**
 * Delete a memory by ID
 */
export async function deleteMemory(id: string): Promise<boolean> {
  const memories = await loadMemories();
  const index = memories.findIndex(m => m.id === id);
  
  if (index === -1) {
    return false;
  }
  
  memories.splice(index, 1);
  await saveMemories(memories);
  console.log(`🧠 Memory deleted: ${id}`);
  return true;
}

/**
 * Clear all memories
 */
export async function clearAllMemories(): Promise<void> {
  await saveMemories([]);
  console.log('🧠 All memories cleared');
}

/**
 * Get memory statistics
 */
export async function getMemoryStats(): Promise<{
  total: number;
  byCategory: Record<string, number>;
  oldestMemory: string | null;
  newestMemory: string | null;
}> {
  const memories = await loadMemories();
  
  const byCategory: Record<string, number> = {};
  for (const memory of memories) {
    byCategory[memory.category] = (byCategory[memory.category] || 0) + 1;
  }
  
  const sorted = [...memories].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );
  
  return {
    total: memories.length,
    byCategory,
    oldestMemory: sorted[0]?.timestamp || null,
    newestMemory: sorted[sorted.length - 1]?.timestamp || null,
  };
}

// ============================================================================
// MEMORY INJECTION FOR CHAT
// ============================================================================

/**
 * Build a system prompt with memory context injected
 * 
 * @param basePrompt - The original system prompt
 * @param userQuery - The user's current query
 * @returns The enhanced system prompt with relevant memories
 */
export async function buildPromptWithMemory(
  basePrompt: string,
  userQuery: string
): Promise<string> {
  const { contextString } = await searchMemory(userQuery);
  
  if (!contextString) {
    return basePrompt;
  }
  
  // Inject memory context right after the base prompt
  return `${basePrompt}\n\n${contextString}\n\nUse the above memories about the user to personalize your response when relevant.`;
}

/**
 * Full memory pipeline: process input, search, and build enhanced prompt
 * 
 * @param userInput - The user's message
 * @param basePrompt - The base system prompt
 * @returns Object with enhanced prompt and any saved memory
 */
export async function memoryPipeline(
  userInput: string,
  basePrompt: string
): Promise<{
  enhancedPrompt: string;
  savedMemory: Memory | null;
  relevantMemories: Memory[];
}> {
  // Step 1: Check if we should save this as a memory
  const savedMemory = await processForMemory(userInput);
  
  // Step 2: Search for relevant memories
  const { memories: relevantMemories, contextString } = await searchMemory(userInput);
  
  // Step 3: Build enhanced prompt
  const enhancedPrompt = contextString
    ? `${basePrompt}\n\n${contextString}\n\nUse the above memories about the user to personalize your response when relevant.`
    : basePrompt;
  
  return {
    enhancedPrompt,
    savedMemory,
    relevantMemories,
  };
}
