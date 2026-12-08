// Gera a marca a partir da arte em pixels do Bóris usada no jogo
// (src/ui/mascot/borisPixelArt.ts), para o mascote ser o mesmo em todo lugar.
// Saídas: SVGs em brand/ e public/favicon.svg; PNGs em public/. Rode: npm run brand:images
import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';
import {
  borisCenterX,
  borisCenterY,
  borisGridHeight,
  borisGridWidth,
  drawBorisPixels,
  drawElectronPixels,
  neutralBorisFace,
  orbitPoint,
} from '../src/ui/mascot/borisPixelArt.ts';

const happyFace = { ...neutralBorisFace, mood: 'happy' };
/** Ângulo da órbita em que o elétron aparece na frente, no alto à direita. */
const electronOrbitAngle = 0.3;

/** Retângulos SVG da grade, juntando pixels vizinhos da mesma cor numa linha. */
function pixelRectangles(grid, offsetX = 0, offsetY = 0) {
  const rectangles = [];
  for (let row = 0; row < grid.height; row += 1) {
    let column = 0;
    while (column < grid.width) {
      const color = grid.pixels[row * grid.width + column];
      if (color === null) {
        column += 1;
        continue;
      }
      let runLength = 1;
      while (
        column + runLength < grid.width &&
        grid.pixels[row * grid.width + column + runLength] === color
      ) {
        runLength += 1;
      }
      rectangles.push(
        `<rect x="${column + offsetX}" y="${row + offsetY}" width="${runLength}" height="1" fill="${color}"/>`,
      );
      column += runLength;
    }
  }
  return rectangles.join('');
}

/** Bóris completo (corpo + elétron na frente), na grade 35×23. */
function borisRectangles(face) {
  const [orbitX, orbitY] = orbitPoint(electronOrbitAngle);
  const electronLeft = borisCenterX + Math.round(orbitX) - 1;
  const electronTop = borisCenterY + Math.round(orbitY) - 1;
  return (
    pixelRectangles(drawBorisPixels(face)) +
    pixelRectangles(drawElectronPixels(), electronLeft, electronTop)
  );
}

/** Posiciona o Bóris com o centro do corpo em (centerX, centerY), com pixels de tamanho scale. */
function placedBoris(centerX, centerY, scale) {
  const left = centerX - (borisCenterX + 0.5) * scale;
  const top = centerY - (borisCenterY + 0.5) * scale;
  return `<g shape-rendering="crispEdges" transform="translate(${left} ${top}) scale(${scale})">${borisRectangles(happyFace)}</g>`;
}

const darkGradient =
  '<linearGradient id="fundo" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16103a"/><stop offset="1" stop-color="#0b0f1f"/></linearGradient>';

const mascotSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${borisGridWidth} ${borisGridHeight}">${placedBoris(borisCenterX + 0.5, borisCenterY + 0.5, 1)}</svg>\n`;

const faviconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${borisGridWidth} ${borisGridWidth}">${placedBoris(borisGridWidth / 2, borisGridWidth / 2, 1)}</svg>\n`;

// Margem segura para ícone "maskable": o Bóris ocupa ~70% da largura.
const appIconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><defs>${darkGradient}</defs><rect width="512" height="512" fill="url(#fundo)"/>${placedBoris(256, 262, 10)}</svg>\n`;

const shareImageSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 630" width="1200" height="630">
  <defs>
    ${darkGradient}
    <pattern id="grade" width="64" height="64" patternUnits="userSpaceOnUse">
      <path d="M 64 0 L 0 0 0 64" fill="none" stroke="#00f0ff" stroke-opacity="0.06" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#fundo)"/>
  <rect width="1200" height="630" fill="url(#grade)"/>
  ${placedBoris(250, 315, 11)}
  <g font-family="Nunito, 'Arial Rounded MT Bold', Arial, sans-serif" font-weight="900">
    <text x="470" y="290" font-size="104" fill="#00f0ff">Quimicando</text>
    <text x="474" y="360" font-size="38" font-weight="700" fill="#e8f1ff">Aprenda química montando átomos</text>
    <text x="474" y="420" font-size="32" font-weight="700" fill="#ffd23f">Jogo grátis no navegador · ENEM</text>
  </g>
</svg>
`;

const svgFiles = [
  { path: 'brand/mascot.svg', content: mascotSvg },
  { path: 'brand/app-icon.svg', content: appIconSvg },
  { path: 'brand/og-image.svg', content: shareImageSvg },
  { path: 'public/favicon.svg', content: faviconSvg },
];

const pngFiles = [
  { source: 'brand/app-icon.svg', output: 'public/icons/icon-192.png', size: 192 },
  { source: 'brand/app-icon.svg', output: 'public/icons/icon-512.png', size: 512 },
  { source: 'brand/app-icon.svg', output: 'public/apple-touch-icon.png', size: 180 },
  { source: 'brand/og-image.svg', output: 'public/og-image.png', size: 1200 },
];

await mkdir('public/icons', { recursive: true });

for (const svgFile of svgFiles) {
  await writeFile(svgFile.path, svgFile.content);
  console.log(`Gerado: ${svgFile.path}`);
}

for (const pngFile of pngFiles) {
  await sharp(pngFile.source, { density: 300 })
    .resize({ width: pngFile.size })
    .png({ compressionLevel: 9 })
    .toFile(pngFile.output);
  console.log(`Gerado: ${pngFile.output}`);
}
