// Rebuild the 1200 × 630 link card from the same typography, monogram and
// Blender still that the page uses. Run from the project root with Inter installed.
import sharp from 'sharp';
import { readFile } from 'node:fs/promises';
const mark = (await readFile('dist/mark.svg','utf8')).match(/<path[^>]*\/>\s*<rect[^>]*\/>/)[0];
const background = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630">'+
  '<defs><radialGradient id="studio" cx=".76" cy=".48" r=".49">'+
  '<stop stop-color="#433128"/><stop offset=".48" stop-color="#201e1e"/><stop offset="1" stop-color="#101011"/></radialGradient>'+
  '<pattern id="dots" height="17" width="17" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r=".85" fill="#fff" opacity=".2"/></pattern></defs>'+
  '<rect width="1200" height="630" fill="url(#studio)"/><rect x="622" y="52" width="526" height="526" fill="url(#dots)"/>'+
  '<g transform="translate(73,69) scale(.9)">'+mark+'</g>'+
  '<path d="M71 167h36" stroke="#ff6828" stroke-width="3"/>'+
  '<text x="124" y="174" fill="#ff8552" font-family="DM Mono,monospace" font-size="22" letter-spacing="1.2">COMPUTER SYSTEMS ENGINEER</text>'+
  '<g fill="#f7f6f2" font-family="Inter" font-weight="700" font-size="134" letter-spacing="-9"><text x="62" y="312">Imad</text><text x="62" y="438">Salamah<tspan fill="#ff6228">.</tspan></text></g>'+
  '<text x="71" y="541" font-size="30" letter-spacing="-.7" font-family="Inter" fill="#d0d0d0">Software Engineering &amp; QA</text>'+
  '<path d="M617 52h14m-7-7v14m514-7h14m-7-7v14M617 578h14m-7-7v14m514-7h14m-7-7v14" stroke="#878789"/></svg>');
const keypad = await sharp('dist/motion/console.webp').resize(598,598).png().toBuffer();
await sharp(background).composite([{input:keypad,top:18,left:587}]).jpeg({quality:94,chromaSubsampling:'4:4:4'}).toFile('dist/profile/imad-salamah-preview.jpg');
