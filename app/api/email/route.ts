import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

// Helper function to normalize spoken email addresses
function normalizeEmailAddress(email: string): string {
  let normalized = email.toLowerCase().trim();
  
  // Convert spoken words to symbols (do this BEFORE removing spaces)
  normalized = normalized.replace(/\s*at\s*/g, '@');
  normalized = normalized.replace(/\s*att\s*/g, '@');
  
  // Convert "dot" to "."
  normalized = normalized.replace(/\s*dot\s*/g, '.');
  normalized = normalized.replace(/\s*dott\s*/g, '.');
  
  // Convert "underscore" to "_"
  normalized = normalized.replace(/\s*underscore\s*/g, '_');
  normalized = normalized.replace(/\s*hyphen\s*/g, '-');
  normalized = normalized.replace(/\s*dash\s*/g, '-');
  
  // Remove remaining spaces
  normalized = normalized.replace(/\s+/g, '');
  
  // Common domain fixes
  normalized = normalized.replace(/gmail\.com?$/i, 'gmail.com');
  normalized = normalized.replace(/yahoo\.com?$/i, 'yahoo.com');
  normalized = normalized.replace(/outlook\.com?$/i, 'outlook.com');
  normalized = normalized.replace(/hotmail\.com?$/i, 'hotmail.com');
  
  return normalized;
}

export async function POST(request: NextRequest) {
  try {
    const { recipient: rawRecipient, subject, body } = await request.json();
    let recipient = rawRecipient;

    // Validate required fields
    if (!recipient || !subject || !body) {
      console.error('❌ Missing required fields:', { recipient, subject, body });
      return NextResponse.json(
        { error: 'recipient, subject, and body are required', success: false },
        { status: 400 }
      );
    }

    // Normalize the email address (handle spoken emails)
    const originalRecipient = recipient;
    recipient = normalizeEmailAddress(recipient);
    
    if (originalRecipient !== recipient) {
      console.log('📧 Normalized email:', originalRecipient, '→', recipient);
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(recipient)) {
      console.error('❌ Invalid email format:', recipient);
      console.error('❌ Original input:', originalRecipient);
      return NextResponse.json(
        { 
          error: 'Invalid email address format', 
          success: false,
          details: `Could not parse "${originalRecipient}" as a valid email address`
        },
        { status: 400 }
      );
    }

    // Get Gmail credentials from environment
    const fromEmail = process.env.GMAIL_USER;
    const appPassword = process.env.GMAIL_APP_PASSWORD;

    if (!fromEmail || !appPassword) {
      console.error('❌ Missing Gmail credentials in environment variables');
      return NextResponse.json(
        {
          error: 'Email service not configured. Check GMAIL_USER and GMAIL_APP_PASSWORD environment variables.',
          success: false
        },
        { status: 500 }
      );
    }

    console.log('📧 Creating Gmail transporter...');
    console.log('📧 From email:', fromEmail);
    console.log('📧 To email:', recipient);
    console.log('📧 SMTP Config - host: smtp.gmail.com, port: 587');

    // Create Gmail transporter with explicit typing
    const transporter = nodemailer.createTransport({
      host: 'smtp.gmail.com',
      port: 587,
      secure: false,
      auth: {
        user: fromEmail,
        pass: appPassword,
      },
      logger: true,
      debug: true,
    });

    // Verify connection
    console.log('🔐 Verifying SMTP connection...');
    try {
      await transporter.verify();
      console.log('✅ SMTP connection verified successfully');
    } catch (verifyError) {
      console.error('❌ SMTP verification failed:', verifyError);
      return NextResponse.json(
        {
          error: 'Failed to verify Gmail connection. Make sure GMAIL_APP_PASSWORD is correct and 2FA is enabled on your Gmail account.',
          success: false,
          details: verifyError instanceof Error ? verifyError.message : 'Unknown error'
        },
        { status: 500 }
      );
    }

    // Prepare email
    const mailOptions = {
      from: `Remo AI <${fromEmail}>`,
      to: recipient,
      subject: subject || 'Message from Remo AI',
      text: body,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; background-color: #f5f5f5; padding: 20px; border-radius: 5px;">
          <div style="background-color: white; padding: 20px; border-radius: 5px;">
            ${body.split('\n').map((line: string) => `<p style="margin: 8px 0;">${line || '&nbsp;'}</p>`).join('')}
            <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;" />
            <p style="font-size: 12px; color: #999;">Sent via Remo AI Voice Assistant</p>
          </div>
        </div>
      `,
    };

    console.log('📧 Sending email to:', recipient);

    // Send email with timeout
    const sendPromise = transporter.sendMail(mailOptions);
    const timeoutPromise = new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Email send timeout after 15 seconds')), 15000)
    );

    const info = await Promise.race([sendPromise, timeoutPromise]) as { messageId: string };

    console.log('✅ Email sent successfully');
    console.log('📧 Message ID:', info.messageId);

    return NextResponse.json({
      success: true,
      message: 'Email sent successfully',
      messageId: info.messageId,
      recipient: recipient,
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error('❌ Email API error:', errorMessage);
    console.error('❌ Full error:', error);

    // Provide specific error messages
    let userMessage = 'Failed to send email';

    if (errorMessage.includes('Invalid login') || errorMessage.includes('invalid credentials')) {
      userMessage = 'Invalid email credentials. Check GMAIL_USER and GMAIL_APP_PASSWORD environment variables.';
    } else if (errorMessage.includes('Less secure app')) {
      userMessage = 'Gmail security blocked the attempt. Enable 2FA and use an app password.';
    } else if (errorMessage.includes('timeout')) {
      userMessage = 'Email send timed out. Please try again.';
    } else if (errorMessage.includes('ECONNREFUSED')) {
      userMessage = 'Cannot connect to Gmail SMTP server. Check your internet connection.';
    } else if (errorMessage.includes('ENOTFOUND')) {
      userMessage = 'DNS error. Cannot reach smtp.gmail.com. Check internet connection.';
    } else if (errorMessage.includes('5.5.1')) {
      userMessage = 'Gmail SMTP error. Check your email credentials and try again.';
    }

    return NextResponse.json(
      {
        error: userMessage,
        details: errorMessage,
        success: false
      },
      { status: 500 }
    );
  }
}
