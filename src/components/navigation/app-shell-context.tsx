"use client";

import * as React from "react";

interface AppShellContextValue {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
  collapsed: boolean;
  toggleCollapsed: () => void;
}

const AppShellContext = React.createContext<AppShellContextValue>({
  mobileOpen: false,
  setMobileOpen: () => {},
  collapsed: false,
  toggleCollapsed: () => {},
});

export function AppShellProvider({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [collapsed, setCollapsed] = React.useState(false);

  const toggleCollapsed = () => {
    setCollapsed((prev) => !prev);
  };

  return (
    <AppShellContext.Provider
      value={{ mobileOpen, setMobileOpen, collapsed, toggleCollapsed }}
    >
      {children}
    </AppShellContext.Provider>
  );
}

export function useAppShell(): AppShellContextValue {
  return React.useContext(AppShellContext);
}
