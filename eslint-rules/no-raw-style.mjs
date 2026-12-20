/**
 * Shadows and colours come from the tokens in src/app/globals.css.
 * Reports raw ones in class strings: `shadow-[3px_3px_6px_#ccc]`, `text-[#111827]`.
 */
const RAW_SHADOW = /shadow-\[(?!var\()/;
// A hex inside a class (`bg-[#fff]`, `from-[0_#fff]`) or a whole value (`fill="#fff"`).
// "See issue #431" is not a colour.
const HEX = "#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})";
const RAW_HEX = new RegExp(`[[_,]${HEX}(?![0-9a-z])|^${HEX}$`, "i");

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  meta: {
    type: "problem",
    docs: { description: "Use shadow and colour tokens instead of raw values" },
    messages: {
      shadow: "Use shadow-raised, shadow-small or shadow-inset instead of a raw shadow.",
      hex: "Use a colour token from src/app/globals.css instead of a hex colour.",
    },
    schema: [],
  },
  create(context) {
    function check(node, value) {
      if (RAW_SHADOW.test(value)) context.report({ node, messageId: "shadow" });
      else if (RAW_HEX.test(value)) context.report({ node, messageId: "hex" });
    }
    return {
      Literal(node) {
        if (typeof node.value === "string") check(node, node.value);
      },
      TemplateElement(node) {
        check(node, node.value.raw);
      },
    };
  },
};

export default rule;
