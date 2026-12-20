"use client";

import { useSyncExternalStore } from "react";

/** Shows the new order page. Off until every panel of it is ready. */
export const isOrderWorkspaceEnabled = process.env.NEXT_PUBLIC_ORDER_WORKSPACE === "true";

/** The e2e server runs both pages, so a test turns the new one on for itself with this localStorage key. */
export const E2E_ORDER_WORKSPACE_KEY = "e2e-order-workspace";

const subscribe = (): (() => void) => () => {};

function readFlag(): boolean {
  if (process.env.NEXT_PUBLIC_E2E !== "true") return isOrderWorkspaceEnabled;
  return isOrderWorkspaceEnabled || localStorage.getItem(E2E_ORDER_WORKSPACE_KEY) === "true";
}

export function useOrderWorkspaceFlag(): boolean {
  return useSyncExternalStore(subscribe, readFlag, () => isOrderWorkspaceEnabled);
}
