'use node';

import nodemailer from 'nodemailer';
import { v } from 'convex/values';
import { action, internalAction } from './_generated/server';

function getTransporter() {
  const host = process.env.SMTP_HOST?.trim();
  const rawPort = process.env.SMTP_PORT?.trim();
  const port = rawPort ? parseInt(rawPort, 10) : 587;
  const user = process.env.SMTP_USER?.trim();
  const pass = process.env.SMTP_PASS;
  const rawSecure = process.env.SMTP_SECURE?.trim().toLowerCase();
  const secure = rawSecure === 'true' || rawSecure === '1' || port === 465;

  if (host && user && pass) {
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      tls: {
        rejectUnauthorized: process.env.NODE_ENV === 'production',
      },
    });
  }

  // Fallback when SMTP environment variables are not yet configured
  return null;
}

function getFromAddress(): string {
  return (
    process.env.SMTP_FROM?.trim() ||
    process.env.SMTP_USER?.trim() ||
    '"Milestone Health" <notifications@milestonehealth.app>'
  );
}

/**
 * Sends a family invitation email with the invite code and onboarding steps.
 */
export const sendFamilyInviteEmail = action({
  args: {
    recipientEmail: v.string(),
    inviteCode: v.string(),
    familyName: v.string(),
    inviterName: v.string(),
    customMessage: v.optional(v.string()),
  },
  handler: async (
    _ctx,
    { recipientEmail, inviteCode, familyName, inviterName, customMessage },
  ) => {
    const emailTarget = recipientEmail.trim().toLowerCase();
    if (!emailTarget || !emailTarget.includes('@')) {
      throw new Error('Please provide a valid recipient email address.');
    }

    const subject = `💙 ${inviterName} invited you to join "${familyName}" on Milestone`;
    const messageBlock = customMessage?.trim()
      ? `
        <div style="background-color: #F8FAFC; border-left: 4px solid #208AEF; padding: 12px 16px; margin: 16px 0; border-radius: 4px; font-style: italic; color: #334155;">
          "${customMessage.trim()}"
        </div>
      `
      : '';

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #F1F5F9; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05);">
          <!-- Header Banner -->
          <tr>
            <td style="background-color: #208AEF; padding: 32px 24px; text-align: center;">
              <div style="display: inline-block; background-color: rgba(255, 255, 255, 0.2); border-radius: 50%; width: 48px; height: 48px; line-height: 48px; text-align: center; font-size: 24px; margin-bottom: 8px;">
                💙
              </div>
              <h1 style="margin: 0; color: #FFFFFF; font-size: 24px; font-weight: 700; letter-spacing: -0.5px;">Milestone Health</h1>
              <p style="margin: 6px 0 0 0; color: #E0F2FE; font-size: 13px; font-weight: 500;">Pediatric Development & Family Health Surveillance</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 32px 28px;">
              <h2 style="margin: 0 0 16px 0; font-size: 20px; font-weight: 700; color: #0F172A;">
                You've been invited to join ${familyName}!
              </h2>

              <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #475569;">
                <strong>${inviterName}</strong> has invited you to collaborate and track health records for your family in <strong>Milestone Health</strong>.
              </p>

              ${messageBlock}

              <p style="margin: 0 0 24px 0; font-size: 14px; line-height: 1.6; color: #475569;">
                With family sharing, you can securely coordinate CDC developmental milestones, ACIP/WHO immunization schedules, daily medication doses, growth vitals, and pediatric visits together.
              </p>

              <!-- Invite Code Card -->
              <div style="background-color: #EFF6FF; border: 2px dashed #3B82F6; border-radius: 12px; padding: 24px 16px; text-align: center; margin: 24px 0;">
                <span style="font-size: 12px; font-weight: 700; color: #1D4ED8; text-transform: uppercase; letter-spacing: 1.5px; display: block; margin-bottom: 8px;">Your Family Invite Code</span>
                <div style="font-size: 32px; font-weight: 800; color: #1E40AF; letter-spacing: 4px; font-family: monospace;">${inviteCode}</div>
              </div>

              <!-- Next Steps -->
              <div style="background-color: #F8FAFC; border-radius: 12px; padding: 20px; margin-top: 24px;">
                <h3 style="margin: 0 0 12px 0; font-size: 14px; font-weight: 700; color: #0F172A; text-transform: uppercase; letter-spacing: 0.5px;">How to Join:</h3>
                <ol style="margin: 0; padding-left: 20px; color: #475569; font-size: 14px; line-height: 1.8;">
                  <li>Open the <strong>Milestone Health</strong> app on your Android or iOS device.</li>
                  <li>Go to <strong>Settings</strong> &rarr; <strong>Family &amp; Household</strong>.</li>
                  <li>Tap <strong>Join Family</strong> and enter the invite code: <strong>${inviteCode}</strong>.</li>
                </ol>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 20px 28px; text-align: center;">
              <p style="margin: 0; font-size: 12px; color: #94A3B8; line-height: 1.5;">
                Milestone Health Tracker &bull; Secure Pediatric Records<br/>
                If you did not expect this invitation, you can safely ignore this email.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const transporter = getTransporter();
    if (!transporter) {
      console.log(
        `[Email:Invite] SMTP not configured. Simulated invite to ${emailTarget}:`,
      );
      console.log(
        `  Family: ${familyName} | Inviter: ${inviterName} | Code: ${inviteCode}`,
      );
      return {
        success: true,
        simulated: true,
        message: `Simulated invitation sent to ${emailTarget} with code ${inviteCode}. Configure SMTP credentials in Convex for live delivery.`,
      };
    }

    try {
      const info = await transporter.sendMail({
        from: getFromAddress(),
        to: emailTarget,
        subject,
        html,
        text: `${inviterName} has invited you to join "${familyName}" on Milestone Health Tracker. Use invite code: ${inviteCode} in the app (Settings -> Family & Household -> Join Family).`,
      });

      return {
        success: true,
        simulated: false,
        messageId: info.messageId,
      };
    } catch (err: any) {
      console.error(
        '[Email:Invite] Error delivering email via Nodemailer:',
        err,
      );
      throw new Error(`Failed to send invite email: ${err?.message || err}`);
    }
  },
});

/**
 * Notifies the family owner when a user applies to join the family using an invite code.
 */
export const sendJoinRequestNotificationEmail = internalAction({
  args: {
    ownerEmail: v.string(),
    ownerName: v.string(),
    requesterName: v.string(),
    requesterEmail: v.optional(v.string()),
    requesterRole: v.string(),
    familyName: v.string(),
  },
  handler: async (
    _ctx,
    {
      ownerEmail,
      ownerName,
      requesterName,
      requesterEmail,
      requesterRole,
      familyName,
    },
  ) => {
    const emailTarget = ownerEmail.trim().toLowerCase();
    if (!emailTarget || !emailTarget.includes('@')) {
      console.warn(
        '[Email:JoinNotification] Skipped: Owner has no valid email on file:',
        ownerEmail,
      );
      return { success: false, reason: 'Invalid owner email.' };
    }

    const roleEmoji =
      requesterRole === 'parent'
        ? '🛡️'
        : requesterRole === 'caregiver'
          ? '🩺'
          : '👶';
    const roleTitle =
      requesterRole.charAt(0).toUpperCase() + requesterRole.slice(1);
    const subject = `👶 New Family Request: ${requesterName} wants to join ${familyName}`;

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #F1F5F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #F1F5F9; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table width="100%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #FFFFFF; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 0 2px 4px -2px rgba(0, 0, 0, 0.05);">
          <!-- Header Banner -->
          <tr>
            <td style="background-color: #208AEF; padding: 28px 24px; text-align: center;">
              <h1 style="margin: 0; color: #FFFFFF; font-size: 22px; font-weight: 700;">Milestone Health</h1>
              <p style="margin: 4px 0 0 0; color: #E0F2FE; font-size: 13px;">Family Security &amp; Approval Notification</p>
            </td>
          </tr>

          <!-- Main Content -->
          <tr>
            <td style="padding: 32px 28px;">
              <h2 style="margin: 0 0 16px 0; font-size: 18px; font-weight: 700; color: #0F172A;">
                Hello ${ownerName},
              </h2>

              <p style="margin: 0 0 20px 0; font-size: 15px; line-height: 1.6; color: #475569;">
                A new user has entered your family invite code and requested to join your family <strong>${familyName}</strong>:
              </p>

              <!-- Requester Details Card -->
              <div style="background-color: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 12px; padding: 20px; margin-bottom: 24px;">
                <table width="100%" cellpadding="6" cellspacing="0" style="font-size: 14px;">
                  <tr>
                    <td style="color: #64748B; width: 120px; font-weight: 600;">Member Name:</td>
                    <td style="color: #0F172A; font-weight: 700;">${requesterName}</td>
                  </tr>
                  ${
                    requesterEmail
                      ? `<tr>
                    <td style="color: #64748B; font-weight: 600;">Email:</td>
                    <td style="color: #0F172A;">${requesterEmail}</td>
                  </tr>`
                      : ''
                  }
                  <tr>
                    <td style="color: #64748B; font-weight: 600;">Requested Role:</td>
                    <td style="color: #208AEF; font-weight: 700;">${roleEmoji} ${roleTitle}</td>
                  </tr>
                  <tr>
                    <td style="color: #64748B; font-weight: 600;">Status:</td>
                    <td style="color: #D97706; font-weight: 700;">⏳ Awaiting Your Approval</td>
                  </tr>
                </table>
              </div>

              <!-- Security Note -->
              <div style="background-color: #FEF3C7; border-left: 4px solid #F59E0B; padding: 14px 16px; border-radius: 6px; margin-bottom: 24px;">
                <p style="margin: 0; font-size: 13px; color: #92400E; line-height: 1.5;">
                  <strong>Privacy Protection:</strong> ${requesterName} cannot view or edit any of your children's medical records or milestone logs until you explicitly approve this request.
                </p>
              </div>

              <!-- Action Instructions -->
              <div style="background-color: #F8FAFC; border-radius: 12px; padding: 20px;">
                <h3 style="margin: 0 0 10px 0; font-size: 13px; font-weight: 700; color: #0F172A; text-transform: uppercase; letter-spacing: 0.5px;">How to Approve:</h3>
                <ol style="margin: 0; padding-left: 20px; color: #475569; font-size: 14px; line-height: 1.7;">
                  <li>Open the <strong>Milestone Health</strong> app on your device.</li>
                  <li>Navigate to <strong>Settings</strong> &rarr; <strong>Family &amp; Household</strong>.</li>
                  <li>Under <strong>Pending Approvals</strong>, tap <strong>Approve</strong> or <strong>Decline</strong>.</li>
                </ol>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #F8FAFC; border-top: 1px solid #E2E8F0; padding: 20px 28px; text-align: center;">
              <p style="margin: 0; font-size: 12px; color: #94A3B8; line-height: 1.5;">
                Milestone Health Tracker &bull; Confidential Pediatric Surveillance<br/>
                This is an automated administrative notification sent to the owner of ${familyName}.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `;

    const transporter = getTransporter();
    if (!transporter) {
      console.log(
        `[Email:JoinNotification] SMTP not configured. Simulated notification to owner ${emailTarget}:`,
      );
      console.log(
        `  Requester: ${requesterName} (${requesterEmail || 'no email'}) | Role: ${requesterRole} | Family: ${familyName}`,
      );
      return { success: true, simulated: true };
    }

    try {
      const info = await transporter.sendMail({
        from: getFromAddress(),
        to: emailTarget,
        subject,
        html,
        text: `Hello ${ownerName}, ${requesterName} (${requesterEmail || 'no email'}) has requested to join your family "${familyName}" as a ${roleTitle}. Open Milestone Health (Settings -> Family & Household) to approve or decline.`,
      });

      return { success: true, simulated: false, messageId: info.messageId };
    } catch (err: any) {
      console.error(
        '[Email:JoinNotification] Error delivering notification email to owner:',
        err,
      );
      return { success: false, error: err?.message || err };
    }
  },
});

/** Sends a 6-digit password reset code via SMTP (or logs in dev when SMTP is unset). */
export const sendPasswordResetOtpEmail = internalAction({
  args: {
    recipientEmail: v.string(),
    code: v.string(),
    expiresMinutes: v.number(),
  },
  handler: async (_ctx, { recipientEmail, code, expiresMinutes }) => {
    const subject = `Your Milestone Password Reset Code: ${code}`;
    const text = `Your Milestone password reset code is: ${code}\n\nThis code expires in ${expiresMinutes} minutes. If you did not request a password reset, you can safely ignore this email.`;
    const html = `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#0F172A;">
      <h2 style="margin:0 0 12px;">Reset Your Password</h2>
      <p style="margin:0 0 16px;color:#475569;line-height:1.5;">Enter this 6-digit code in Milestone to reset your password:</p>
      <div style="font-size:32px;font-weight:800;letter-spacing:8px;text-align:center;padding:16px;background:#F1F5F9;border-radius:12px;margin:0 0 16px;">${code}</div>
      <p style="margin:0;font-size:13px;color:#64748B;">This code expires in ${expiresMinutes} minutes. If you did not request this, you can safely ignore this email.</p>
    </div>`;

    const transporter = getTransporter();
    if (!transporter) {
      console.log(
        `[SIMULATED PASSWORD RESET OTP] To: ${recipientEmail} | Code: ${code}`,
      );
      return { success: true, simulated: true };
    }

    await transporter.sendMail({
      from: getFromAddress(),
      to: recipientEmail.trim(),
      subject,
      text,
      html,
    });
    return { success: true, simulated: false };
  },
});
