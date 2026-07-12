const sharp = require('sharp');
const path = require('path');

const iconPath = path.resolve('../client/src/assets/investiq_app_icon.png');
const logoPath = path.resolve('../client/src/assets/investiq_primary_logo.png');

async function cropImage(imgPath) {
  try {
    const tempPath = imgPath.replace('.png', '_cropped.png');
    
    // trim() removes background borders automatically
    await sharp(imgPath)
      .trim({ background: '#111318', threshold: 50 }) 
      // some borders might be slightly lighter/darker due to anti-aliasing
      // Let's just use trim() with default which finds top-left pixel color
      .toFile(tempPath);
      
    console.log('Successfully cropped:', imgPath);
    
    // overwrite original
    const fs = require('fs');
    fs.renameSync(tempPath, imgPath);
  } catch (e) {
    console.error('Error cropping', imgPath, e);
  }
}

async function run() {
  await cropImage(iconPath);
  await cropImage(logoPath);
}

run();
