/**
 * 构建脚本
 * 编译 TypeScript 并复制所有必要的资源到 dist 目录
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  red: '\x1b[31m',
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

// 递归创建目录
function mkdirRecursive(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

// 递归复制目录
function copyDir(src, dest) {
  mkdirRecursive(dest);
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
      log(`  复制: ${srcPath} -> ${destPath}`, 'blue');
    }
  }
}

// 复制单个文件
function copyFile(src, dest) {
  const destDir = path.dirname(dest);
  mkdirRecursive(destDir);
  fs.copyFileSync(src, dest);
  log(`  复制: ${src} -> ${dest}`, 'blue');
}

// 主构建流程
async function build() {
  try {
    log('\n🚀 开始构建...', 'green');

    // 1. 清理 dist 目录
    log('\n📦 清理 dist 目录...', 'yellow');
    if (fs.existsSync('dist')) {
      fs.rmSync('dist', { recursive: true, force: true });
      log('  已清理 dist 目录', 'blue');
    }

    // 2. 编译 TypeScript
    log('\n🔨 编译 TypeScript...', 'yellow');
    execSync('tsc', { stdio: 'inherit' });
    log('  TypeScript 编译完成', 'blue');

    // 3. 复制 public 目录（HTML, CSS 等）
    log('\n📄 复制前端资源...', 'yellow');
    copyFile('public/index.html', 'dist/index.html');
    copyFile('public/styles.css', 'dist/styles.css');

    // 4. 复制配置文件
    log('\n⚙️  复制配置文件...', 'yellow');
    copyFile('src/configs/game.json', 'dist/configs/game.json');

    // 5. 复制事件包
    log('\n📚 复制事件包...', 'yellow');
    copyDir('src/event-packs/core', 'dist/event-packs/core');
    copyDir('src/event-packs/modern-life', 'dist/event-packs/modern-life');

    // 6. 创建 package.json（用于发布）
    log('\n📝 创建 package.json...', 'yellow');
    const packageJson = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    const distPackageJson = {
      name: packageJson.name,
      version: packageJson.version,
      description: packageJson.description,
      main: 'index.js',
      types: 'index.d.ts',
      keywords: packageJson.keywords,
      author: packageJson.author,
      license: packageJson.license,
      dependencies: packageJson.dependencies,
    };
    fs.writeFileSync('dist/package.json', JSON.stringify(distPackageJson, null, 2));
    log('  package.json 已创建', 'blue');

    // 7. 复制 README（如果存在）
    if (fs.existsSync('README.md')) {
      copyFile('README.md', 'dist/README.md');
    }

    log('\n✅ 构建完成！', 'green');
    log('\n📂 dist 目录结构:', 'yellow');
    log('  dist/');
    log('    ├── index.html         (主页面)');
    log('    ├── styles.css         (样式表)');
    log('    ├── ui/                (编译后的 UI 代码)');
    log('    │   ├── main.js');
    log('    │   └── ...');
    log('    ├── configs/           (游戏配置)');
    log('    │   └── game.json');
    log('    ├── event-packs/       (事件包)');
    log('    │   ├── core/');
    log('    │   └── modern-life/');
    log('    └── ...');
    log('\n💡 运行: npx http-server dist -p 8080', 'green');
  } catch (error) {
    log(`\n❌ 构建失败: ${error.message}`, 'red');
    process.exit(1);
  }
}

// 执行构建
build();
