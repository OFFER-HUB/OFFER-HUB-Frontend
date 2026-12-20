import { afterEach, expect, it, vi } from "vitest";
import { getStepInfo } from "@/lib/escrow-signing-copy";
import type { SigningOperation } from "@/lib/signing/types";

afterEach(() => vi.unstubAllEnvs());

it("a missing key fails in development and is logged in production", () => {
  const unknown = "new-operation" as SigningOperation;
  expect(() => getStepInfo(unknown)).toThrow('No signing copy for "new-operation"');
  vi.stubEnv("NODE_ENV", "production");
  const log = vi.spyOn(console, "error").mockImplementation(() => {});
  expect(getStepInfo(unknown).stepName).toBe("Sign the transaction");
  expect(log).toHaveBeenCalled();
});
