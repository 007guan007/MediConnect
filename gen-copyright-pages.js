// 在项目根目录新建 gen-copyright-pages.js，然后 node gen-copyright-pages.js
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname);
const LINES_PER_PAGE = 50;
const PREFIX = 'MediConnect医疗平台 源程序鉴别材料';

// 1) 后端文件顺序（按路径）
const backendFiles = [
  'backend/src/app.js',
  'backend/src/db.js',
  'backend/src/middleware/auth.js',
  'backend/src/routes/admin.js',
  'backend/src/routes/ai.js',
  'backend/src/routes/auth.js',
  'backend/src/routes/consultation.js',
  'backend/src/routes/doctor.js',
  'backend/src/routes/health.js',
  'backend/src/routes/medicine.js',
  'backend/src/routes/patient.js',
  'backend/src/routes/prescription.js',
  'backend/src/routes/upload.js',
];

// 2) 前端：递归收集 mediconnect/src 下 .js .jsx .css，再按路径排序
function listFrontend(dir, base = '') {
  const names = fs.readdirSync(path.join(ROOT, dir));
  let files = [];
  for (const name of names.sort()) {
    const rel = base ? `${base}/${name}` : name;
    const full = path.join(ROOT, dir, name);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      files = files.concat(listFrontend(path.join(dir, name), rel));
    } else if (/\.(js|jsx|css)$/.test(name)) {
      files.push(path.join(dir, rel));
    }
  }
  return files;
}
const frontendFiles = listFrontend('mediconnect/src');

// 3) 按顺序读入并合并为一行数组（每个元素一行）
const allLines = [];
function appendFile(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) return;
  allLines.push(''); 
  allLines.push('// ========== ' + relPath.replace(/\\/g, '/') + ' ==========');
  const content = fs.readFileSync(full, 'utf8');
  allLines.push(...content.split(/\r?\n/));
}
backendFiles.forEach(appendFile);
frontendFiles.forEach(appendFile);

// 4) 分页：每页 LINES_PER_PAGE 行
const pages = [];
for (let i = 0; i < allLines.length; i += LINES_PER_PAGE) {
  pages.push(allLines.slice(i, i + LINES_PER_PAGE));
}
const totalPages = pages.length;

// 5) 前30页、后30页（每页带页眉）
function formatPage(pageLines, pageNum) {
  const header = `${PREFIX} 第${pageNum}页`;
  return [header, ''].concat(pageLines).join('\n');
}
const first30 = pages.slice(0, 30).map((p, i) => formatPage(p, i + 1)).join('\n\n');
const last30  = pages.slice(-30).map((p, i) => formatPage(p, totalPages - 29 + i)).join('\n\n');

fs.writeFileSync(path.join(ROOT, 'copyright_first30.txt'), first30, 'utf8');
fs.writeFileSync(path.join(ROOT, 'copyright_last30.txt'), last30, 'utf8');
fs.writeFileSync(path.join(ROOT, 'copyright_all_merged.txt'), allLines.join('\n'), 'utf8');
console.log('Total lines:', allLines.length, 'Total pages:', totalPages);
console.log('Generated: copyright_first30.txt, copyright_last30.txt');