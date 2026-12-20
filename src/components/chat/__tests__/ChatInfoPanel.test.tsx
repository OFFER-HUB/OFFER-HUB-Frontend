import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChatInfoPanel } from "@/components/chat/ChatInfoPanel";
import type { ChatUser } from "@/types/chat.types";

const USER = { id: "usr_1", name: "Ana López", avatar: "AL", title: "Designer", isOnline: true } as ChatUser;

describe("ChatInfoPanel", () => {
  it("hides the shared files without real ones", () => {
    const { rerender } = render(<ChatInfoPanel participant={USER} />);
    expect(screen.getByText("Ana López")).toBeInTheDocument();
    expect(screen.queryByText("Shared Files")).toBeNull();
    rerender(<ChatInfoPanel participant={USER} sharedFiles={[]} />);
    expect(screen.queryByText("Shared Files")).toBeNull();
  });
});
