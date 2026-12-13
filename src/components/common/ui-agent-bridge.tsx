"use client";

import { useEffect } from "react";
import { mountUiAgentBridge } from "@/lib/ui-agent";

export function UiAgentBridge() {
  useEffect(() => mountUiAgentBridge(), []);
  return null;
}
