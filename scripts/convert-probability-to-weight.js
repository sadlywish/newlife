/**
 * 转换脚本：将所有事件配置中的 probability 字段改为 weight
 */

const fs = require('fs');
const path = require('path');

function convertFile(filePath) {
  console.log(`处理文件: ${filePath}`);

  const content = fs.readFileSync(filePath, 'utf8');

  // 替换 "probability" 为 "weight"
  const converted = content
    .replace(/"probability":/g, '"weight":')
    .replace(/'probability':/g, "'weight':");

  if (content !== converted) {
    fs.writeFileSync(filePath, converted, 'utf8');
    console.log(`  ✓ 已更新`);
    return true;
  } else {
    console.log(`  - 无需更新`);
    return false;
  }
}

function processDirectory(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  let updatedCount = 0;

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);

    if (entry.isDirectory()) {
      updatedCount += processDirectory(fullPath);
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      if (convertFile(fullPath)) {
        updatedCount++;
      }
    }
  }

  return updatedCount;
}

console.log('=== 转换 probability 为 weight ===\n');

const eventPacksDir = path.join(__dirname, '..', 'src', 'event-packs');
const updatedFiles = processDirectory(eventPacksDir);

console.log(`\n=== 完成 ===`);
console.log(`总共更新了 ${updatedFiles} 个文件`);
