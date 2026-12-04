#!/usr/bin/env npx ts-node
/**
 * WhatsApp Reconnection Script
 * This will delete the existing session and generate a new QR code in the terminal
 */

import * as fs from 'fs';
import * as path from 'path';
import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState as loadMultiFileAuthState,
} from '@whiskeysockets/baileys';
import P from 'pino';
import qrcodeTerminal from 'qrcode-terminal';

const SESSION_DIR = path.join(process.cwd(), '.whatsapp-session');

async function reconnect() {
  console.log('\n');
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║          🔄 WHATSAPP RECONNECTION                        ║');
  console.log('╚══════════════════════════════════════════════════════════╝');
  console.log('\n');

  // Check if user wants to delete session
  console.log('📁 Session directory:', SESSION_DIR);
  
  // Delete session files to force new QR
  if (fs.existsSync(SESSION_DIR)) {
    console.log('🗑️  Deleting existing session to generate new QR code...');
    
    const files = fs.readdirSync(SESSION_DIR);
    for (const file of files) {
      if (file !== 'contacts.json' && file !== 'contact_aliases.json') {
        const filePath = path.join(SESSION_DIR, file);
        if (fs.statSync(filePath).isDirectory()) {
          fs.rmSync(filePath, { recursive: true, force: true });
        } else {
          fs.unlinkSync(filePath);
        }
      }
    }
    console.log('✅ Session cleared (contacts preserved)');
  }

  console.log('\n🔄 Starting WhatsApp connection...\n');

  const { state, saveCreds } = await loadMultiFileAuthState(SESSION_DIR);

  const sock = makeWASocket({
    auth: state,
    printQRInTerminal: true,
    logger: P({ level: 'silent' }),
  });

  sock.ev.on('connection.update', async (update) => {
    const { connection, lastDisconnect, qr } = update;

    if (qr) {
      console.log('\n');
      console.log('╔══════════════════════════════════════════════════════════╗');
      console.log('║  📱 SCAN THIS QR CODE WITH YOUR PHONE                    ║');
      console.log('║  📲 WhatsApp → Settings → Linked Devices → Link Device   ║');
      console.log('╚══════════════════════════════════════════════════════════╝');
      console.log('\n');
      qrcodeTerminal.generate(qr, { small: true });
      console.log('\n');
    }

    if (connection === 'open') {
      console.log('\n');
      console.log('╔══════════════════════════════════════════════════════════╗');
      console.log('║  ✅ WHATSAPP CONNECTED SUCCESSFULLY!                     ║');
      console.log('║  You can now close this script and use the app.          ║');
      console.log('╚══════════════════════════════════════════════════════════╝');
      console.log('\n');
      
      // Wait a moment to save credentials
      await new Promise(resolve => setTimeout(resolve, 2000));
      process.exit(0);
    }

    if (connection === 'close') {
      const statusCode = (lastDisconnect?.error as { output?: { statusCode?: number } } | undefined)?.output?.statusCode;
      if (statusCode === DisconnectReason.loggedOut) {
        console.log('❌ Logged out, please run the script again');
        process.exit(1);
      }
    }
  });

  sock.ev.on('creds.update', saveCreds);

  // Keep process running
  console.log('⏳ Waiting for QR code scan...\n');
}

reconnect().catch(err => {
  console.error('Error:', err);
  process.exit(1);
});
