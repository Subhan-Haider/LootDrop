const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function processIcon() {
  const rootDir = path.resolve(__dirname, '..');
  const srcImage = path.join(rootDir, 'Glossy Green Gift Controller Icon.png');
  const appDir = path.join(rootDir, 'src', 'app');
  const publicDir = path.join(rootDir, 'public');

  if (!fs.existsSync(srcImage)) {
    console.error('Source image not found:', srcImage);
    process.exit(1);
  }

  // 1. Save optimized logo.png for header and footer (128x128 for retina sharpness)
  await sharp(srcImage)
    .resize(128, 128)
    .png({ quality: 95 })
    .toFile(path.join(publicDir, 'logo.png'));
  console.log('✓ Created public/logo.png');

  // Also full-res copy
  fs.copyFileSync(srcImage, path.join(publicDir, 'brand-icon-full.png'));

  // 2. 32x32 PNG
  const png32 = await sharp(srcImage).resize(32, 32).png().toBuffer();
  fs.writeFileSync(path.join(publicDir, 'favicon-32x32.png'), png32);
  fs.writeFileSync(path.join(appDir, 'icon.png'), png32);
  fs.writeFileSync(path.join(publicDir, 'icon.png'), png32);
  console.log('✓ Created 32x32 icons');

  // 3. 16x16 PNG
  const png16 = await sharp(srcImage).resize(16, 16).png().toBuffer();
  fs.writeFileSync(path.join(publicDir, 'favicon-16x16.png'), png16);
  console.log('✓ Created 16x16 icons');

  // 4. Apple Touch Icon (180x180)
  const apple180 = await sharp(srcImage).resize(180, 180).png().toBuffer();
  fs.writeFileSync(path.join(appDir, 'apple-icon.png'), apple180);
  fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), apple180);
  console.log('✓ Created apple-icon.png (180x180)');

  // 5. 192x192 & 512x512 PWA icons
  await sharp(srcImage).resize(192, 192).png().toFile(path.join(publicDir, 'icon-192.png'));
  await sharp(srcImage).resize(512, 512).png().toFile(path.join(publicDir, 'icon-512.png'));
  console.log('✓ Created 192x192 and 512x512 icons');

  // 6. Generate favicon.ico (containing 32x32 PNG frame)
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
  icoDir.writeUInt32LE(22, 12); // Image offset

  const icoBuffer = Buffer.concat([icoHeader, icoDir, png32]);
  fs.writeFileSync(path.join(appDir, 'favicon.ico'), icoBuffer);
  fs.writeFileSync(path.join(publicDir, 'favicon.ico'), icoBuffer);
  console.log('✓ Created favicon.ico in src/app/ and public/');

  // Remove old icon.svg if it exists so icon.png / favicon.ico take precedence
  if (fs.existsSync(path.join(appDir, 'icon.svg'))) {
    fs.unlinkSync(path.join(appDir, 'icon.svg'));
  }
  if (fs.existsSync(path.join(publicDir, 'icon.svg'))) {
    fs.unlinkSync(path.join(publicDir, 'icon.svg'));
  }
  console.log('✓ Cleaned up old SVG favicons');
}

processIcon().catch(err => {
  console.error(err);
  process.exit(1);
});
