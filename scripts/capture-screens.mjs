/**
 * Capturas das telas do jogo em celulares reais (tamanho e densidade), para revisão visual.
 *
 * Uso: com `npm run dev` rodando, `npm run screens` (ou `node scripts/capture-screens.mjs`).
 * Resultado em screenshots/<aparelho>-<tela>.png (fora do git).
 *
 * Abre o Chrome sem janela e fala com ele pelo protocolo de depuração (CDP), sem
 * dependências: o jogo expõe window.quimicandoGame só no modo dev.
 */
import { spawn } from 'node:child_process';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';

const gameUrl = process.env.GAME_URL ?? 'http://localhost:5173';
const chromePath = process.env.CHROME_PATH ?? 'google-chrome';
const debuggingPort = 9333;
const outputDirectory = path.resolve('screenshots');

const devices = [
  { name: 'iphone-se', width: 375, height: 553, deviceScaleFactor: 2 },
  { name: 'iphone-15', width: 393, height: 659, deviceScaleFactor: 3 },
  { name: 'android', width: 360, height: 700, deviceScaleFactor: 3 },
  { name: 'desktop', width: 1366, height: 768, deviceScaleFactor: 1, isDesktop: true },
];

const levelFiles = ['atom-builder', 'ions', 'bonds', 'carbon'];

/** Telas a capturar: cada uma abre uma cena e, se preciso, mexe nela pelo console. */
const shots = [
  { name: 'menu', script: `startScene('MenuScene', {})` },
  { name: 'intro', script: `startScene('ParticleIntroScene', {})` },
  { name: 'levels', script: `startScene('LevelSelectScene', { worldIndex: 2 })` },
  { name: 'album', script: `startScene('AlbumScene', {})` },
  {
    name: 'atom-lesson',
    freshProgress: true,
    script: `startScene('AtomBuilderScene', { mode: 'campaign', levelIndex: 0 })`,
  },
  {
    name: 'atom-play',
    script: `startScene('AtomBuilderScene', { mode: 'campaign', levelIndex: 4 });
      await wait(400);
      const scene = game.scene.getScene('AtomBuilderScene');
      scene.changeParticleCount('protonCount', 1);
      scene.changeParticleCount('protonCount', 1);
      scene.changeParticleCount('neutronCount', 1);
      scene.changeParticleCount('electronCount', 1);`,
  },
  {
    name: 'ion-question',
    script: `startScene('AtomBuilderScene', { mode: 'campaign', levelIndex: ${24 + 3} })`,
  },
  { name: 'bond', script: `startScene('BondBuilderScene', { levelIndex: ${24 + 16 + 5} })` },
  {
    name: 'carbon-build',
    script: `startScene('CarbonChainScene', { levelIndex: ${24 + 32 + 2} })`,
  },
  { name: 'carbon-name', script: `startScene('CarbonChainScene', { levelIndex: ${24 + 32 + 8} })` },
  {
    name: 'result',
    script: `startScene('AtomBuilderScene', { mode: 'campaign', levelIndex: 2 });
      await wait(400);
      const scene = game.scene.getScene('AtomBuilderScene');
      const target = scene.targetComposition;
      for (const key of ['protonCount', 'neutronCount', 'electronCount']) {
        for (let count = 0; count < target[key]; count += 1) scene.changeParticleCount(key, 1);
      }
      scene.confirmAttempt();
      await waitGameTime(scene, 2600);`,
  },
];

async function buildCompletedProgress() {
  const levelStarsById = {};
  for (const fileName of levelFiles) {
    const content = JSON.parse(await readFile(`src/content/levels/${fileName}.json`, 'utf8'));
    const levels = content.levels ?? content;
    for (const level of levels) {
      levelStarsById[level.id] = 3;
    }
  }
  // A última fase de cada mundo fica sem estrelas, para mostrar os dois estados.
  delete levelStarsById['bond-16'];
  return {
    levelStarsById,
    discoveredElementSymbols: ['H', 'He', 'Li', 'Be', 'B', 'C', 'N', 'O', 'F', 'Ne', 'Na', 'Mg'],
  };
}

function connectToPage(webSocketUrl) {
  const socket = new WebSocket(webSocketUrl);
  let nextMessageId = 1;
  const pendingReplies = new Map();
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(event.data);
    const pendingReply = pendingReplies.get(message.id);
    if (pendingReply === undefined) {
      return;
    }
    pendingReplies.delete(message.id);
    if (message.error) {
      pendingReply.reject(new Error(message.error.message));
    } else {
      pendingReply.resolve(message.result);
    }
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextMessageId++;
      pendingReplies.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  return new Promise((resolve) => socket.addEventListener('open', () => resolve({ send, socket })));
}

async function waitForDebugger() {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      const targets = await (await fetch(`http://127.0.0.1:${debuggingPort}/json`)).json();
      const page = targets.find((target) => target.type === 'page');
      if (page !== undefined) {
        return page.webSocketDebuggerUrl;
      }
    } catch {
      // O Chrome ainda está abrindo.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error('O Chrome não abriu a porta de depuração.');
}

async function evaluate(send, expression) {
  const result = await send('Runtime.evaluate', {
    expression: `(async () => { ${expression} })()`,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description ?? 'erro no script da tela');
  }
}

const pageHelpers = `
  const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
  while (window.quimicandoGame === undefined || window.quimicandoGame.scene.getScenes(true).length === 0) {
    await wait(100);
  }
  const game = window.quimicandoGame;
  // O Chrome sem janela desenha poucos quadros por segundo: avança o jogo à mão.
  const waitGameTime = async (scene, milliseconds) => {
    const frameMilliseconds = 1000 / 60;
    let frameTime = performance.now();
    for (let elapsed = 0; elapsed < milliseconds; elapsed += frameMilliseconds) {
      frameTime += frameMilliseconds;
      game.step(frameTime, frameMilliseconds);
    }
    await wait(300);
  };
  const startScene = (key, data) => game.scene.getScenes(true)[0].scene.start(key, data);
`;

async function captureDevice(send, device, completedProgress) {
  await send('Emulation.setDeviceMetricsOverride', {
    width: device.width,
    height: device.height,
    deviceScaleFactor: device.deviceScaleFactor,
    mobile: device.isDesktop !== true,
  });
  await send('Emulation.setTouchEmulationEnabled', { enabled: device.isDesktop !== true });
  for (const shot of shots) {
    const progress = shot.freshProgress
      ? { levelStarsById: {}, discoveredElementSymbols: [] }
      : completedProgress;
    await send('Page.navigate', { url: `${gameUrl}/robots.txt` });
    await new Promise((resolve) => setTimeout(resolve, 300));
    await evaluate(
      send,
      `localStorage.clear();
       localStorage.setItem('quimica-game:progress:v1', ${JSON.stringify(JSON.stringify(progress))});`,
    );
    await send('Page.navigate', { url: `${gameUrl}/` });
    await evaluate(
      send,
      `${pageHelpers} await wait(600); ${shot.script}; await waitGameTime(game.scene.getScenes(true)[0], 1500);`,
    );
    const { data } = await send('Page.captureScreenshot', { format: 'png' });
    const fileName = path.join(outputDirectory, `${device.name}-${shot.name}.png`);
    await writeFile(fileName, Buffer.from(data, 'base64'));
    console.log(`✓ ${path.relative(process.cwd(), fileName)}`);
  }
}

async function main() {
  await mkdir(outputDirectory, { recursive: true });
  const profileDirectory = path.join(tmpdir(), `quimicando-screens-${process.pid}`);
  const chrome = spawn(
    chromePath,
    [
      '--headless=new',
      `--remote-debugging-port=${debuggingPort}`,
      `--user-data-dir=${profileDirectory}`,
      '--hide-scrollbars',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
      '--disable-backgrounding-occluded-windows',
      '--autoplay-policy=no-user-gesture-required',
      'about:blank',
    ],
    { stdio: 'ignore' },
  );
  try {
    const { send, socket } = await connectToPage(await waitForDebugger());
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Emulation.setFocusEmulationEnabled', { enabled: true });
    const completedProgress = await buildCompletedProgress();
    const requestedDevices = process.argv.slice(2);
    const requestedShots = (process.env.SHOTS ?? '').split(',').filter(Boolean);
    if (requestedShots.length > 0) {
      shots.splice(0, shots.length, ...shots.filter((shot) => requestedShots.includes(shot.name)));
    }
    for (const device of devices) {
      if (requestedDevices.length > 0 && !requestedDevices.includes(device.name)) {
        continue;
      }
      await captureDevice(send, device, completedProgress);
    }
    socket.close();
  } finally {
    const chromeExited = new Promise((resolve) => chrome.once('exit', resolve));
    chrome.kill();
    await chromeExited;
    await rm(profileDirectory, { recursive: true, force: true, maxRetries: 3 });
  }
}

await main();
