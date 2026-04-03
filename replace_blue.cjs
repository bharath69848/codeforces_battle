const fs = require('fs');
const path = require('path');

const replacements = [
  { regex: /bg-\[\#1f6feb\]/g, replacement: 'bg-[#21262d]' },
  { regex: /hover:bg-\[\#388bfd\]/g, replacement: 'hover:bg-[#30363d]' },
  { regex: /text-\[\#1f6feb\]/g, replacement: 'text-[#c9d1d9]' },
  { regex: /selection:bg-\[\#1f6feb\]/g, replacement: 'selection:bg-[#30363d]' },
  { regex: /rgba\(31,111,235,1\)/g, replacement: 'rgba(48,54,61,1)' } // shadow color
];

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    file = path.join(dir, file);
    const stat = fs.statSync(file);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(file));
    } else if (file.endsWith('.tsx') || file.endsWith('.ts') || file.endsWith('.css')) {
      results.push(file);
    }
  });
  return results;
}

const files = walk('./src');
files.forEach(file => {
  let content = fs.readFileSync(file, 'utf8');
  let original = content;
  replacements.forEach(({ regex, replacement }) => {
    content = content.replace(regex, replacement);
  });
  if (content !== original) {
    fs.writeFileSync(file, content, 'utf8');
    console.log(`Updated ${file}`);
  }
});
