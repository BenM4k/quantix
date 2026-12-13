import * as React from "react";
import {
  invitationEmailStyles as styles,
  renderInvitationEmailHtml,
  type InvitationEmailTemplateProps,
} from "./invitation-email-styles";

export { renderInvitationEmailHtml, type InvitationEmailTemplateProps };

export function InvitationEmailTemplate({
  invitedByName,
  invitedByEmail,
  companyName,
  role,
  inviteLink,
}: InvitationEmailTemplateProps) {
  return (
    <div style={styles.outer}>
      <div style={styles.card}>
        <div style={styles.header}>
          <div style={styles.logoBadge}>Q</div>
          <h1 style={styles.brandTitle}>Quantix ERP</h1>
        </div>

        <h2 style={styles.title}>You&apos;ve been invited to join {companyName}</h2>

        <p style={styles.body}>
          <strong style={{ color: "#e2e8f0" }}>{invitedByName}</strong> (
          <span style={{ color: "#cbd5e1" }}>{invitedByEmail}</span>) has
          invited you to join the team at{" "}
          <strong style={{ color: "#e2e8f0" }}>{companyName}</strong> as a{" "}
          <span style={styles.rolePill}>{role}</span>.
        </p>

        <div style={styles.ctaWrap}>
          <a
            href={inviteLink}
            target="_blank"
            rel="noopener noreferrer"
            style={styles.ctaButton}
          >
            Accept Invitation
          </a>
        </div>

        <div style={styles.altLinkBox}>
          <p style={{ margin: "0 0 8px 0" }}>
            Or copy and paste this URL into your browser:
          </p>
          <p style={styles.altLinkUrl}>{inviteLink}</p>
        </div>

        <p style={styles.securityNotice}>
          This invitation link will expire in 7 days. If you were not expecting
          this invitation, you can safely ignore this email.
        </p>
      </div>

      <div style={styles.footer}>
        © {new Date().getFullYear()} Quantix ERP. All rights reserved.
      </div>
    </div>
  );
}
