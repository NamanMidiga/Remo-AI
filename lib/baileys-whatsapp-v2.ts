/**
 * Baileys WhatsApp Client - Re-export from optimized client
 * This file is kept for backward compatibility
 */

export {
  initializeBaileysWhatsApp,
  getBaileysStatus,
  sendBaileysMessage,
  searchBaileysContacts,
  getBaileysChats,
  initiateBaileysCall,
  endBaileysCall,
  disconnectBaileys,
  getAllContacts,
  getRecentMessages,
  addContactManually,
  setMessageNotificationCallback,
  addContactAlias,
  getContactAliases,
  registerContacts,
  updateContact,
  deleteContact,
  getSocket,
  getActiveCall,
  WhatsAppClient,
} from './whatsapp-client';

export { default } from './whatsapp-client';
