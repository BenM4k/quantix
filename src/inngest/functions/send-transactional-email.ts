import { inngest } from "@/lib/inngest";
import { resend } from "@/services/resend/client";
import { logger } from "@/lib/logger";

export interface TransactionalEmailEventData {
  kind: "verification" | "password_reset" | "invitation";
  from: string;
  to: string;
  subject: string;
  text?: string;
  html: string;
}

export const sendTransactionalEmail = inngest.createFunction(
  {
    id: "send-transactional-email",
    triggers: [{ event: "auth/email.send" }],
  },
  async ({ event, step }) => {
    const data = event.data as TransactionalEmailEventData;

    await step.run("deliver-transactional-email", async () => {
      if (!resend) {
        logger.warn("RESEND_API_KEY not configured; skipping email send", {
          kind: data.kind,
          to: data.to,
        });
        return { dryRun: true };
      }

      const { error } = await resend.emails.send({
        from: data.from,
        to: data.to,
        subject: data.subject,
        text: data.text,
        html: data.html,
      });

      if (error) {
        throw new Error(`Failed to send ${data.kind} email: ${error.message}`);
      }

      return { sent: true };
    });
  },
);
