import { isPortraitLayout } from '../ui/layout';
import type Phaser from 'phaser';
import { campaignLevels, locateCampaignLevel } from '../content/contentRepository';
import {
  SceneKeys,
  type AtomBuilderSceneData,
  type BondBuilderSceneData,
  type CarbonChainSceneData,
} from '../config/sceneKeys';
import { isBondLevel, isCarbonLevel } from '../domain/level/LevelDefinition';
import { translate } from '../services/i18n/i18n';

/** Abre a fase da campanha na cena certa: átomo/íon, ligações ou cadeia carbônica. */
export function startCampaignLevel(scene: Phaser.Scene, levelIndex: number): void {
  const level = campaignLevels[levelIndex];
  if (level !== undefined && isBondLevel(level)) {
    const sceneData: BondBuilderSceneData = { levelIndex };
    scene.scene.start(SceneKeys.BondBuilder, sceneData);
    return;
  }
  if (level !== undefined && isCarbonLevel(level)) {
    const sceneData: CarbonChainSceneData = { levelIndex };
    scene.scene.start(SceneKeys.CarbonChain, sceneData);
    return;
  }
  const sceneData: AtomBuilderSceneData = { mode: 'campaign', levelIndex };
  scene.scene.start(SceneKeys.AtomBuilder, sceneData);
}

export function hasNextCampaignLevel(levelIndex: number): boolean {
  return levelIndex < campaignLevels.length - 1;
}

/** "Ligações · Fase 3/16": mundo e posição da fase dentro dele. */
export function describeCampaignPosition(levelIndex: number): string {
  const location = locateCampaignLevel(levelIndex);
  // Em pé, o título vai na barra superior: o nome curto do mundo cabe sem encolher.
  const worldNameKey = isPortraitLayout()
    ? (`world.${location.world.id}.shortName` as const)
    : (`world.${location.world.id}.name` as const);
  return translate('level.worldTitle', {
    world: translate(worldNameKey),
    number: location.levelIndexInWorld + 1,
    total: location.levelCountInWorld,
  });
}

/** Ao concluir a última fase de um mundo, anuncia o próximo. */
export function describeUnlockedWorld(levelIndex: number): string | undefined {
  const location = locateCampaignLevel(levelIndex);
  const isLastOfWorld = location.levelIndexInWorld === location.levelCountInWorld - 1;
  if (!isLastOfWorld || !hasNextCampaignLevel(levelIndex)) {
    return undefined;
  }
  const nextWorld = locateCampaignLevel(levelIndex + 1).world;
  return translate('result.worldUnlocked', { world: translate(`world.${nextWorld.id}.name`) });
}
