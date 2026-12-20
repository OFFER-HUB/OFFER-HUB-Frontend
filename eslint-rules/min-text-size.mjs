/**
 * No text below 12px: use text-caption, text-helper, text-body or text-title
 * from src/app/globals.css. Reports `text-[10px]`.
 */
const TOO_SMALL = /text-\[(?:[0-9]|1[01])(?:\.\d+)?px\]/;

/** @type {import("eslint").Rule.RuleModule} */
const rule = {
  meta: {
    type: "problem",
    docs: { description: "Disallow text smaller than 12px" },
    messages: {
      tooSmall:
        "Text below 12px is hard to read. Use text-caption for labels, text-helper for sentences, text-body for money rules.",
    },
    schema: [],
  },
  create(context) {
    function check(node, value) {
      if (TOO_SMALL.test(value)) context.report({ node, messageId: "tooSmall" });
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
