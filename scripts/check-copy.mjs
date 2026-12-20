// Fails when user-facing text uses a word the glossary forbids.
// The words live in docs/standards/glossary.md (section 7); do not add them here.
//
//   node scripts/check-copy.mjs [folder]     defaults to src
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// Tests, seed data and the admin screens may keep the API's words.
const SKIPPED = [
  /(^|\/)__tests__\//,
  /\.(test|spec)\.tsx?$/,
  /(^|\/)src\/data\//,
  /(^|\/)src\/(app|components)\/admin\//,
  /(^|\/)src\/types\/admin\.types\.ts$/,
];

// JSX attributes whose value the user never reads.
const CODE_ATTRIBUTES = new Set(["className", "href", "src", "id", "htmlFor", "name", "type", "key", "data-tour"]);

export function readForbiddenWords() {
  const glossary = readFileSync(path.join(ROOT, "docs/standards/glossary.md"), "utf8");
  const block = glossary.match(/```json\n([\s\S]*?)```/);
  if (!block) throw new Error("docs/standards/glossary.md has no json block of forbidden words");
  return JSON.parse(block[1]);
}

function isCode(node) {
  const { parent } = node;
  if (ts.isImportDeclaration(parent) || ts.isExportDeclaration(parent)) return true;
  if (ts.isLiteralTypeNode(parent) || ts.isElementAccessExpression(parent)) return true;
  if (ts.isBinaryExpression(parent) && /^[!=]==?$/.test(parent.operatorToken.getText())) return true;
  if (ts.isPropertyAssignment(parent)) {
    // A key, or structured data for search engines ("@type": "Offer")
    return parent.name === node || parent.name.getText().startsWith('"@');
  }
  for (let up = parent; up; up = up.parent) {
    if (ts.isJsxAttribute(up)) return CODE_ATTRIBUTES.has(up.name.getText());
    if (ts.isCallExpression(up) && up.expression.getText().startsWith("console.")) return true;
    if (ts.isBlock(up)) return false;
  }
  return false;
}

/** Every piece of text in a file that a user could read, with its position. */
export function collectText(file) {
  const source = ts.createSourceFile(file, readFileSync(file, "utf8"), ts.ScriptTarget.Latest, true);
  const found = [];
  const visit = (node) => {
    const isText =
      ts.isJsxText(node) ||
      ts.isStringLiteral(node) ||
      ts.isNoSubstitutionTemplateLiteral(node) ||
      ts.isTemplateHead(node) ||
      ts.isTemplateMiddle(node) ||
      ts.isTemplateTail(node);
    if (isText && !isCode(node)) {
      found.push({ start: node.getStart(source, false), text: node.getText(source), source });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

export function listFiles(folder) {
  return readdirSync(folder, { recursive: true })
    .map((name) => path.join(folder, name))
    .filter((file) => /\.tsx?$/.test(file) && !SKIPPED.some((skip) => skip.test(file.replaceAll("\\", "/"))))
    .sort();
}

const blank = (match) => " ".repeat(match.length);

export function checkCopy(folder, words = readForbiddenWords()) {
  const findings = [];
  for (const file of listFiles(folder)) {
    for (const { start, text, source } of collectText(file)) {
      let rest = text;
      for (const { word, use, except } of words) {
        // Allowed phrases are blanked out, so positions stay the same
        const candidate = except.reduce((acc, phrase) => acc.replaceAll(phrase, blank), rest);
        const pattern = new RegExp(`\\b${word}s?\\b`, "g");
        for (const match of candidate.matchAll(pattern)) {
          const { line } = source.getLineAndCharacterOfPosition(start + match.index);
          findings.push({ file, line: line + 1, word: match[0], use });
        }
        // "Job Offer" is one finding, not also an "Offer"
        rest = candidate.replace(pattern, blank);
      }
    }
  }
  return findings;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const findings = checkCopy(path.resolve(process.argv[2] ?? path.join(ROOT, "src")));
  for (const { file, line, word, use } of findings) {
    console.log(`${path.relative(process.cwd(), file)}:${line} "${word}" → use "${use}"`);
  }
  if (findings.length > 0) {
    console.error(`\n${findings.length} forbidden word(s). See docs/standards/glossary.md.`);
    process.exit(1);
  }
}
