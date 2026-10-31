const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const svgContent = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" fill="none">
  <defs>
    <linearGradient id="lootops-bg" x1="0" y1="0" x2="32" y2="32" gradientUnits="userSpaceOnUse">
      <stop stop-color="#22C55E"/>
      <stop offset="1" stop-color="#15803D"/>
    </linearGradient>
  </defs>
  <rect width="32" height="32" rx="7" fill="url(#lootops-bg)"/>
  <g transform="translate(4, 4)">
    <path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z" fill="#FFFFFF" fill-opacity="0.15" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="6" x2="10" y1="11" y2="11" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="8" x2="8" y1="9" y2="13" stroke="#FFFFFF" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="15" x2="15.01" y1="12" y2="12" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="18" x2="18.01" y1="10" y2="10" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
</svg>`;

async function main() {
  const rootDir = path.resolve(__dirname, '..');
  const appDir = path.join(rootDir, 'src', 'app');
  const publicDir = path.join(rootDir, 'public');

  if (!fs.existsSync(publicDir)) {
    fs.mkdirSync(publicDir, { recursive: true });
  }

  // 1. Write icon.svg to src/app and public
  fs.writeFileSync(path.join(appDir, 'icon.svg'), svgContent);
  fs.writeFileSync(path.join(publicDir, 'icon.svg'), svgContent);
  console.log('✓ Wrote icon.svg to src/app/ and public/');

  // 2. Generate 32x32 PNG
  const png32 = await sharp(Buffer.from(svgContent)).resize(32, 32).png().toBuffer();
  fs.writeFileSync(path.join(publicDir, 'favicon-32x32.png'), png32);

  // 3. Generate 16x16 PNG
  const png16 = await sharp(Buffer.from(svgContent)).resize(16, 16).png().toBuffer();
  fs.writeFileSync(path.join(publicDir, 'favicon-16x16.png'), png16);

  // 4. Generate 180x180 Apple Touch Icon
  const appleIcon = await sharp(Buffer.from(svgContent)).resize(180, 180).png().toBuffer();
  fs.writeFileSync(path.join(appDir, 'apple-icon.png'), appleIcon);
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), appleIcon);
  console.log('✓ Wrote apple-icon.png (180x180)');

  // 5. Generate 192x192 & 512x512 PWA icons
  const icon192 = await sharp(Buffer.from(svgContent)).resize(192, 192).png().toBuffer();
  fs.writeFileSync(path.join(publicDir, 'icon-192.png'), icon192);

  const icon512 = await sharp(Buffer.from(svgContent)).resize(512, 512).png().toBuffer();
  fs.writeFileSync(path.join(publicDir, 'icon-512.png'), icon512);
  console.log('✓ Wrote icon-192.png and icon-512.png');

  // 6. Generate favicon.ico (containing 16x16 and 32x32 frames)
  // Standard ICO header: 6 bytes header + 16 bytes per image directory + image data
  // Using 32x32 PNG as direct ICO (modern browsers support PNG in ICO container)
  const icoHeader = Buffer.alloc(6);
  icoHeader.writeUInt16LE(0, 0); // Reserved
  icoHeader.writeUInt16LE(1, 2); // Type 1 = ICO
  icoHeader.writeUInt16LE(1, 4); // 1 image

  const icoDir = Buffer.alloc(16);
  icoDir.writeUInt8(32, 0); // Width 32
  icoDir.writeUInt8(32, 1); // Height 32
  icoDir.writeUInt8(0, 2);  // Color count
  icoDir.writeUInt8(0, 3);  // Reserved
  icoDir.writeUInt16LE(1, 4); // Color planes
  icoDir.writeUInt16LE(32, 6); // Bits per pixel
  icoDir.writeUInt32LE(png32.length, 8); // Image size in bytes
  icoDir.writeUInt32LE(22, 12); // Image offset (6 + 16 = 22)

  const icoBuffer = Buffer.concat([icoHeader, icoDir, png32]);
  fs.writeFileSync(path.join(rootDir, 'src', 'app', 'favicon.ico'), icoBuffer);
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
  console.log('✓ Wrote favicon.ico to src/app/ and public/');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
