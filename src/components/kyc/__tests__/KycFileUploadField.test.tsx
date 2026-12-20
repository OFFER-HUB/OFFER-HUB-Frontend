import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { KycFileUploadField } from "@/components/kyc/KycFileUploadField";

vi.mock("@/stores/auth-store", () => ({
  useAuthStore: (selector: (s: { token: string | null }) => unknown) => selector({ token: "jwt" }),
}));

const fetchMock = vi.fn();
const onChange = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubGlobal("fetch", fetchMock);
  URL.createObjectURL = vi.fn(() => "blob:local");
  URL.revokeObjectURL = vi.fn();
});

function pick(file: File) {
  fireEvent.change(document.querySelector("input[type=file]") as HTMLInputElement, { target: { files: [file] } });
}
const image = () => new File(["x"], "selfie.jpg", { type: "image/jpeg" });

describe("KycFileUploadField", () => {
  it("uploads to the private endpoint with its kind, previews the local file only meanwhile, and keeps the file id", async () => {
    let answer: (value: unknown) => void = () => undefined;
    fetchMock.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { container } = render(<KycFileUploadField label="Selfie" kind="selfie" value="" onChange={onChange} />);

    pick(image());
    await waitFor(() => expect(container.querySelector("img")?.getAttribute("src")).toBe("blob:local"));
    answer({ ok: true, json: async () => ({ data: { fileId: "kyc/usr_1/s1", kind: "selfie" } }) });

    await waitFor(() => expect(onChange).toHaveBeenCalledWith("kyc/usr_1/s1"));
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/users\/me\/kyc\/documents$/);
    expect((init.body as FormData).get("kind")).toBe("selfie");
    await waitFor(() => expect(container.querySelector("img")).toBeNull());
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:local");
  });

  it("refuses other types and files over 10 MB without uploading", () => {
    render(<KycFileUploadField label="Selfie" kind="selfie" value="" onChange={onChange} />);
    pick(new File(["x"], "a.gif", { type: "image/gif" }));
    expect(screen.getByText(/JPEG, PNG, WebP or PDF/)).toBeInTheDocument();

    const big = image();
    Object.defineProperty(big, "size", { value: 10 * 1024 * 1024 + 1 });
    pick(big);
    expect(screen.getByText(/10 MB or smaller/)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("shows a document already on file", () => {
    render(<KycFileUploadField label="Selfie" kind="selfie" value="" onFile onChange={onChange} />);
    expect(screen.getByText("On file")).toBeInTheDocument();
    expect(screen.getByText("Replace")).toBeInTheDocument();
  });

  it("shows the API's message when the upload fails", async () => {
    fetchMock.mockResolvedValue({ ok: false, status: 503, json: async () => ({ error: { code: "STORAGE_UNAVAILABLE", message: "Storage is unavailable" } }) });
    render(<KycFileUploadField label="Selfie" kind="selfie" value="" onChange={onChange} />);
    pick(image());
    expect(await screen.findByText("Storage is unavailable")).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});
