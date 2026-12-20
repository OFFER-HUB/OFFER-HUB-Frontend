import { createJSONStorage, persist } from "zustand/middleware";

import { ICON_PATHS } from "@/components/ui/Icon";
import { create } from "zustand";

export type UserMode = "freelancer" | "client";

interface ModeState {
  mode: UserMode;
  setMode: (mode: UserMode) => void;
  toggleMode: () => void;
}

export const useModeStore = create<ModeState>()(
  persist(
    (set, get) => ({
      mode: "freelancer",
      setMode: (mode) => set({ mode }),
      toggleMode: () =>
        set({ mode: get().mode === "freelancer" ? "client" : "freelancer" }),
    }),
    {
      name: "mode-storage",
      storage: createJSONStorage(() => localStorage),
    }
  )
);

export interface NavigationItem {
  href: string;
  label: string;
  icon: string;
  /** The mode's main action: a button above the list, not a list entry. */
  primary?: boolean;
}

// Entries after "Profile" move into other sections with the final navigation (#670)
const FREELANCER_NAV_ITEMS: NavigationItem[] = [
  { href: "/app/freelancer/services/new", label: "New service", icon: ICON_PATHS.plus, primary: true },
  { href: "/app/freelancer/dashboard", label: "Home", icon: ICON_PATHS.home },
  { href: "/marketplace/offers", label: "Find work", icon: ICON_PATHS.search },
  { href: "/app/orders", label: "Orders", icon: ICON_PATHS.shoppingCart },
  { href: "/app/freelancer/services", label: "My services", icon: ICON_PATHS.briefcase },
  { href: "/app/freelancer/applications", label: "Proposals", icon: ICON_PATHS.document },
  { href: "/app/messages", label: "Messages", icon: ICON_PATHS.chat },
  { href: "/app/wallet", label: "Wallet", icon: ICON_PATHS.creditCard },
  { href: "/app/profile", label: "Profile", icon: ICON_PATHS.user },
  { href: "/app/analytics/earnings", label: "Earnings", icon: ICON_PATHS.chartBar },
  { href: "/app/freelancer/disputes", label: "Disputes", icon: ICON_PATHS.flag },
  { href: "/app/favorites", label: "Favorites", icon: ICON_PATHS.heart },
  { href: "/app/freelancer/portfolio", label: "Portfolio", icon: ICON_PATHS.image },
];

const CLIENT_NAV_ITEMS: NavigationItem[] = [
  { href: "/app/client/offers/new", label: "Post a job", icon: ICON_PATHS.plus, primary: true },
  { href: "/app/client/dashboard", label: "Home", icon: ICON_PATHS.home },
  { href: "/marketplace/services", label: "Find talent", icon: ICON_PATHS.search },
  { href: "/app/orders", label: "Orders", icon: ICON_PATHS.shoppingCart },
  { href: "/app/client/offers", label: "My jobs", icon: ICON_PATHS.briefcase },
  { href: "/app/messages", label: "Messages", icon: ICON_PATHS.chat },
  { href: "/app/wallet", label: "Wallet", icon: ICON_PATHS.creditCard },
  { href: "/app/profile", label: "Profile", icon: ICON_PATHS.user },
  { href: "/app/client/purchases", label: "Services you hired", icon: ICON_PATHS.currency },
  { href: "/app/disputes", label: "Disputes", icon: ICON_PATHS.flag },
  { href: "/app/favorites", label: "Favorites", icon: ICON_PATHS.heart },
];

export function getNavigationItems(mode: UserMode): NavigationItem[] {
  return mode === "client" ? CLIENT_NAV_ITEMS : FREELANCER_NAV_ITEMS;
}
