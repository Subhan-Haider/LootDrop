import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

describe('Brand Icon & Favicon', () => {
  const rootDir = path.resolve(__dirname, '..');
  const headerContent = fs.readFileSync(path.join(rootDir, 'src/components/Header.tsx'), 'utf8');
  const footerContent = fs.readFileSync(path.join(rootDir, 'src/components/Footer.tsx'), 'utf8');

  it('uses /logo.png in Header.tsx', () => {
    expect(headerContent).toContain('src="/logo.png"');
    expect(headerContent).toContain('alt="LootOps Logo"');
  });

  it('uses /logo.png in Footer.tsx', () => {
    expect(footerContent).toContain('src="/logo.png"');
    expect(footerContent).toContain('alt="LootOps Logo"');
  });

  it('has generated logo.png and favicon files from the custom controller icon', () => {
    expect(fs.existsSync(path.join(rootDir, 'public/logo.png'))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, 'public/favicon.ico'))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, 'public/apple-touch-icon.png'))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, 'public/favicon-32x32.png'))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, 'src/app/apple-icon.png'))).toBe(true);
    expect(fs.existsSync(path.join(rootDir, 'src/app/icon.png'))).toBe(true);
  });
});
