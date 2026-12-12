import { MICROCOPY } from '../data/microcopy';
import { useSimStore } from '../store/useSimStore';
import type { DrawerTab } from '../types/simContract';
import { BuildCatalogDrawer } from './build/BuildCatalogDrawer';
import { RefinerDrawer } from './craft/RefinerDrawer';
import { DevQaDrawer } from './dev/DevQaDrawer';
import { CraftDrawer } from './drawers/CraftDrawer';
import { FleetDrawer } from './drawers/FleetDrawer';
import { MetaDrawer } from './drawers/MetaDrawer';
import { SavesDrawer } from './drawers/SavesDrawer';
import { SettingsDrawer } from './drawers/SettingsDrawer';
import { SprintDrawer } from './drawers/SprintDrawer';
import { DiscoveryAtlasModal } from './discovery/DiscoveryAtlasModal';
import { EconomyDashboardDrawer } from './economy/EconomyDashboardDrawer';
import { MarketExchangeModal } from './economy/MarketExchangeModal';
import { HangarWorkshopModal } from './hangar/HangarWorkshopModal';
import { ConstellationTreeModal } from './meta/ConstellationTreeModal';
import { UniversalNotesDrawer } from './notes/UniversalNotesDrawer';
import { FederatedSearchDrawer } from './search/FederatedSearchDrawer';
import { GalaxyStarMapModal } from './universe/GalaxyStarMapModal';
import { PortalWarpModal } from './universe/PortalWarpModal';
import { CreatorVaultDrawer } from './vault/CreatorVaultDrawer';
import { MusicPlayerDrawer } from './audio/MusicPlayerDrawer';
import { CreditsAndLegalModal } from './legal/CreditsAndLegalModal';
import { M3BottomSheet } from './ui/M3BottomSheet';

const SHEET_HEADER: Record<
  Exclude<DrawerTab, 'none'>,
  { title: string; subtitle: string }
> = {
  build: { title: MICROCOPY.sheets.buildTitle, subtitle: MICROCOPY.sheets.buildSubtitle },
  terraform: { title: MICROCOPY.terraform.title, subtitle: MICROCOPY.hud.flattenHint },
  craft: { title: MICROCOPY.sheets.craftTitle, subtitle: MICROCOPY.sheets.craftSubtitle },
  refiner: { title: MICROCOPY.refiner.title, subtitle: MICROCOPY.refiner.subtitle },
  economy: { title: MICROCOPY.economy.title, subtitle: MICROCOPY.economy.subtitle },
  market: { title: MICROCOPY.market.title, subtitle: MICROCOPY.market.subtitle },
  fleet: { title: MICROCOPY.sheets.fleetTitle, subtitle: MICROCOPY.sheets.fleetSubtitle },
  hangar: { title: MICROCOPY.hangar.title, subtitle: MICROCOPY.hangar.subtitle },
  tools: { title: MICROCOPY.hangar.tabTools, subtitle: MICROCOPY.hangar.subtitle },
  sprint: { title: MICROCOPY.sheets.sprintTitle, subtitle: MICROCOPY.sheets.sprintSubtitle },
  meta: { title: MICROCOPY.sheets.metaTitle, subtitle: MICROCOPY.sheets.metaSubtitle },
  constellation: { title: MICROCOPY.constellation.title, subtitle: MICROCOPY.constellation.subtitle },
  starmap: { title: MICROCOPY.universe.starMapTitle, subtitle: MICROCOPY.universe.starMapSubtitle },
  portal: { title: MICROCOPY.universe.portalTitle, subtitle: MICROCOPY.universe.portalSubtitle },
  atlas: { title: MICROCOPY.discovery.atlasTitle, subtitle: MICROCOPY.discovery.atlasSubtitle },
  search: { title: MICROCOPY.sheets.searchTitle, subtitle: MICROCOPY.sheets.searchSubtitle },
  vault: { title: MICROCOPY.sheets.vaultTitle, subtitle: MICROCOPY.sheets.vaultSubtitle },
  notes: { title: MICROCOPY.sheets.notesTitle, subtitle: MICROCOPY.sheets.notesSubtitle },
  music: { title: MICROCOPY.sheets.musicTitle, subtitle: MICROCOPY.sheets.musicSubtitle },
  legal: { title: MICROCOPY.sheets.legalTitle, subtitle: MICROCOPY.sheets.legalSubtitle },
  saves: { title: MICROCOPY.sheets.savesTitle, subtitle: MICROCOPY.sheets.savesSubtitle },
  settings: { title: MICROCOPY.sheets.settingsTitle, subtitle: MICROCOPY.sheets.settingsSubtitle },
  qa: { title: MICROCOPY.qa.title, subtitle: MICROCOPY.qa.subtitle },
};

/**
 * Material Design 3 Bottom Sheet router wrapping all colony drawer panels
 * inside accessible M3BottomSheet.
 */
export function BottomSheet() {
  const activeDrawer = useSimStore((s) => s.ui.activeDrawer);
  const phase = useSimStore((s) => s.ui.phase);
  const closeDrawer = useSimStore((s) => s.ui.closeDrawer);

  const isOpen = phase === 'playing' && activeDrawer !== 'none' && activeDrawer !== 'terraform';
  const meta = activeDrawer !== 'none' ? SHEET_HEADER[activeDrawer] : null;

  return (
    <M3BottomSheet
      open={Boolean(isOpen && meta)}
      heading={meta?.title ?? ''}
      subtitle={meta?.subtitle}
      onClose={() => closeDrawer()}
    >
      {activeDrawer === 'build' && <BuildCatalogDrawer />}
      {activeDrawer === 'craft' && <CraftDrawer />}
      {activeDrawer === 'refiner' && <RefinerDrawer />}
      {activeDrawer === 'economy' && <EconomyDashboardDrawer />}
      {activeDrawer === 'market' && <MarketExchangeModal />}
      {activeDrawer === 'fleet' && <FleetDrawer />}
      {activeDrawer === 'hangar' && <HangarWorkshopModal initialTab="starships" />}
      {activeDrawer === 'tools' && <HangarWorkshopModal initialTab="tools" />}
      {activeDrawer === 'sprint' && <SprintDrawer />}
      {activeDrawer === 'meta' && <MetaDrawer />}
      {activeDrawer === 'constellation' && <ConstellationTreeModal />}
      {activeDrawer === 'starmap' && <GalaxyStarMapModal />}
      {activeDrawer === 'portal' && <PortalWarpModal />}
      {activeDrawer === 'atlas' && <DiscoveryAtlasModal />}
      {activeDrawer === 'search' && <FederatedSearchDrawer />}
      {activeDrawer === 'vault' && <CreatorVaultDrawer />}
      {activeDrawer === 'notes' && <UniversalNotesDrawer />}
      {activeDrawer === 'music' && <MusicPlayerDrawer />}
      {activeDrawer === 'legal' && <CreditsAndLegalModal />}
      {activeDrawer === 'saves' && <SavesDrawer />}
      {activeDrawer === 'settings' && <SettingsDrawer />}
      {activeDrawer === 'qa' && <DevQaDrawer />}
    </M3BottomSheet>
  );
}
