#!/usr/bin/env node
/**
 * fstruct — Folder Structure CLI (global)
 *
 * Install once, use everywhere:
 *   npm install -g .        (run inside the folder containing this file)
 *
 * Usage:
 *   fstruct                         scan current directory
 *   fstruct ./src                   scan a specific subfolder
 *   fstruct /abs/path               scan an absolute path
 *   fstruct --depth 3               limit recursion depth
 *   fstruct --hidden                show hidden files/folders (dotfiles)
 *   fstruct --no-save               don't write folder-structure.txt
 *   fstruct --help                  show this help
 */

const fs   = require("fs");
const path = require("path");

// ── DEFAULTS ──────────────────────────────────────────────────────────────────
const IGNORE = new Set([
  "node_modules", ".git", ".DS_Store", "dist", "build",
  ".next", "__pycache__", ".venv", "venv", ".idea", ".vscode", "coverage",
]);

// ── PARSE CLI ARGS ────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
let ROOT_DIR    = ".";
let MAX_DEPTH   = 10;
let SHOW_HIDDEN = false;
let SAVE        = false;

for (let i = 0; i < args.length; i++) {
  if (args[i] === "--depth" && args[i + 1]) {
    MAX_DEPTH = parseInt(args[++i], 10);
  } else if (args[i] === "--hidden") {
    SHOW_HIDDEN = true;
  } else if (args[i] === "--save") {
    SAVE = false;
  } else if (args[i] === "--help") {
    console.log(`
Usage: fstruct [path] [options]

  path            Directory to scan (default: current directory)

Options:
  --depth <n>     Max recursion depth (default: 10)
  --hidden        Show hidden files and folders (dotfiles)
  --no-save       Don't write folder-structure.txt
  --help          Show this help message

Examples:
  fstruct
  fstruct ./src
  fstruct /home/user/project --depth 3 --no-save
  fstruct --hidden
`);
    process.exit(0);
  } else if (!args[i].startsWith("--")) {
    ROOT_DIR = args[i];
  }
}

// ── TREE BUILDER ──────────────────────────────────────────────────────────────
function getStructure(dir, prefix = "", depth = 0) {
  if (depth > MAX_DEPTH) return "";

  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return `${prefix}[permission denied]\n`;
  }

  entries = entries.filter((e) => {
    if (!SHOW_HIDDEN && e.name.startsWith(".")) return false;
    if (IGNORE.has(e.name)) return false;
    return true;
  });

  // Directories first, then files — both alphabetical
  entries.sort((a, b) => {
    if (a.isDirectory() !== b.isDirectory()) return a.isDirectory() ? -1 : 1;
    return a.name.localeCompare(b.name);
  });

  let output = "";
  entries.forEach((entry, i) => {
    const isLast      = i === entries.length - 1;
    const connector   = isLast ? "└── " : "├── ";
    const childPrefix = prefix + (isLast ? "    " : "│   ");

    if (entry.isDirectory()) {
      output += `${prefix}${connector}📁 ${entry.name}/\n`;
      output += getStructure(path.join(dir, entry.name), childPrefix, depth + 1);
    } else {
      output += `${prefix}${connector}📄 ${entry.name}\n`;
    }
  });

  return output;
}

// ── MAIN ──────────────────────────────────────────────────────────────────────
const absRoot  = path.resolve(ROOT_DIR);
const rootName = path.basename(absRoot);
const result   = `📂 ${rootName}/\n` + getStructure(absRoot);

console.log(result);

if (SAVE) {
  const outFile = path.join(process.cwd(), "folder-structure.txt");
  fs.writeFileSync(outFile, result, "utf8");
  console.log(`✅ Saved to ${outFile}`);
}