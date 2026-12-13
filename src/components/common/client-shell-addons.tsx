"use client";

import dynamic from "next/dynamic";

const UiAgentBridge = dynamic(
  () =>
    import("@/components/common/ui-agent-bridge").then(
      (m) => m.UiAgentBridge,
    ),
  { ssr: false },
);

export function ClientShellAddons() {
  return <UiAgentBridge />;
}
