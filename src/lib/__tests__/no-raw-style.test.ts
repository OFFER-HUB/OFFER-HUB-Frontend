import { RuleTester } from "eslint";
import { describe, it } from "vitest";
import rule from "../../../eslint-rules/no-raw-style.mjs";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
});

tester.run("no-raw-style", rule, {
  valid: [
    `<div className="bg-surface shadow-raised" />`,
    `<div className="shadow-[var(--shadow-small)]" />`,
    "const label = `#${order.id.slice(-8)}`;",
    `const text = "See issue #431";`,
    `<a href="#faded">Link</a>`,
  ],
  invalid: [
    { code: `<div className="shadow-[3px_3px_8px_#cbd5e1]" />`, errors: [{ messageId: "shadow" }] },
    { code: `cn("active:shadow-[inset_2px_2px_4px_rgba(0,0,0,0.1)]");`, errors: [{ messageId: "shadow" }] },
    { code: `<h1 className="text-[#111827]" />`, errors: [{ messageId: "hex" }] },
    { code: `<h1 className={cn("p-2", "bg-[#fff]")} />`, errors: [{ messageId: "hex" }] },
    { code: `<path fill="#149a9b" />`, errors: [{ messageId: "hex" }] },
    { code: "<div className={`p-2 text-[#111827] ${extra}`} />", errors: [{ messageId: "hex" }] },
  ],
});
