# 部署指南

## 构建项目

```bash
npm run build
```

构建后会在 `dist/` 目录生成所有必要文件。

## Nginx 部署

### 最简配置（推荐）

将应用部署在根路径：

```nginx
server {
    listen 80;
    server_name yourdomain.com;

    root /path/to/newlife/dist;
    index index.html;

    # 重要：确保 .js 文件正确的 MIME 类型
    location ~ \.js$ {
        add_header Content-Type application/javascript;
    }

    location ~ \.json$ {
        add_header Content-Type application/json;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 部署到子路径

如果需要部署到子路径（如 `/newlife/`），需要额外配置：

1. **修改代码**：编辑 `src/ui/main.ts`，设置 `baseUrl`：
   ```typescript
   const gameUI = new GameUI({
     gameConfigPath: 'configs/game.json',
     packPaths: [
       'event-packs/core/pack.json',
       'event-packs/modern-life/pack.json',
     ],
     baseUrl: '/newlife',  // 添加这一行
     storageKey: 'newlife_save_',
   });
   ```

2. **重新构建**：
   ```bash
   npm run build
   ```

3. **配置 Nginx**：
   ```nginx
   server {
       listen 80;
       server_name yourdomain.com;

       location /newlife/ {
           alias /path/to/newlife/dist/;  # 注意末尾的斜杠
           index index.html;

           location ~ \.js$ {
               add_header Content-Type application/javascript;
           }

           location ~ \.json$ {
               add_header Content-Type application/json;
           }

           try_files $uri $uri/ /newlife/index.html;
       }
   }
   ```

## 常见问题

### 1. 404 错误：找不到 .js 文件

**症状**：浏览器控制台显示类似 `GET /ui/GameUI.js 404` 的错误

**原因**：Nginx 没有正确设置 JavaScript 文件的 MIME 类型

**解决**：在 Nginx 配置中添加：
```nginx
location ~ \.js$ {
    add_header Content-Type application/javascript;
}
```

### 2. 403 错误：Forbidden

**症状**：浏览器控制台显示类似 `GET /application/ 403 (Forbidden)` 的错误

**原因**：这是一个已修复的问题。确保您使用的是最新版本的代码。

**解决**：
- 拉取最新代码（包含模块路径修复）
- 重新构建：`npm run build`
- 重新部署 `dist/` 目录

### 3. MIME 类型错误

**症状**：浏览器控制台显示 `Refused to execute script ... MIME type ('text/plain')`

**原因**：Nginx 返回了错误的 MIME 类型

**解决**：
1. 检查 Nginx mime.types 文件是否包含 `.js` 映射
2. 添加显式的 MIME 类型配置（见上方配置）
3. 重启 Nginx：`sudo nginx -s reload`

### 4. 静态资源缓存

**生产环境建议**：

```nginx
# JavaScript 文件 - 长期缓存（使用 hash/version 控制更新）
location ~ \.js$ {
    add_header Content-Type application/javascript;
    add_header Cache-Control "public, max-age=31536000, immutable";
}

# JSON 配置文件 - 短期缓存
location ~ \.json$ {
    add_header Content-Type application/json;
    add_header Cache-Control "public, max-age=3600";
}

# HTML - 禁用缓存
location = /index.html {
    add_header Cache-Control "no-cache, no-store, must-revalidate";
}

# CSS
location ~ \.css$ {
    add_header Content-Type text/css;
    add_header Cache-Control "public, max-age=31536000";
}
```

## 本地测试

在部署到 Nginx 之前，可以使用以下命令本地测试：

```bash
# 方法 1：使用 npm 脚本
npm run serve

# 方法 2：使用 http-server
npx http-server dist -p 8080

# 方法 3：使用 Python
cd dist && python -m http.server 8080
```

然后访问 `http://localhost:8080`

## 验证部署

成功部署后：

1. 打开浏览器开发者工具（F12）
2. 访问您的应用 URL
3. 检查 Console 标签页，应该看到：
   - `Game UI initialized successfully`
   - 没有 404 或 403 错误
   - 没有 MIME 类型警告

4. 检查 Network 标签页，确认：
   - 所有 `.js` 文件返回 `200 OK`
   - Content-Type 为 `application/javascript`
   - 所有 `.json` 文件返回 `200 OK`
   - Content-Type 为 `application/json`

## 更多配置示例

完整的 Nginx 配置示例（包括 HTTPS、gzip、安全头等）请参考项目根目录的 `nginx.conf.example` 文件。
