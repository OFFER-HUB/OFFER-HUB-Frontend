import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useOfferAttachments } from "@/hooks/useOfferAttachments";
import type { OfferAttachment } from "@/lib/api/offers";

vi.mock("@/lib/api/offers", () => ({
  uploadAttachment: vi.fn().mockResolvedValue({ id: "att_uploaded" }),
  deleteAttachment: vi.fn().mockResolvedValue(undefined),
}));

import { uploadAttachment, deleteAttachment } from "@/lib/api/offers";

const uploadAttachmentMock = uploadAttachment as unknown as ReturnType<typeof vi.fn>;
const deleteAttachmentMock = deleteAttachment as unknown as ReturnType<typeof vi.fn>;

function file(name: string, type: string, _size = 1024): File {
  return new File(["content"], name, { type, lastModified: 1 }) as unknown as File;
}

describe("useOfferAttachments", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    let counter = 0;
    URL.createObjectURL = vi.fn(() => `blob:mock-${++counter}`);
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("adds validated attachments with object-url previews in create mode", () => {
    const { result } = renderHook(() =>
      useOfferAttachments({ token: "tok", existingAttachments: [] })
    );

    act(() => {
      result.current.handleUpload([file("brief.pdf", "application/pdf")]);
    });

    expect(result.current.attachments).toHaveLength(1);
    expect(result.current.attachments[0].file.name).toBe("brief.pdf");
    expect(result.current.attachments[0].type).toBe("document");
    // Only image attachments get an object-url preview.
    expect(result.current.attachments[0].preview).toBeUndefined();
    expect(result.current.totalAttachments).toBe(1);
    expect(result.current.canAddMoreFiles).toBe(true);
    expect(result.current.hasImage).toBe(false);
  });

  it("marks image attachments and enforces the max limit", () => {
    const { result } = renderHook(() =>
      useOfferAttachments({ token: "tok", existingAttachments: [] })
    );

    act(() => {
      result.current.handleUpload([file("pic.png", "image/png")]);
    });

    expect(result.current.hasImage).toBe(true);

    act(() => {
      result.current.handleUpload(
        Array.from({ length: 5 }).map((_, i) => file(`f${i}.jpg`, "image/jpeg"))
      );
    });

    // Over the 5 attachment limit → error, nothing added beyond the first.
    expect(result.current.attachmentError).toBe("Maximum 5 attachments allowed");
    expect(result.current.attachments).toHaveLength(1);
  });

  it("removes an attachment and revokes its object url", () => {
    const revokeSpy = vi.spyOn(URL, "revokeObjectURL");
    const { result } = renderHook(() =>
      useOfferAttachments({ token: "tok", existingAttachments: [] })
    );

    act(() => {
      result.current.handleUpload([file("pic.png", "image/png")]);
    });
    const id = result.current.attachments[0].id;

    act(() => {
      result.current.removeAttachment(id);
    });

    expect(result.current.attachments).toHaveLength(0);
    expect(revokeSpy).toHaveBeenCalledWith(expect.any(String));
  });

  it("edit mode reports existing attachments and deletes them via the API", async () => {
    const existing: OfferAttachment[] = [
      { id: "att_1", offerId: "off_1", filename: "brief.pdf", mimeType: "application/pdf", size: 1024, url: "/files/brief.pdf", createdAt: "2026-01-01T00:00:00.000Z" },
    ];
    const { result } = renderHook(() =>
      useOfferAttachments({ offerId: "off_1", token: "tok", existingAttachments: existing })
    );

    expect(result.current.totalAttachments).toBe(1);
    expect(result.current.hasImage).toBe(false);

    await act(async () => {
      await result.current.deleteExistingAttachment("att_1");
    });

    expect(deleteAttachmentMock).toHaveBeenCalledWith("tok", "att_1");
    expect(result.current.existingAttachments).toHaveLength(0);
    expect(result.current.totalAttachments).toBe(0);
  });

  it("uploads all pending attachments and returns per-file errors", async () => {
    uploadAttachmentMock
      .mockResolvedValueOnce({ id: "att_ok" })
      .mockRejectedValueOnce(new Error("boom"));
    const { result } = renderHook(() =>
      useOfferAttachments({ offerId: "off_1", token: "tok", existingAttachments: [] })
    );

    act(() => {
      result.current.handleUpload([
        file("ok.png", "image/png"),
        file("bad.pdf", "application/pdf"),
      ]);
    });

    const errors = await act(async () => {
      return await result.current.uploadNewAttachments();
    });

    expect(uploadAttachmentMock).toHaveBeenCalledTimes(2);
    expect(errors).toHaveLength(1);
    expect(errors[0]).toContain("bad.pdf");
  });
});
