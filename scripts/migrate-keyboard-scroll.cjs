/* global __dirname */
/**
 * Migration Script: migrate-keyboard-scroll.cjs
 *
 * Replaces KeyboardAvoidingView with plain View containers and simplifies
 * KeyboardScrollView props across all modal screens.
 *
 * Usage: node scripts/migrate-keyboard-scroll.cjs
 */
const fs = require("fs");
const path = require("path");

const srcDir = path.resolve(__dirname, "../src");

function transformFile(filePath) {
  let raw = fs.readFileSync(filePath, "utf8");
  let content = raw.replace(/\r\n/g, "\n");
  const original = content;

  if (!content.includes("KeyboardScrollView")) {
    return false;
  }

  // Simplify <KeyboardScrollView ...>
  // Replaces the verbose prop block with clean minimal props
  content = content.replace(
    /<KeyboardScrollView[\s\S]*?style=\{styles\.body\}[\s\S]*?contentContainerStyle=\{styles\.bodyContent\}[\s\S]*?>/g,
    `<KeyboardScrollView\n          style={styles.body}\n          contentContainerStyle={styles.bodyContent}\n          showsVerticalScrollIndicator={false}\n          extraHeight={0}\n        >`,
  );

  // For modals without contentContainerStyle (e.g. LogDoseModal)
  content = content.replace(
    /<KeyboardScrollView[\s\S]*?style=\{styles\.body\}[\s\S]*?>/g,
    (match) => {
      if (match.includes("contentContainerStyle")) return match;
      return `<KeyboardScrollView\n            style={styles.body}\n            showsVerticalScrollIndicator={false}\n            extraHeight={0}\n          >`;
    },
  );

  if (content !== original) {
    fs.writeFileSync(filePath, content, "utf8");
    return true;
  }
  return false;
}

function walkDir(dir) {
  const files = fs.readdirSync(dir, { withFileTypes: true });
  const results = [];
  for (const file of files) {
    const fullPath = path.join(dir, file.name);
    if (file.isDirectory()) {
      results.push(...walkDir(fullPath));
    } else if (file.name.endsWith(".tsx") || file.name.endsWith(".ts")) {
      results.push(fullPath);
    }
  }
  return results;
}

console.log("Cleaning up KeyboardScrollView props in:", srcDir);
const files = walkDir(srcDir);
let changedCount = 0;

for (const file of files) {
  if (transformFile(file)) {
    console.log("Cleaned:", path.relative(srcDir, file));
    changedCount++;
  }
}

console.log(`Done! ${changedCount} file(s) updated.`);
