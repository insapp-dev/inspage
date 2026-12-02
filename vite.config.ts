import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/** 开发预览专用：把编辑器导出的 JSON 直接写入项目根目录，作为暂存区 */
function stagingJsonPlugin() {
  const fileName = 'inspage-staging.json';
  const filePath = path.resolve(process.cwd(), fileName);
  return {
    name: 'inspage-staging-json',
    configureServer(server: { middlewares: { use: (route: string, handler: any) => void } }) {
      server.middlewares.use('/api/staging-json', (req: any, res: any, next: () => void) => {
        if (req.method !== 'POST') return next();
        let body = '';
        req.on('data', (chunk: Buffer | string) => { body += String(chunk); });
        req.on('end', async () => {
          try {
            const payload = JSON.parse(body || '{}');
            await writeFile(filePath, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
            console.log('[inspage] staging json written to', filePath);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: true, file: fileName }));
          } catch (error) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ ok: false, error: error instanceof Error ? error.message : String(error) }));
          }
        });
        req.on('error', (error: Error) => {
          res.statusCode = 500;
          res.end(JSON.stringify({ ok: false, error: error.message }));
        });
      });
    },
  };
}

/**
 * 开发预览专用的图片上传 mock：把上传的文件写到项目根目录 inspage-uploads/ 并返回 URL。
 * 仅用于本地验证编辑器上传交互；正式上传服务由网站程序实现，不进 npm 包。
 */
function devUploadMock() {
  return {
    name: 'inspage-dev-upload',
    configureServer(server: { middlewares: { use: (route: string, handler: any) => void } }) {
      server.middlewares.use('/api/upload', (req: any, res: any, next: () => void) => {
        if (req.method !== 'POST') return next();
        const chunks: Buffer[] = [];
        req.on('data', (c: Buffer | string) => chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c)));
        req.on('end', async () => {
          try {
            const buf = Buffer.concat(chunks);
            const head = buf.toString('latin1');
            const start = head.indexOf('\r\n\r\n');
            const end = start < 0 ? -1 : head.indexOf('\r\n--', start + 4);
            if (start < 0 || end < 0) throw new Error('无法解析上传内容');
            const ext = head.match(/Content-Type:\s*image\/(\w+)/i)?.[1]?.replace('jpeg', 'jpg') ?? 'png';
            const name = `upload-${Date.now()}.${ext}`;
            const dir = path.resolve(process.cwd(), 'inspage-uploads');
            await mkdir(dir, { recursive: true });
            await writeFile(path.join(dir, name), buf.subarray(start + 4, end));
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ url: `/inspage-uploads/${name}` }));
          } catch (error) {
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(JSON.stringify({ url: '', error: error instanceof Error ? error.message : String(error) }));
          }
        });
      });
    },
  };
}

// 开发预览服务：固定 3000（由用户 VSCode 共）
export default defineConfig({
  plugins: [react(), stagingJsonPlugin(), devUploadMock()],
  server: {
    port: 3000,
    strictPort: true,
    host: 'localhost',
  },
  preview: {
    port: 3000,
    strictPort: true,
    host: 'localhost',
  },
});
