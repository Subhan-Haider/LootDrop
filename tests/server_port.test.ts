import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Custom Server Port Requirements (502 Bad Gateway Prevention)', () => {
  const root = path.resolve(__dirname, '..');
  const serverJsPath = path.join(root, 'server.js');
  const serverCjsPath = path.join(root, 'server.cjs');
  const packageJsonPath = path.join(root, 'package.json');

  it('provides a server.js that binds dynamically to process.env.PORT', () => {
    expect(fs.existsSync(serverJsPath)).toBe(true);
    const content = fs.readFileSync(serverJsPath, 'utf8');
    expect(content).toContain('process.env.PORT');
    expect(content).toContain("hostname = process.env.HOSTNAME || '0.0.0.0'");
    expect(content).toContain('server.listen(port, hostname');
  });

  it('provides a server.cjs that binds dynamically to process.env.PORT', () => {
    expect(fs.existsSync(serverCjsPath)).toBe(true);
    const content = fs.readFileSync(serverCjsPath, 'utf8');
    expect(content).toContain('process.env.PORT');
    expect(content).toContain("hostname = process.env.HOSTNAME || '0.0.0.0'");
    expect(content).toContain('server.listen(port, hostname');
  });

  it('ensures package.json starts the custom server using node server.js', () => {
    const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));
    expect(pkg.scripts.start).toBe('node server.js');
  });
});
