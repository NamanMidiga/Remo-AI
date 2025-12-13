import { NextRequest, NextResponse } from 'next/server';
import nodemailer from 'nodemailer';
// @ts-ignore - nodemailer types

export async function POST(request: NextRequest) {
  try {
    const { recipient, subject, body, senderEmail, senderPassword } = await request.json();

    // Validate required fields
    if (!recipient || !subject || !body) {
      return NextResponse.json(
        { error: 'recipient, subject, and body are required' },
        { status: 400 }
      );
    }

    // Use environment variables or request parameters
    const fromEmail = senderEmail || process.env.GMAIL_USER;
    const appPassword = senderPassword || process.env.GMAIL_APP_PASSWORD;

    if (!fromEmail || !appPassword) {
      return NextResponse.json(
        { error: 'Email credentials not configured. Provide senderEmail and senderPassword in request or set GMAIL_USER and GMAIL_APP_PASSWORD environment variables.' },
        { status: 500 }
      );
    }

    // Create Gmail transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: fromEmail,
        pass: appPassword,
      },
    });

    // Send email
    const mailOptions = {
      from: fromEmail,
      to: recipient,
      subject: subject,
      html: `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          ${body.split('\n').map((line: string) => `<p>${line}</p>`).join('')}
        </div>
      `,
      text: body,
    };

    console.log('📧 Sending email to:', recipient);
    console.log('📧 Subject:', subject);

    const info = await transporter.sendMail(mailOptions);

    console.log('✅ Email sent successfully:', info.messageId);

    return NextResponse.json({
      success: true,
      message: 'Email sent successfully',
      messageId: info.messageId,
      recipient: recipient,
    });

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('❌ Email API error:', error);
    return NextResponse.json(
      { error: 'Failed to send email', details: errorMessage },
      { status: 500 }
    );
  }
}
