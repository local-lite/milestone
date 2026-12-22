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

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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
    const siteUrl = (process.env.CONVEX_SITE_URL || '').replace(/\/+$/, '');
    const joinUrl = siteUrl
      ? `${siteUrl}/join?code=${encodeURIComponent(inviteCode)}`
      : '';
    const joinButtonBlock = joinUrl
      ? `
    <div style="margin: 20px 0 12px 0; text-align: center;">
      <a href="${joinUrl}" style="display: inline-block; background-color: #208AEF; color: #FFFFFF; text-decoration: none; font-size: 15px; font-weight: 700; padding: 12px 24px; border-radius: 10px;">Join Family in Milestone</a>
    </div>
      `
      : '';
    const messageBlock = customMessage?.trim()
      ? `
      <blockquote style="margin: 16px 0; padding: 0 0 0 14px; border-left: 3px solid #208AEF; font-style: italic; color: #334155; font-size: 15px; line-height: 1.6;">
        "${escapeHtml(customMessage.trim())}"
      </blockquote>
      `
      : '';

    const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #FFFFFF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B;">
  <div style="max-width: 560px; margin: 0 auto; padding: 24px 20px;">
    <!-- Header -->
    <div style="border-bottom: 2px solid #208AEF; padding-bottom: 12px; margin-bottom: 24px;">
      <span style="font-size: 18px; font-weight: 700; color: #0F172A; letter-spacing: -0.3px;">Milestone Health</span>
      <span style="display: block; font-size: 12px; color: #64748B; margin-top: 2px;">Family Health Sharing</span>
    </div>

    <!-- Main Content -->
    <h2 style="margin: 0 0 12px 0; font-size: 20px; font-weight: 700; color: #0F172A;">
      You've been invited to join ${escapeHtml(familyName)}
    </h2>

    <p style="margin: 0 0 16px 0; font-size: 15px; line-height: 1.6; color: #334155;">
      <strong>${escapeHtml(inviterName)}</strong> has invited you to collaborate and track health records for your family in <strong>Milestone Health</strong>.
    </p>

    ${messageBlock}

    <p style="margin: 0 0 20px 0; font-size: 14px; line-height: 1.6; color: #475569;">
      Coordinate CDC developmental milestones, immunization schedules, daily medication doses, growth vitals, and pediatric visits together.
    </p>

    <!-- Invite Code (single focal block) -->
    ${joinButtonBlock}
    <div style="background-color: #F1F5F9; border-radius: 8px; padding: 16px; text-align: center; margin: 16px 0 20px 0;">
      <span style="font-size: 11px; font-weight: 700; color: #475569; text-transform: uppercase; letter-spacing: 1.2px; display: block; margin-bottom: 4px;">Your Family Invite Code</span>
      <div style="font-size: 28px; font-weight: 800; color: #1E40AF; letter-spacing: 4px; font-family: monospace;">${escapeHtml(inviteCode)}</div>
    </div>

    <!-- Next Steps -->
    <h3 style="margin: 24px 0 8px 0; font-size: 13px; font-weight: 700; color: #0F172A; text-transform: uppercase; letter-spacing: 0.5px;">How to Join</h3>
    <ol style="margin: 0; padding-left: 20px; color: #475569; font-size: 14px; line-height: 1.7;">
      <li>Open <strong>Milestone Health</strong> on your Android or iOS device.</li>
      <li>Go to <strong>Settings</strong> &rarr; <strong>Family &amp; Household</strong>.</li>
      <li>Tap <strong>Join Family</strong> and enter: <strong>${escapeHtml(inviteCode)}</strong>.</li>
    </ol>

    <!-- Footer -->
    <p style="margin: 28px 0 0 0; padding-top: 16px; border-top: 1px solid #E2E8F0; font-size: 12px; color: #94A3B8; line-height: 1.5;">
      Milestone Health Tracker &bull; Secure Pediatric Records<br/>
      If you did not expect this invitation, you can safely ignore this email.
    </p>
  </div>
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
        text: `${inviterName} has invited you to join "${familyName}" on Milestone Health Tracker.${joinUrl ? `\n\nOpen invite link: ${joinUrl}` : ''}\n\nOr enter invite code ${inviteCode} in the app (Settings -> Family & Household -> Join Family).`,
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
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #FFFFFF; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1E293B;">
  <div style="max-width: 560px; margin: 0 auto; padding: 24px 20px;">
    <!-- Header -->
    <div style="border-bottom: 2px solid #208AEF; padding-bottom: 12px; margin-bottom: 24px;">
      <span style="font-size: 18px; font-weight: 700; color: #0F172A; letter-spacing: -0.3px;">Milestone Health</span>
      <span style="display: block; font-size: 12px; color: #64748B; margin-top: 2px;">Family Security &amp; Approval Notification</span>
    </div>

    <!-- Main Content -->
    <h2 style="margin: 0 0 12px 0; font-size: 18px; font-weight: 700; color: #0F172A;">
      Hello ${escapeHtml(ownerName)},
    </h2>

    <p style="margin: 0 0 18px 0; font-size: 15px; line-height: 1.6; color: #334155;">
      A new user has entered your invite code and requested to join <strong>${escapeHtml(familyName)}</strong>:
    </p>

    <!-- Requester Details (flat table with row dividers) -->
    <table width="100%" cellpadding="0" cellspacing="0" style="font-size: 14px; border-top: 1px solid #E2E8F0; border-bottom: 1px solid #E2E8F0; margin: 0 0 20px 0;">
      <tr>
        <td style="padding: 10px 8px 10px 0; color: #64748B; width: 120px; border-bottom: 1px solid #F1F5F9;">Member Name</td>
        <td style="padding: 10px 0; color: #0F172A; font-weight: 700; border-bottom: 1px solid #F1F5F9;">${escapeHtml(requesterName)}</td>
      </tr>
      ${
        requesterEmail
          ? `<tr>
        <td style="padding: 10px 8px 10px 0; color: #64748B; border-bottom: 1px solid #F1F5F9;">Email</td>
        <td style="padding: 10px 0; color: #0F172A; border-bottom: 1px solid #F1F5F9;">${escapeHtml(requesterEmail)}</td>
      </tr>`
          : ''
      }
      <tr>
        <td style="padding: 10px 8px 10px 0; color: #64748B; border-bottom: 1px solid #F1F5F9;">Requested Role</td>
        <td style="padding: 10px 0; color: #208AEF; font-weight: 700; border-bottom: 1px solid #F1F5F9;">${roleEmoji} ${escapeHtml(roleTitle)}</td>
      </tr>
      <tr>
        <td style="padding: 10px 8px 10px 0; color: #64748B;">Status</td>
        <td style="padding: 10px 0; color: #D97706; font-weight: 700;">⏳ Awaiting Your Approval</td>
      </tr>
    </table>

    <!-- Privacy Note -->
    <p style="margin: 0 0 20px 0; padding-left: 12px; border-left: 3px solid #F59E0B; font-size: 13px; color: #92400E; line-height: 1.6;">
      <strong>Privacy Protection:</strong> ${escapeHtml(requesterName)} cannot view or edit any of your children's medical records or milestone logs until you approve this request.
    </p>

    <!-- Action Instructions -->
    <h3 style="margin: 0 0 8px 0; font-size: 13px; font-weight: 700; color: #0F172A; text-transform: uppercase; letter-spacing: 0.5px;">How to Approve</h3>
    <ol style="margin: 0; padding-left: 20px; color: #475569; font-size: 14px; line-height: 1.7;">
      <li>Open <strong>Milestone Health</strong> on your device.</li>
      <li>Go to <strong>Settings</strong> &rarr; <strong>Family &amp; Household</strong>.</li>
      <li>Under <strong>Pending Approvals</strong>, tap <strong>Approve</strong> or <strong>Decline</strong>.</li>
    </ol>

    <!-- Footer -->
    <p style="margin: 28px 0 0 0; padding-top: 16px; border-top: 1px solid #E2E8F0; font-size: 12px; color: #94A3B8; line-height: 1.5;">
      Milestone Health Tracker &bull; Confidential Pediatric Surveillance<br/>
      This is an automated notification sent to the owner of ${escapeHtml(familyName)}.
    </p>
  </div>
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
      <div style="font-size:32px;font-weight:800;letter-spacing:8px;text-align:center;padding:16px;background:#F1F5F9;border-radius:12px;margin:0 0 16px;">${escapeHtml(code)}</div>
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
