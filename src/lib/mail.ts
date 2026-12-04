import nodemailer from 'nodemailer';

export async function sendVerificationEmail(
  email: string,
  name: string | null | undefined,
  rawToken: string
): Promise<{ verifyUrl: string; sent: boolean }> {
  const baseUrl = process.env.NEXTAUTH_URL || 'http://localhost:3000';
  const verifyUrl = `${baseUrl}/verify-email?token=${encodeURIComponent(rawToken)}`;

  const smtpHost = process.env.SMTP_HOST || 'localhost';
  const smtpPort = Number(process.env.SMTP_PORT || 1025);
  const smtpFrom = process.env.SMTP_FROM || 'noreply@itinerary.local';

  try {
    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: false,
      tls: {
        rejectUnauthorized: false,
      },
    });

    await transporter.sendMail({
      from: `"Tripganizer Itinerary Builder" <${smtpFrom}>`,
      to: email,
      subject: 'Verify your email address — Tripganizer',
      text: `Hello ${name || 'Traveler'},\n\nPlease verify your email address to access your travel itinerary workspaces:\n\n${verifyUrl}\n\nThis link expires in 24 hours.`,
      html: `
        <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 560px; margin: 0 auto; padding: 32px 24px; border: 1px solid #e2e8f0; border-radius: 12px;">
          <h2 style="margin: 0 0 16px; color: #0f172a; font-size: 20px;">Verify your email address</h2>
          <p style="color: #475569; font-size: 15px; line-height: 1.6;">
            Hi ${name || 'Traveler'},<br/><br/>
            Welcome to <strong>Tripganizer</strong>! Click the button below to verify your email address and start building your travel itineraries.
          </p>
          <div style="margin: 28px 0;">
            <a href="${verifyUrl}" style="background-color: #2563eb; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; display: inline-block; font-size: 14px;">
              Verify Email Address
            </a>
          </div>
          <p style="color: #64748b; font-size: 13px; line-height: 1.5;">
            Or copy and paste this link into your browser:<br/>
            <a href="${verifyUrl}" style="color: #2563eb; word-break: break-all;">${verifyUrl}</a>
          </p>
          <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
          <p style="color: #94a3b8; font-size: 12px; margin: 0;">
            This verification link expires in 24 hours.
          </p>
        </div>
      `,
    });

    return { verifyUrl, sent: true };
  } catch (err) {
    console.error('Failed to send verification email via SMTP:', err);
    return { verifyUrl, sent: false };
  }
}
