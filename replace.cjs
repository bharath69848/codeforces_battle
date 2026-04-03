const fs = require('fs');
const path = require('path');

const replacements = [
  { regex: /#ff6b00/g, replacement: '#238636' }, // Orange -> Green
  { regex: /#e65c00/g, replacement: '#2ea043' }, // Orange hover -> Green hover
  { regex: /rgba\(255,107,0,1\)/g, replacement: 'rgba(35,134,54,1)' }, // Orange shadow -> Green shadow
  
  { regex: /#00f0ff/g, replacement: '#1f6feb' }, // Cyan -> Blue
  { regex: /#00d0dd/g, replacement: '#388bfd' }, // Cyan hover -> Blue hover
  { regex: /rgba\(0,240,255,1\)/g, replacement: 'rgba(31,111,235,1)' }, // Cyan shadow -> Blue shadow
  
  { regex: /bg-yellow-400/g, replacement: 'bg-[#21262d]' },
  { regex: /hover:bg-yellow-300/g, replacement: 'hover:bg-[#30363d]' },
  { regex: /text-yellow-400/g, replacement: 'text-[#2ea043]' },
  { regex: /text-yellow-300/g, replacement: 'text-[#8b949e]' },
  { regex: /text-yellow-200/g, replacement: 'text-[#8b949e]' },
  { regex: /bg-yellow-100/g, replacement: 'bg-[#010409]' },
  { regex: /focus:bg-yellow-200/g, replacement: 'focus:bg-[#0d1117]' },
  { regex: /bg-yellow-500/g, replacement: 'bg-[#2ea043]' },
  { regex: /text-yellow-500/g, replacement: 'text-[#2ea043]' },
  
  { regex: /bg-white/g, replacement: 'bg-[#161b22]' },
  { regex: /text-black/g, replacement: 'text-[#c9d1d9]' },
  { regex: /border-black/g, replacement: 'border-[#010409]' },
  { regex: /bg-black/g, replacement: 'bg-[#010409]' },
  { regex: /text-white/g, replacement: 'text-[#ffffff]' },
  { regex: /border-white/g, replacement: 'border-[#30363d]' },
  
  { regex: /bg-gray-100/g, replacement: 'bg-[#0d1117]' },
  { regex: /bg-gray-200/g, replacement: 'bg-[#21262d]' },
  { regex: /text-gray-600/g, replacement: 'text-[#8b949e]' },
  { regex: /text-gray-500/g, replacement: 'text-[#8b949e]' },
  { regex: /text-gray-400/g, replacement: 'text-[#6e7681]' },
  
  { regex: /#0f172a/g, replacement: '#0d1117' }, // App bg
  { regex: /#1e293b/g, replacement: '#21262d' }, // App grid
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
