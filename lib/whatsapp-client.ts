/**
 * WhatsApp Client - Optimized Singleton Implementation
 * 
 * Features:
 * - Singleton pattern for reliable connection management
 * - Automatic reconnection with exponential backoff
 * - Contact caching with persistence
 * - Message notifications
 * - Voice/Video calls
 * - Session persistence
 */

import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState as loadMultiFileAuthState,
  WASocket,
  ConnectionState,
  Contact as BaileysContact,
  Chat as BaileysChat,
  WAMessage,
} from '@whiskeysockets/baileys';
import { Boom } from '@hapi/boom';
import P from 'pino';
import qrcodeTerminal from 'qrcode-terminal';
import * as fs from 'fs';
import * as path from 'path';

// ============================================================================
// Types
// ============================================================================

interface Contact {
  name: string;
  number: string;
  jid: string;
}

interface Message {
  from: string;
  fromNumber: string;
  message: string;
  timestamp: Date;
  isFromMe: boolean;
}

interface MessageNotification {
  from: string;
  fromNumber: string;
  message: string;
  timestamp: Date;
}

type NotificationCallback = (notification: MessageNotification) => void;

interface SendResult {
  success: boolean;
  messageId?: string;
  error?: string;
  sentTo?: string;
}

interface CallResult {
  success: boolean;
  error?: string;
  callType?: string;
  contactName?: string;
}

// ============================================================================
// WhatsApp Client Class (Singleton)
// ============================================================================

class WhatsAppClient {
  private static instance: WhatsAppClient | null = null;
  
  private socket: WASocket | null = null;
  private qrCode: string | null = null;
  private connected = false;
  private connecting = false;
  private connectionPromise: Promise<void> | null = null;
  
  private readonly sessionDir: string;
  private readonly contactsFile: string;
  private readonly aliasesFile: string;
  
  private contacts = new Map<string, Contact>();
  private aliases = new Map<string, string>();
  private messages: Message[] = [];
  private activeCall: { jid: string; contactName: string } | null = null;
  
  private notificationCallback: NotificationCallback | null = null;
  private reconnectAttempts = 0;
  private readonly maxReconnectAttempts = 5;
  
  private constructor() {
    this.sessionDir = path.join(process.cwd(), '.whatsapp-session');
    this.contactsFile = path.join(this.sessionDir, 'contacts.json');
    this.aliasesFile = path.join(this.sessionDir, 'aliases.json');
    
    this.ensureSessionDir();
    this.loadPersistedData();
  }
  
  // --------------------------------------------------------------------------
  // Singleton Access
  // --------------------------------------------------------------------------
  
  static getInstance(): WhatsAppClient {
    if (!WhatsAppClient.instance) {
      WhatsAppClient.instance = new WhatsAppClient();
    }
    return WhatsAppClient.instance;
  }
  
  // --------------------------------------------------------------------------
  // Initialization & Connection
  // --------------------------------------------------------------------------
  
  private ensureSessionDir(): void {
    if (!fs.existsSync(this.sessionDir)) {
      fs.mkdirSync(this.sessionDir, { recursive: true });
    }
  }
  
  private loadPersistedData(): void {
    // Load contacts
    try {
      if (fs.existsSync(this.contactsFile)) {
        const data = JSON.parse(fs.readFileSync(this.contactsFile, 'utf-8'));
        for (const contact of data) {
          this.contacts.set(contact.jid, contact);
        }
        console.log(`📋 Loaded ${this.contacts.size} contacts`);
      }
    } catch {
      console.log('📋 Starting with empty contacts');
    }
    
    // Load aliases
    try {
      if (fs.existsSync(this.aliasesFile)) {
        const data = JSON.parse(fs.readFileSync(this.aliasesFile, 'utf-8'));
        for (const [key, value] of Object.entries(data)) {
          this.aliases.set(key.toLowerCase(), value as string);
        }
        console.log(`📝 Loaded ${this.aliases.size} aliases`);
      }
    } catch {
      console.log('📝 Starting with empty aliases');
    }
  }
  
  private saveContacts(): void {
    try {
      const data = Array.from(this.contacts.values());
      fs.writeFileSync(this.contactsFile, JSON.stringify(data, null, 2));
    } catch { /* ignore */ }
  }
  
  private saveAliases(): void {
    try {
      const data: Record<string, string> = {};
      for (const [key, value] of this.aliases.entries()) {
        data[key] = value;
      }
      fs.writeFileSync(this.aliasesFile, JSON.stringify(data, null, 2));
    } catch { /* ignore */ }
  }
  
  async initialize(): Promise<void> {
    // Already connected
    if (this.socket && this.connected) {
      console.log('✅ WhatsApp already connected');
      return;
    }
    
    // Already connecting - wait for it
    if (this.connecting && this.connectionPromise) {
      console.log('⏳ Connection in progress, waiting...');
      return this.connectionPromise;
    }
    
    this.connecting = true;
    this.connectionPromise = this.connect();
    
    try {
      await this.connectionPromise;
    } finally {
      this.connecting = false;
      this.connectionPromise = null;
    }
  }
  
  private async connect(): Promise<void> {
    console.log('🔄 Initializing WhatsApp connection...');
    
    const { state, saveCreds } = await loadMultiFileAuthState(this.sessionDir);
    
    // Close existing socket
    if (this.socket) {
      try {
        this.socket.end(undefined);
      } catch { /* ignore */ }
      this.socket = null;
    }
    
    this.socket = makeWASocket({
      auth: state,
      printQRInTerminal: false,
      logger: P({ level: 'silent' }),
      syncFullHistory: false,
      markOnlineOnConnect: false,
      keepAliveIntervalMs: 30000,
      connectTimeoutMs: 60000,
      defaultQueryTimeoutMs: 60000,
      browser: ['Remo AI', 'Chrome', '120.0.0'],
    });
    
    // Credentials update
    this.socket.ev.on('creds.update', saveCreds);
    
    // Connection state
    this.socket.ev.on('connection.update', (update) => {
      this.handleConnectionUpdate(update);
    });
    
    // Contact updates
    this.socket.ev.on('contacts.upsert', (contacts) => {
      this.handleContactsUpdate(contacts);
    });
    
    // Chat updates
    this.socket.ev.on('chats.upsert', (chats) => {
      this.handleChatsUpdate(chats);
    });
    
    // Message updates
    this.socket.ev.on('messages.upsert', ({ messages, type }) => {
      this.handleMessagesUpdate(messages, type);
    });
    
    // Wait for connection or QR code
    await this.waitForConnection();
  }
  
  private async waitForConnection(): Promise<void> {
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        if (!this.connected && !this.qrCode) {
          reject(new Error('Connection timeout'));
        } else {
          resolve();
        }
      }, 30000);
      
      const checkConnection = setInterval(() => {
        if (this.connected) {
          clearInterval(checkConnection);
          clearTimeout(timeout);
          resolve();
        } else if (this.qrCode) {
          // QR is available - connection still in progress but we can return
          clearInterval(checkConnection);
          clearTimeout(timeout);
          resolve();
        }
      }, 500);
    });
  }
  
  private handleConnectionUpdate(update: Partial<ConnectionState>): void {
    const { connection, lastDisconnect, qr } = update;
    
    if (qr) {
      this.qrCode = qr;
      console.log('\n╔════════════════════════════════════════╗');
      console.log('║  📱 SCAN QR CODE WITH WHATSAPP         ║');
      console.log('╚════════════════════════════════════════╝\n');
      qrcodeTerminal.generate(qr, { small: true });
      console.log('\n📲 WhatsApp → Settings → Linked Devices → Link Device\n');
    }
    
    if (connection === 'open') {
      this.connected = true;
      this.qrCode = null;
      this.reconnectAttempts = 0;
      console.log('✅ WhatsApp connected successfully!');
    }
    
    if (connection === 'close') {
      this.connected = false;
      const statusCode = (lastDisconnect?.error as Boom)?.output?.statusCode;
      
      console.log(`❌ Connection closed (status: ${statusCode})`);
      
      // Handle different disconnect reasons
      if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
        console.log('🔐 Session logged out. Clearing session...');
        this.clearSession();
        this.scheduleReconnect(2000);
      } else if (this.reconnectAttempts < this.maxReconnectAttempts) {
        const delay = Math.min(5000 * Math.pow(2, this.reconnectAttempts), 60000);
        this.reconnectAttempts++;
        console.log(`⏳ Reconnecting in ${delay / 1000}s (attempt ${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
        this.scheduleReconnect(delay);
      } else {
        console.log('❌ Max reconnection attempts reached');
      }
    }
  }
  
  private clearSession(): void {
    try {
      const files = fs.readdirSync(this.sessionDir);
      for (const file of files) {
        if (!['contacts.json', 'aliases.json'].includes(file)) {
          fs.unlinkSync(path.join(this.sessionDir, file));
        }
      }
      console.log('🗑️ Session cleared');
    } catch { /* ignore */ }
    this.reconnectAttempts = 0;
  }
  
  private scheduleReconnect(delay: number): void {
    setTimeout(() => {
      this.connecting = false;
      this.connectionPromise = null;
      this.initialize().catch(console.error);
    }, delay);
  }
  
  private handleContactsUpdate(contacts: Partial<BaileysContact>[]): void {
    for (const contact of contacts) {
      if (contact.id?.endsWith('@s.whatsapp.net')) {
        const name = contact.name || contact.notify || contact.verifiedName || '';
        if (name) {
          const number = contact.id.replace('@s.whatsapp.net', '');
          this.contacts.set(contact.id, { name, number, jid: contact.id });
        }
      }
    }
    this.saveContacts();
  }
  
  private handleChatsUpdate(chats: Partial<BaileysChat>[]): void {
    for (const chat of chats) {
      if (chat.id?.endsWith('@s.whatsapp.net')) {
        const name = chat.name || (chat as { notify?: string }).notify || '';
        if (name) {
          const number = chat.id.replace('@s.whatsapp.net', '');
          this.contacts.set(chat.id, { name, number, jid: chat.id });
        }
      }
    }
    this.saveContacts();
  }
  
  private handleMessagesUpdate(messages: WAMessage[], type: string): void {
    for (const msg of messages) {
      const jid = msg.key?.remoteJid;
      if (!jid || jid === 'status@broadcast') continue;
      
      // Extract text content only
      const text = msg.message?.conversation || msg.message?.extendedTextMessage?.text;
      if (!text?.trim()) continue;
      
      const pushName = msg.pushName || 'Unknown';
      const number = jid.replace('@s.whatsapp.net', '').replace('@g.us', '');
      const isFromMe = msg.key.fromMe || false;
      
      if (isFromMe) continue;
      
      // Resolve display name
      const displayName = this.resolveContactName(pushName, number);
      
      // Cache contact
      if (jid.endsWith('@s.whatsapp.net') && pushName !== 'Unknown') {
        this.contacts.set(jid, { name: displayName, number, jid });
        this.saveContacts();
      }
      
      // Store message
      const messageData: Message = {
        from: displayName,
        fromNumber: number,
        message: text,
        timestamp: new Date(),
        isFromMe: false,
      };
      
      this.messages.push(messageData);
      if (this.messages.length > 100) {
        this.messages.shift();
      }
      
      // Notify
      if (this.notificationCallback && type === 'notify') {
        console.log(`📨 New message from ${displayName}: ${text}`);
        this.notificationCallback({
          from: displayName,
          fromNumber: number,
          message: text,
          timestamp: new Date(),
        });
      }
    }
  }
  
  private resolveContactName(pushName: string, number: string): string {
    const pushLower = pushName.toLowerCase();
    if (this.aliases.has(pushLower)) {
      return this.aliases.get(pushLower)!;
    }
    if (this.aliases.has(number)) {
      return this.aliases.get(number)!;
    }
    return pushName;
  }
  
  // --------------------------------------------------------------------------
  // Public API
  // --------------------------------------------------------------------------
  
  getStatus(): { isConnected: boolean; qrCode: string | null; contactCount: number } {
    return {
      isConnected: this.connected,
      qrCode: this.qrCode,
      contactCount: this.contacts.size,
    };
  }
  
  checkConnected(): boolean {
    return this.connected && this.socket !== null;
  }
  
  setNotificationCallback(callback: NotificationCallback | null): void {
    this.notificationCallback = callback;
  }
  
  getAllContacts(): Contact[] {
    return Array.from(this.contacts.values());
  }
  
  getRecentMessages(limit = 50): Message[] {
    return this.messages.slice(-limit);
  }
  
  // --------------------------------------------------------------------------
  // Contact Management
  // --------------------------------------------------------------------------
  
  private findContactByName(name: string): Contact | null {
    const search = name.toLowerCase().trim();
    
    // Check alias first
    const aliasedName = this.aliases.get(search);
    const effectiveSearch = aliasedName?.toLowerCase() || search;
    
    // Exact match
    for (const contact of this.contacts.values()) {
      if (contact.name.toLowerCase() === effectiveSearch) {
        return contact;
      }
    }
    
    // Exact match with original
    for (const contact of this.contacts.values()) {
      if (contact.name.toLowerCase() === search) {
        return contact;
      }
    }
    
    // Partial match
    for (const contact of this.contacts.values()) {
      if (contact.name.toLowerCase().includes(search)) {
        return contact;
      }
    }
    
    return null;
  }
  
  addContact(name: string, phoneNumber: string): Contact {
    const number = phoneNumber.replace(/[+\s-]/g, '');
    const jid = `${number}@s.whatsapp.net`;
    const contact: Contact = { name, number, jid };
    
    this.contacts.set(jid, contact);
    this.aliases.set(name.toLowerCase(), name);
    
    this.saveContacts();
    this.saveAliases();
    
    console.log(`📝 Added contact: ${name} (${number})`);
    return contact;
  }
  
  addAlias(pushNameOrNumber: string, customName: string): void {
    this.aliases.set(pushNameOrNumber.toLowerCase(), customName);
    this.saveAliases();
    console.log(`📝 Added alias: "${pushNameOrNumber}" -> "${customName}"`);
  }
  
  getAliases(): Record<string, string> {
    const result: Record<string, string> = {};
    for (const [key, value] of this.aliases.entries()) {
      result[key] = value;
    }
    return result;
  }
  
  updateContact(oldName: string, newName?: string, newNumber?: string): { success: boolean; error?: string; newName?: string; newNumber?: string } {
    const contact = this.findContactByName(oldName);
    if (!contact) {
      return { success: false, error: `Contact "${oldName}" not found` };
    }
    
    this.contacts.delete(contact.jid);
    this.aliases.delete(oldName.toLowerCase());
    
    const updatedName = newName || contact.name;
    const updatedNumber = newNumber?.replace(/[+\s-]/g, '') || contact.number;
    const newJid = `${updatedNumber}@s.whatsapp.net`;
    
    this.contacts.set(newJid, { name: updatedName, number: updatedNumber, jid: newJid });
    this.aliases.set(updatedName.toLowerCase(), updatedName);
    
    this.saveContacts();
    this.saveAliases();
    
    return { success: true, newName: updatedName, newNumber: updatedNumber };
  }
  
  deleteContact(name: string): { success: boolean; error?: string } {
    const contact = this.findContactByName(name);
    if (!contact) {
      return { success: false, error: `Contact "${name}" not found` };
    }
    
    this.contacts.delete(contact.jid);
    this.aliases.delete(name.toLowerCase());
    
    this.saveContacts();
    this.saveAliases();
    
    return { success: true };
  }
  
  registerContacts(contacts: Array<{ name: string; number: string }>): void {
    for (const c of contacts) {
      this.addContact(c.name, c.number);
    }
    console.log(`📋 Registered ${contacts.length} contacts`);
  }
  
  // --------------------------------------------------------------------------
  // Messaging
  // --------------------------------------------------------------------------
  
  async sendMessage(phoneNumberOrName: string, message: string): Promise<SendResult> {
    if (!this.socket || !this.connected) {
      return { success: false, error: 'WhatsApp not connected' };
    }
    
    try {
      let jid: string;
      let contactName: string | undefined;
      
      // Already a JID
      if (phoneNumberOrName.includes('@s.whatsapp.net') || phoneNumberOrName.includes('@lid')) {
        jid = phoneNumberOrName;
        contactName = phoneNumberOrName.split('@')[0];
      }
      // Phone number (10+ digits)
      else {
        const cleaned = phoneNumberOrName.replace(/[+\s-]/g, '');
        if (/^\d{10,}$/.test(cleaned)) {
          jid = `${cleaned}@s.whatsapp.net`;
          contactName = phoneNumberOrName;
        } else {
          // Search by name
          const contact = this.findContactByName(phoneNumberOrName);
          if (!contact) {
            const available = Array.from(this.contacts.values())
              .map(c => c.name)
              .slice(0, 5)
              .join(', ');
            return {
              success: false,
              error: `Contact "${phoneNumberOrName}" not found. Available: ${available || 'None cached'}`,
            };
          }
          jid = contact.jid;
          contactName = contact.name;
        }
      }
      
      console.log(`📤 Sending to ${contactName || jid}...`);
      const result = await this.socket.sendMessage(jid, { text: message });
      
      console.log(`✅ Message sent to ${contactName || jid}`);
      return {
        success: true,
        messageId: result?.key?.id || undefined,
        sentTo: contactName || jid,
      };
    } catch (error) {
      console.error('❌ Send failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send message',
      };
    }
  }
  
  async searchContacts(query: string): Promise<Array<{ id: string; name: string; number: string }>> {
    const search = query.toLowerCase().trim();
    const results: Array<{ id: string; name: string; number: string }> = [];
    
    // If phone number
    if (/^\d+$/.test(query.replace(/[+\s-]/g, ''))) {
      const number = query.replace(/[+\s-]/g, '');
      results.push({
        id: `${number}@s.whatsapp.net`,
        name: query,
        number,
      });
      return results;
    }
    
    // Search contacts
    for (const contact of this.contacts.values()) {
      if (contact.name.toLowerCase().includes(search) || contact.number.includes(query)) {
        results.push({
          id: contact.jid,
          name: contact.name,
          number: contact.number,
        });
      }
    }
    
    return results;
  }
  
  getChats(): Array<{ id: string; name: string; lastMessage?: string }> {
    const chats: Array<{ id: string; name: string; lastMessage?: string }> = [];
    
    for (const contact of this.contacts.values()) {
      const lastMsg = [...this.messages]
        .reverse()
        .find(m => m.fromNumber === contact.number);
      
      chats.push({
        id: contact.jid,
        name: contact.name,
        lastMessage: lastMsg?.message,
      });
    }
    
    return chats;
  }
  
  // --------------------------------------------------------------------------
  // Calling
  // --------------------------------------------------------------------------
  
  async initiateCall(phoneNumberOrName: string, isVideo = false): Promise<CallResult> {
    if (!this.socket || !this.connected) {
      return { success: false, error: 'WhatsApp not connected' };
    }
    
    try {
      let jid: string;
      let contactName: string | undefined;
      
      const cleaned = phoneNumberOrName.replace(/[+\s-]/g, '');
      if (/^\d{10,}$/.test(cleaned)) {
        jid = `${cleaned}@s.whatsapp.net`;
        contactName = cleaned;
      } else {
        const contact = this.findContactByName(phoneNumberOrName);
        if (!contact) {
          return { success: false, error: `Contact "${phoneNumberOrName}" not found` };
        }
        jid = contact.jid;
        contactName = contact.name;
      }
      
      const callType = isVideo ? 'video' : 'voice';
      
      const callMessage = {
        key: {
          remoteJid: jid,
          fromMe: true,
          id: this.socket.generateMessageTag(),
        },
        message: {
          call: {
            callKey: Buffer.from('call-key-' + Date.now()),
            conversionSource: 'websocket',
          },
        },
      };
      
      await this.socket.relayMessage(jid, callMessage.message, {
        messageId: callMessage.key.id,
      });
      
      this.activeCall = { jid, contactName: contactName || jid };
      console.log(`📞 ${callType} call initiated to ${contactName}`);
      
      return { success: true, callType, contactName };
    } catch (error) {
      console.error('❌ Call failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to initiate call',
      };
    }
  }
  
  async endCall(phoneNumberOrName?: string): Promise<CallResult> {
    if (!this.socket || !this.connected) {
      return { success: false, error: 'WhatsApp not connected' };
    }
    
    let contactName: string | undefined;
    
    if (phoneNumberOrName) {
      const contact = this.findContactByName(phoneNumberOrName);
      contactName = contact?.name;
    } else if (this.activeCall) {
      contactName = this.activeCall.contactName;
    }
    
    if (!contactName && !this.activeCall) {
      return { success: false, error: 'No active call to end' };
    }
    
    this.activeCall = null;
    console.log(`📴 Call ended with ${contactName}`);
    
    return { success: true, contactName };
  }
  
  getActiveCall(): { jid: string; contactName: string } | null {
    return this.activeCall;
  }
  
  // --------------------------------------------------------------------------
  // Disconnect
  // --------------------------------------------------------------------------
  
  async disconnect(): Promise<void> {
    if (this.socket) {
      try {
        await this.socket.logout();
      } catch { /* ignore */ }
      this.socket = null;
    }
    this.connected = false;
    this.qrCode = null;
    this.contacts.clear();
    console.log('✅ WhatsApp disconnected');
  }
}

// ============================================================================
// Export Singleton Functions (Backward Compatible API)
// ============================================================================

const client = WhatsAppClient.getInstance();

export async function initializeBaileysWhatsApp(): Promise<void> {
  return client.initialize();
}

export function getBaileysStatus() {
  return client.getStatus();
}

export async function sendBaileysMessage(phoneNumberOrName: string, message: string) {
  return client.sendMessage(phoneNumberOrName, message);
}

export async function searchBaileysContacts(query: string) {
  return client.searchContacts(query);
}

export async function getBaileysChats() {
  return client.getChats();
}

export async function initiateBaileysCall(phoneNumberOrName: string, isVideo = false) {
  return client.initiateCall(phoneNumberOrName, isVideo);
}

export async function endBaileysCall(phoneNumberOrName?: string) {
  return client.endCall(phoneNumberOrName);
}

export async function disconnectBaileys() {
  return client.disconnect();
}

export function getAllContacts() {
  return client.getAllContacts();
}

export function getRecentMessages(limit = 50) {
  return client.getRecentMessages(limit);
}

export function addContactManually(name: string, phoneNumber: string) {
  return client.addContact(name, phoneNumber);
}

export function setMessageNotificationCallback(callback: ((notification: MessageNotification) => void) | null) {
  client.setNotificationCallback(callback);
}

export function addContactAlias(pushNameOrNumber: string, customName: string) {
  client.addAlias(pushNameOrNumber, customName);
}

export function getContactAliases() {
  return client.getAliases();
}

export function registerContacts(contacts: Array<{ name: string; number: string }>) {
  client.registerContacts(contacts);
}

export function updateContact(oldName: string, newName?: string, newNumber?: string) {
  return client.updateContact(oldName, newName, newNumber);
}

export function deleteContact(name: string) {
  return client.deleteContact(name);
}

export function getSocket() {
  return null; // Deprecated - don't expose socket directly
}

export function getActiveCall() {
  return client.getActiveCall();
}

// Export the client for advanced usage
export { WhatsAppClient };
export default client;
