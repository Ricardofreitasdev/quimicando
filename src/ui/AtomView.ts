import Phaser from 'phaser';
import { themeColors, toColorNumber } from '../config/theme';
import type { AtomComposition } from '../domain/atom/Atom';
import { distributeElectronsByShell } from '../domain/atom/electronShells';

const nucleonRadius = 9;
const nucleusSpiralSpacing = 7.5;
const goldenAngleInRadians = Math.PI * (3 - Math.sqrt(5));
const firstShellRadius = 85;
const shellRadiusStep = 42;
const electronRadius = 7;
const electronGlowRadius = 12;
const baseShellRotationMilliseconds = 9000;
const shellRotationIncrementMilliseconds = 5000;

type NucleonKind = 'proton' | 'neutron';

/** Desenha o átomo no modelo simplificado de Bohr: núcleo + camadas circulares. */
/** Quanto um átomo de poucas camadas pode crescer para ocupar a área livre. */
const maximumAtomGrowth = 1.6;

export class AtomView extends Phaser.GameObjects.Container {
  private readonly nucleusGraphics: Phaser.GameObjects.Graphics;
  private shellContainers: Phaser.GameObjects.Container[] = [];
  private baseScale = 1;

  /**
   * @param maximumRadius espaço disponível: átomos com mais camadas encolhem para caber
   * (celular em pé com tela baixa). Sem valor: sempre no tamanho natural.
   */
  constructor(
    scene: Phaser.Scene,
    positionX: number,
    positionY: number,
    private readonly maximumRadius = Number.POSITIVE_INFINITY,
  ) {
    super(scene, positionX, positionY);
    this.nucleusGraphics = scene.add.graphics();
    this.add(this.nucleusGraphics);
    scene.add.existing(this);
  }

  static getShellRadius(shellIndex: number): number {
    return firstShellRadius + shellIndex * shellRadiusStep;
  }

  render(composition: AtomComposition): void {
    this.drawNucleus(composition.protonCount, composition.neutronCount);
    const visibleShellCount = this.rebuildElectronShells(composition.electronCount);
    this.fitInsideMaximumRadius(visibleShellCount);
  }

  playPulse(): void {
    this.scene.tweens.add({
      targets: this,
      scale: this.baseScale * 1.08,
      duration: 110,
      yoyo: true,
      ease: 'Quad.easeOut',
    });
  }

  private drawNucleus(protonCount: number, neutronCount: number): void {
    this.nucleusGraphics.clear();
    const nucleons = interleaveNucleons(protonCount, neutronCount);

    nucleons.forEach((nucleonKind, nucleonIndex) => {
      const distanceFromCenter = nucleusSpiralSpacing * Math.sqrt(nucleonIndex);
      const angle = nucleonIndex * goldenAngleInRadians;
      const nucleonX = Math.cos(angle) * distanceFromCenter;
      const nucleonY = Math.sin(angle) * distanceFromCenter;
      const color = nucleonKind === 'proton' ? themeColors.proton : themeColors.neutron;

      this.nucleusGraphics.fillStyle(toColorNumber(color), 1);
      this.nucleusGraphics.fillCircle(nucleonX, nucleonY, nucleonRadius);
      this.nucleusGraphics.fillStyle(0xffffff, 0.35);
      this.nucleusGraphics.fillCircle(nucleonX - 3, nucleonY - 3, nucleonRadius * 0.35);
    });
  }

  private fitInsideMaximumRadius(visibleShellCount: number): void {
    const outerRadius = AtomView.getShellRadius(visibleShellCount - 1) + electronGlowRadius;
    // Com área limitada (em pé), o átomo pequeno cresce para ser o herói da tela.
    const maximumGrowth = Number.isFinite(this.maximumRadius) ? maximumAtomGrowth : 1;
    this.baseScale = Math.min(maximumGrowth, this.maximumRadius / outerRadius);
    this.setScale(this.baseScale);
  }

  /** Recria as camadas de elétrons e devolve quantas aparecem. */
  private rebuildElectronShells(electronCount: number): number {
    for (const shellContainer of this.shellContainers) {
      this.scene.tweens.killTweensOf(shellContainer);
      shellContainer.destroy();
    }

    const electronsPerShell = distributeElectronsByShell(electronCount);
    const visibleShellCount = Math.max(electronsPerShell.length, 1);

    this.shellContainers = Array.from({ length: visibleShellCount }, (_, shellIndex) =>
      this.createShell(shellIndex, electronsPerShell[shellIndex] ?? 0),
    );
    return visibleShellCount;
  }

  private createShell(shellIndex: number, electronsInShell: number): Phaser.GameObjects.Container {
    const shellRadius = AtomView.getShellRadius(shellIndex);
    const shellGraphics = this.scene.add.graphics();

    shellGraphics.lineStyle(2, toColorNumber(themeColors.border), 1);
    shellGraphics.strokeCircle(0, 0, shellRadius);

    for (let electronIndex = 0; electronIndex < electronsInShell; electronIndex += 1) {
      const angle = (electronIndex / electronsInShell) * Math.PI * 2;
      const electronX = Math.cos(angle) * shellRadius;
      const electronY = Math.sin(angle) * shellRadius;
      shellGraphics.fillStyle(toColorNumber(themeColors.electron), 0.25);
      shellGraphics.fillCircle(electronX, electronY, electronGlowRadius);
      shellGraphics.fillStyle(toColorNumber(themeColors.electron), 1);
      shellGraphics.fillCircle(electronX, electronY, electronRadius);
    }

    const shellContainer = this.scene.add.container(0, 0, [shellGraphics]);
    this.add(shellContainer);
    this.sendToBack(shellContainer);

    this.scene.tweens.add({
      targets: shellContainer,
      angle: 360,
      duration: baseShellRotationMilliseconds + shellIndex * shellRotationIncrementMilliseconds,
      repeat: -1,
    });

    return shellContainer;
  }
}

/** Mistura prótons e nêutrons para o núcleo não ficar separado por cor. */
function interleaveNucleons(protonCount: number, neutronCount: number): NucleonKind[] {
  const nucleons: NucleonKind[] = [];
  const largestCount = Math.max(protonCount, neutronCount);
  for (let index = 0; index < largestCount; index += 1) {
    if (index < protonCount) {
      nucleons.push('proton');
    }
    if (index < neutronCount) {
      nucleons.push('neutron');
    }
  }
  return nucleons;
}
