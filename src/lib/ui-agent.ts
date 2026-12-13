"use client";

import { createAgent, registerTools } from "@ui-sdk/react/agent";

let agentInstance: ReturnType<typeof createAgent> | null = null;

export function getUiAgent() {
  if (!agentInstance) {
    agentInstance = createAgent({
      allow: (step) => {
        if (!step.confirm) return true;
        return typeof window !== "undefined"
          ? window.confirm(step.confirm)
          : false;
      },
    });
  }
  return agentInstance;
}

export function mountUiAgentBridge(): () => void {
  const agent = getUiAgent();
  return registerTools(agent, { allow: () => true });
}
