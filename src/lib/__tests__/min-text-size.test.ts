import { RuleTester } from "eslint";
import { describe, it } from "vitest";
import rule from "../../../eslint-rules/min-text-size.mjs";

RuleTester.describe = describe;
RuleTester.it = it;

const tester = new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
});

const errors = [{ messageId: "tooSmall" }];

tester.run("min-text-size", rule, {
  valid: [
    `<p className="text-caption" />`,
    `<p className="text-[12px]" />`,
    `<p className="text-[110px]" />`,
    `<p className="max-w-[10px]" />`,
  ],
  invalid: [
    { code: `<p className="text-[10px]" />`, errors },
    { code: `<p className="text-[9px] font-bold" />`, errors },
    { code: `cn("p-2", "sm:text-[11px]");`, errors },
    { code: "<p className={`text-[11.5px] ${extra}`} />", errors },
  ],
});
