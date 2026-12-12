import { useEffect, useState, type KeyboardEvent } from 'react';
import {
  Accessibility,
  Bell,
  Camera,
  Cloud,
  Eye,
  FolderCog,
  Keyboard,
  Monitor,
  Palette,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Sun,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { MICROCOPY } from '../../data/microcopy';
import { isCloudSyncConfigured } from '../../services/cloudSyncEngine';
import { getVaultStorageUsageBytes } from '../../services/localAssetVault';
import {
  cancelAllColonyNotifications,
  scheduleExpeditionNotification,
} from '../../services/localNotifications';
import { getPlatformKind } from '../../services/nativeBridge';
import { getPlayBillingStatus } from '../../services/playBillingHook';
import { getWakeLockDiagnostics, syncWakeLock } from '../../services/wakeLockManager';
import { useSimStore } from '../../store/useSimStore';
import { KEYBINDING_LIST, formatKeyCode } from '../../systems/keybindingManager';
import type {
  CameraPreset,
  ColorblindMode,
  GraphicsQualityPreset,
  KeybindingAction,
  LightingMood,
  SheetHeightMode,
  TextScale,
  ThemeMode,
} from '../../types/simContract';
import { TactileButton } from '../TactileButton';

type SettingsTab = 'display' | 'accessibility' | 'controls' | 'audio' | 'saves';

const SETTINGS_TABS: ReadonlyArray<{ id: SettingsTab; label: string; icon: typeof Monitor }> = [
  { id: 'display', label: MICROCOPY.sheets.tabDisplay, icon: Monitor },
  { id: 'accessibility', label: MICROCOPY.sheets.tabAccessibility, icon: Accessibility },
  { id: 'controls', label: MICROCOPY.sheets.tabControls, icon: Keyboard },
  { id: 'audio', label: MICROCOPY.sheets.tabAudio, icon: Volume2 },
  { id: 'saves', label: MICROCOPY.sheets.tabSaves, icon: FolderCog },
];

const LIGHTING_OPTIONS: ReadonlyArray<{ id: LightingMood; label: string }> = [
  { id: 'auto', label: MICROCOPY.photo.moodAuto },
  { id: 'daylight', label: MICROCOPY.photo.moodDaylight },
  { id: 'golden', label: MICROCOPY.photo.moodGolden },
  { id: 'twilight', label: MICROCOPY.photo.moodTwilight },
];

const QUALITY_OPTIONS: ReadonlyArray<{ id: GraphicsQualityPreset; label: string }> = [
  { id: 'ultra', label: MICROCOPY.sheets.qualityUltra },
  { id: 'balanced', label: MICROCOPY.sheets.qualityBalanced },
  { id: 'battery', label: MICROCOPY.sheets.qualityBattery },
];

const CAMERA_OPTIONS: ReadonlyArray<{ id: CameraPreset; label: string }> = [
  { id: 'street', label: MICROCOPY.photo.presetStreet },
  { id: 'diorama', label: MICROCOPY.photo.presetDiorama },
  { id: 'overview', label: MICROCOPY.photo.presetOverview },
];

const THEME_OPTIONS: ReadonlyArray<{ id: ThemeMode; label: string }> = [
  { id: 'dark', label: MICROCOPY.sheets.themeDark },
  { id: 'light', label: MICROCOPY.sheets.themeLight },
];

const TEXT_SCALE_OPTIONS: ReadonlyArray<{ id: TextScale; label: string }> = [
  { id: 'compact', label: MICROCOPY.sheets.textScaleCompact },
  { id: 'default', label: MICROCOPY.sheets.textScaleDefault },
  { id: 'large', label: MICROCOPY.sheets.textScaleLarge },
];

const SHEET_HEIGHT_OPTIONS: ReadonlyArray<{ id: SheetHeightMode; label: string }> = [
  { id: 'peek', label: MICROCOPY.sheets.sheetPeek },
  { id: 'half', label: MICROCOPY.sheets.sheetHalf },
  { id: 'full', label: MICROCOPY.sheets.sheetFull },
];

const COLORBLIND_OPTIONS: ReadonlyArray<{ id: ColorblindMode; label: string }> = [
  { id: 'standard', label: MICROCOPY.sheets.cbStandard },
  { id: 'deuteranopia', label: MICROCOPY.sheets.cbDeuteranopia },
  { id: 'protanopia', label: MICROCOPY.sheets.cbProtanopia },
  { id: 'tritanopia', label: MICROCOPY.sheets.cbTritanopia },
];

export function SettingsDrawer() {
  const [activeTab, setActiveTab] = useState<SettingsTab>('display');
  const [listeningAction, setListeningAction] = useState<KeybindingAction | null>(null);
  const [confirmResetStep, setConfirmResetStep] = useState(false);

  const settings = useSimStore((s) => s.settings.settings);
  const updateSettings = useSimStore((s) => s.settings.updateSettings);
  const setLightingMood = useSimStore((s) => s.settings.setLightingMood);
  const setQualityPreset = useSimStore((s) => s.settings.setQualityPreset);
  const setCameraPreset = useSimStore((s) => s.settings.setCameraPreset);
  const setThemeMode = useSimStore((s) => s.settings.setThemeMode);
  const setColorblindMode = useSimStore((s) => s.settings.setColorblindMode);
  const setTextScale = useSimStore((s) => s.settings.setTextScale);
  const setSheetHeightMode = useSimStore((s) => s.settings.setSheetHeightMode);
  const rebindKeybinding = useSimStore((s) => s.settings.rebindKeybinding);
  const resetKeybindings = useSimStore((s) => s.settings.resetKeybindings);
  const toggleShowAllTabs = useSimStore((s) => s.settings.toggleShowAllTabs);
  const toggleMute = useSimStore((s) => s.settings.toggleMute);
  const setNotificationsEnabled = useSimStore((s) => s.settings.setNotificationsEnabled);
  const togglePhotoMode = useSimStore((s) => s.ui.togglePhotoMode);
  const openCloudSyncModal = useSimStore((s) => s.ui.openCloudSyncModal);
  const pushToast = useSimStore((s) => s.ui.pushToast);
  const resetColony = useSimStore((s) => s.resetColony);
  const cleanUnusedStorage = useSimStore((s) => s.meta.cleanUnusedStorage);
  const closeDrawer = useSimStore((s) => s.ui.closeDrawer);

  const [usage, setUsage] = useState<{ filesBytes: number; fileCount: number; thumbCount: number }>({
    filesBytes: 0,
    fileCount: 0,
    thumbCount: 0,
  });

  useEffect(() => {
    void getVaultStorageUsageBytes().then(setUsage);
  }, []);

  const wakeDiag = getWakeLockDiagnostics();

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      setActiveTab(SETTINGS_TABS[(idx + 1) % SETTINGS_TABS.length]!.id);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      setActiveTab(SETTINGS_TABS[(idx - 1 + SETTINGS_TABS.length) % SETTINGS_TABS.length]!.id);
    }
  };

  return (
    <div className="space-y-4" data-testid="settings-drawer">
      {/* 5 WAI-ARIA Settings Tabs */}
      <div
        role="tablist"
        aria-label="Settings categories"
        className="flex flex-wrap gap-1.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-1.5"
      >
        {SETTINGS_TABS.map((t, idx) => {
          const Icon = t.icon;
          const selected = activeTab === t.id;
          return (
            <TactileButton
              key={t.id}
              role="tab"
              aria-selected={selected}
              variant={selected ? 'primary' : 'ghost'}
              size="sm"
              data-testid={`settings-tab-${t.id}`}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              onClick={() => setActiveTab(t.id)}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{t.label}</span>
            </TactileButton>
          );
        })}
      </div>

      {/* TAB 1: DISPLAY & LIGHTING */}
      {activeTab === 'display' && (
        <div role="tabpanel" aria-label={MICROCOPY.sheets.tabDisplay} className="space-y-3">
          {/* Theme & Sheet Height & Show All Tabs */}
          <div className="space-y-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <div className="mb-1.5 text-xs font-semibold text-[var(--color-ink-secondary)]">
                  {MICROCOPY.sheets.themeLabel}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {THEME_OPTIONS.map((opt) => (
                    <TactileButton
                      key={opt.id}
                      variant={settings.themeMode === opt.id ? 'primary' : 'secondary'}
                      size="sm"
                      data-testid={`settings-theme-${opt.id}`}
                      dataTip={MICROCOPY.tooltips.themeMode}
                      onClick={() => setThemeMode(opt.id)}
                    >
                      <span>{opt.label}</span>
                    </TactileButton>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-xs font-semibold text-[var(--color-ink-secondary)]">
                  {MICROCOPY.sheets.sheetHeightLabel}
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {SHEET_HEIGHT_OPTIONS.map((opt) => (
                    <TactileButton
                      key={opt.id}
                      variant={settings.sheetHeightMode === opt.id ? 'primary' : 'secondary'}
                      size="sm"
                      data-testid={`settings-sheet-${opt.id}`}
                      onClick={() => setSheetHeightMode(opt.id)}
                    >
                      <span>{opt.label}</span>
                    </TactileButton>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--color-border-subtle)] pt-3">
              <div>
                <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                  {MICROCOPY.sheets.showAllTabsLabel}
                </div>
                <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                  {MICROCOPY.sheets.showAllTabsHelp}
                </p>
              </div>
              <TactileButton
                variant={settings.showAllTabs ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.showAllTabs}
                dataTip={MICROCOPY.tooltips.showAllTabs}
                onClick={() => toggleShowAllTabs()}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>{settings.showAllTabs ? 'Shown' : 'Progressive'}</span>
              </TactileButton>
            </div>
          </div>

          {/* Lighting Mood, Quality Presets & VFX */}
          <div className="space-y-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink-primary)]">
                <Sun className="h-4 w-4 text-[var(--color-accent-solar)]" />
                <span>{MICROCOPY.sheets.visualSectionTitle}</span>
              </div>
              <TactileButton
                variant="primary"
                size="sm"
                data-testid="settings-photo-mode-btn"
                dataTip={MICROCOPY.tooltips.photoMode}
                onClick={() => togglePhotoMode(true)}
              >
                <Camera className="h-3.5 w-3.5" />
                <span>{MICROCOPY.sheets.launchPhotoMode}</span>
              </TactileButton>
            </div>

            <div>
              <div className="mb-1.5 text-xs text-[var(--color-ink-secondary)]">
                {MICROCOPY.sheets.lightingMoodLabel}
              </div>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {LIGHTING_OPTIONS.map((opt) => (
                  <TactileButton
                    key={opt.id}
                    variant={settings.lightingMood === opt.id ? 'primary' : 'ghost'}
                    size="sm"
                    active={settings.lightingMood === opt.id}
                    data-testid={`settings-lighting-${opt.id}`}
                    dataTip={MICROCOPY.tooltips.lightingCycle}
                    onClick={() => setLightingMood(opt.id)}
                  >
                    <span>{opt.label}</span>
                  </TactileButton>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs text-[var(--color-ink-secondary)]">
                {MICROCOPY.sheets.qualityPresetLabel}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {QUALITY_OPTIONS.map((opt) => (
                  <TactileButton
                    key={opt.id}
                    variant={settings.qualityPreset === opt.id ? 'primary' : 'ghost'}
                    size="sm"
                    active={settings.qualityPreset === opt.id}
                    data-testid={`settings-quality-${opt.id}`}
                    dataTip={MICROCOPY.tooltips.qualityPreset}
                    onClick={() => setQualityPreset(opt.id)}
                  >
                    <span>{opt.label}</span>
                  </TactileButton>
                ))}
              </div>
            </div>

            <div>
              <div className="mb-1.5 text-xs text-[var(--color-ink-secondary)]">
                {MICROCOPY.sheets.cameraPresetLabel}
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {CAMERA_OPTIONS.map((opt) => (
                  <TactileButton
                    key={opt.id}
                    variant={settings.cameraPreset === opt.id ? 'primary' : 'ghost'}
                    size="sm"
                    active={settings.cameraPreset === opt.id}
                    onClick={() => setCameraPreset(opt.id)}
                  >
                    <span>{opt.label}</span>
                  </TactileButton>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
              <TactileButton
                variant={settings.rarityBeamsEnabled ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.rarityBeamsEnabled}
                dataTip={MICROCOPY.tooltips.rarityBeams}
                onClick={() => updateSettings({ rarityBeamsEnabled: !settings.rarityBeamsEnabled })}
              >
                <span>
                  {MICROCOPY.sheets.rarityBeamsLabel}: {settings.rarityBeamsEnabled ? 'On' : 'Off'}
                </span>
              </TactileButton>

              <TactileButton
                variant={settings.contactShadowsEnabled ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.contactShadowsEnabled}
                dataTip={MICROCOPY.tooltips.contactShadows}
                onClick={() =>
                  updateSettings({ contactShadowsEnabled: !settings.contactShadowsEnabled })
                }
              >
                <span>
                  {MICROCOPY.sheets.contactShadowsLabel}: {settings.contactShadowsEnabled ? 'On' : 'Off'}
                </span>
              </TactileButton>

              <TactileButton
                variant={settings.showFloatingNumbers ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.showFloatingNumbers}
                dataTip={MICROCOPY.tooltips.floatingNumbers}
                onClick={() => updateSettings({ showFloatingNumbers: !settings.showFloatingNumbers })}
              >
                <span>
                  {MICROCOPY.sheets.floatingNumbersLabel}:{' '}
                  {settings.showFloatingNumbers ? 'On' : 'Off'}
                </span>
              </TactileButton>

              <TactileButton
                variant={settings.ambientMotionEnabled ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.ambientMotionEnabled}
                dataTip={MICROCOPY.tooltips.ambientMotion}
                onClick={() =>
                  updateSettings({ ambientMotionEnabled: !settings.ambientMotionEnabled })
                }
              >
                <span>
                  {MICROCOPY.sheets.ambientMotionLabel}:{' '}
                  {settings.ambientMotionEnabled ? 'On' : 'Off'}
                </span>
              </TactileButton>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: ACCESSIBILITY & COLORBLIND SUITE */}
      {activeTab === 'accessibility' && (
        <div role="tabpanel" aria-label={MICROCOPY.sheets.tabAccessibility} className="space-y-3">
          {/* Colorblind Palettes (Okabe-Ito) */}
          <div className="space-y-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink-primary)]">
              <Palette className="h-4 w-4 text-[var(--color-accent-cyan)]" />
              <span>{MICROCOPY.sheets.colorblindLabel}</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
              {COLORBLIND_OPTIONS.map((opt) => (
                <TactileButton
                  key={opt.id}
                  variant={settings.colorblindMode === opt.id ? 'primary' : 'secondary'}
                  size="sm"
                  active={settings.colorblindMode === opt.id}
                  data-testid={`settings-colorblind-${opt.id}`}
                  dataTip={MICROCOPY.tooltips.colorblindMode}
                  onClick={() => setColorblindMode(opt.id)}
                >
                  <span>{opt.label}</span>
                </TactileButton>
              ))}
            </div>
          </div>

          {/* Text Scale */}
          <div className="space-y-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3.5">
            <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
              {MICROCOPY.sheets.textScaleLabel}
            </div>
            <div className="grid grid-cols-3 gap-1.5">
              {TEXT_SCALE_OPTIONS.map((opt) => (
                <TactileButton
                  key={opt.id}
                  variant={settings.textScale === opt.id ? 'primary' : 'secondary'}
                  size="sm"
                  data-testid={`settings-text-scale-${opt.id}`}
                  dataTip={MICROCOPY.tooltips.textScale}
                  onClick={() => setTextScale(opt.id)}
                >
                  <span>{opt.label}</span>
                </TactileButton>
              ))}
            </div>
          </div>

          {/* High Contrast, Reduced Motion, Tooltips, Live Announcer */}
          <div className="space-y-2.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3.5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                  {MICROCOPY.sheets.highContrastLabel}
                </div>
                <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                  {MICROCOPY.sheets.highContrastHelp}
                </p>
              </div>
              <TactileButton
                variant={settings.highContrastMode ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.highContrastMode}
                data-testid="settings-high-contrast-toggle"
                dataTip={MICROCOPY.tooltips.highContrast}
                onClick={() => updateSettings({ highContrastMode: !settings.highContrastMode })}
              >
                <span>{settings.highContrastMode ? 'High' : 'Standard'}</span>
              </TactileButton>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--color-border-subtle)] pt-2.5">
              <div>
                <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                  {MICROCOPY.sheets.reducedMotionLabel}
                </div>
                <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                  {MICROCOPY.sheets.reducedMotionHelp}
                </p>
              </div>
              <TactileButton
                variant={settings.reducedMotion ? 'bio' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.reducedMotion}
                onClick={() => updateSettings({ reducedMotion: !settings.reducedMotion })}
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>{settings.reducedMotion ? 'Calm' : 'Standard'}</span>
              </TactileButton>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--color-border-subtle)] pt-2.5">
              <div>
                <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                  {MICROCOPY.sheets.tooltipsLabel}
                </div>
                <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                  {MICROCOPY.sheets.tooltipsHelp}
                </p>
              </div>
              <TactileButton
                variant={settings.tooltipsEnabled ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.tooltipsEnabled}
                dataTip={MICROCOPY.tooltips.tooltipsToggle}
                onClick={() => updateSettings({ tooltipsEnabled: !settings.tooltipsEnabled })}
              >
                <span>{settings.tooltipsEnabled ? 'On' : 'Off'}</span>
              </TactileButton>
            </div>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--color-border-subtle)] pt-2.5">
              <div>
                <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                  {MICROCOPY.sheets.announcerLabel}
                </div>
                <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                  {MICROCOPY.sheets.announcerHelp}
                </p>
              </div>
              <TactileButton
                variant={settings.screenReaderAnnouncerEnabled ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.screenReaderAnnouncerEnabled}
                dataTip={MICROCOPY.tooltips.liveAnnouncer}
                onClick={() =>
                  updateSettings({
                    screenReaderAnnouncerEnabled: !settings.screenReaderAnnouncerEnabled,
                  })
                }
              >
                <span>{settings.screenReaderAnnouncerEnabled ? 'On' : 'Off'}</span>
              </TactileButton>
            </div>

            <div className="grid grid-cols-1 gap-2 border-t border-[var(--color-border-subtle)] pt-2.5 sm:grid-cols-2">
              <TactileButton
                variant={settings.hitStopEnabled ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.hitStopEnabled}
                dataTip={MICROCOPY.tooltips.hitStop}
                onClick={() => updateSettings({ hitStopEnabled: !settings.hitStopEnabled })}
              >
                <span>
                  {MICROCOPY.sheets.hitStopLabel}: {settings.hitStopEnabled ? 'On' : 'Off'}
                </span>
              </TactileButton>

              <div className="flex items-center justify-between rounded-xl border border-[var(--color-border-subtle)] px-3 py-2 text-xs">
                <span>{MICROCOPY.sheets.shakeScaleLabel}</span>
                <input
                  type="range"
                  min={0}
                  max={1.5}
                  step={0.1}
                  aria-label={MICROCOPY.sheets.shakeScaleLabel}
                  value={settings.cameraShakeScale}
                  onChange={(e) => updateSettings({ cameraShakeScale: Number(e.target.value) })}
                  className="w-24 accent-[var(--color-accent-cyan)]"
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: CONTROLS & KEYBOARD REMAPPING */}
      {activeTab === 'controls' && (
        <div role="tabpanel" aria-label={MICROCOPY.sheets.tabControls} className="space-y-3">
          <div className="space-y-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
            <label className="block">
              <div className="flex justify-between text-xs text-[var(--color-ink-secondary)]">
                <span>{MICROCOPY.sheets.sensitivityLabel}</span>
                <span className="font-numeric">{settings.cameraSensitivity.toFixed(1)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={1.8}
                step={0.1}
                value={settings.cameraSensitivity}
                onChange={(e) => updateSettings({ cameraSensitivity: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[var(--color-accent-solar)]"
              />
            </label>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--color-border-subtle)] pt-3">
              <div>
                <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                  {MICROCOPY.sheets.wakeLockLabel}
                </div>
                <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                  {MICROCOPY.sheets.wakeLockHelp}
                  {!wakeDiag.supported ? ' (Browser unsupported · safe no-op)' : ''}
                </p>
              </div>
              <TactileButton
                variant={settings.wakeLockEnabled ? 'bio' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.wakeLockEnabled}
                dataTip={MICROCOPY.tooltips.wakeLock}
                onClick={() => {
                  const next = !settings.wakeLockEnabled;
                  updateSettings({ wakeLockEnabled: next });
                  void syncWakeLock(next);
                }}
              >
                <span>{settings.wakeLockEnabled ? 'Awake' : 'Auto'}</span>
              </TactileButton>
            </div>
          </div>

          <div className="space-y-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                {MICROCOPY.sheets.shortcutsTitle}
              </div>
              <TactileButton
                variant="secondary"
                size="sm"
                data-testid="settings-reset-keys-btn"
                dataTip={MICROCOPY.tooltips.resetKeybindings}
                onClick={() => {
                  setListeningAction(null);
                  resetKeybindings();
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{MICROCOPY.sheets.resetDefaults}</span>
              </TactileButton>
            </div>

            <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {KEYBINDING_LIST.map((item) => {
                const isListening = listeningAction === item.action;
                return (
                  <div
                    key={item.action}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] px-2.5 py-1.5"
                  >
                    <span className="truncate text-xs text-[var(--color-ink-primary)]">
                      {item.label}
                    </span>
                    <TactileButton
                      variant={isListening ? 'primary' : 'secondary'}
                      size="sm"
                      data-testid={`settings-keybind-${item.action}`}
                      onKeyDown={(e) => {
                        if (!isListening) return;
                        e.preventDefault();
                        e.stopPropagation();
                        rebindKeybinding(item.action, e.code);
                        setListeningAction(null);
                      }}
                      onClick={() =>
                        setListeningAction((cur) => (cur === item.action ? null : item.action))
                      }
                    >
                      <span className="font-numeric">
                        {isListening
                          ? MICROCOPY.sheets.pressAnyKey
                          : formatKeyCode(settings.keybindings[item.action])}
                      </span>
                    </TactileButton>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIO & HAPTICS */}
      {activeTab === 'audio' && (
        <div role="tabpanel" aria-label={MICROCOPY.sheets.tabAudio} className="space-y-3">
          <div className="space-y-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
            <div className="flex items-center justify-between gap-4">
              <span className="text-sm font-semibold text-[var(--color-ink-primary)]">
                {MICROCOPY.sheets.muteLabel}
              </span>
              <TactileButton
                variant={settings.muted ? 'secondary' : 'primary'}
                size="sm"
                onClick={() => toggleMute()}
              >
                {settings.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
                <span>{settings.muted ? 'Muted' : 'Active'}</span>
              </TactileButton>
            </div>

            <label className="block">
              <div className="flex justify-between text-xs text-[var(--color-ink-secondary)]">
                <span>{MICROCOPY.sheets.volumeLabel}</span>
                <span className="font-numeric">{Math.round(settings.volume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={settings.volume}
                onChange={(e) => updateSettings({ volume: Number(e.target.value) })}
                className="mt-1.5 w-full accent-[var(--color-accent-solar)]"
              />
            </label>

            <div className="flex items-center justify-between gap-4 border-t border-[var(--color-border-subtle)] pt-3">
              <div>
                <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                  {MICROCOPY.sheets.hapticsLabel}
                </div>
                <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                  {MICROCOPY.sheets.hapticsHelp}
                </p>
              </div>
              <TactileButton
                variant={settings.hapticsEnabled ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.hapticsEnabled}
                dataTip={MICROCOPY.tooltips.haptics}
                onClick={() => updateSettings({ hapticsEnabled: !settings.hapticsEnabled })}
              >
                <span>{settings.hapticsEnabled ? 'On' : 'Off'}</span>
              </TactileButton>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: SAVES & DEV */}
      {activeTab === 'saves' && (
        <div role="tabpanel" aria-label={MICROCOPY.sheets.tabSaves} className="space-y-3">
          {/* Optional $0 Firebase Spark Cloud Sync */}
          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-elevated)] p-3.5">
            <div>
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink-primary)]">
                <Cloud className="h-4 w-4 text-[var(--color-accent-cyan)]" />
                <span>{MICROCOPY.cloudSync.title}</span>
              </div>
              <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                {settings.cloudAccountEmail
                  ? `Signed in: ${settings.cloudAccountEmail}`
                  : isCloudSyncConfigured()
                    ? MICROCOPY.cloudSync.subtitle
                    : MICROCOPY.cloudSync.notConfiguredTitle}
              </p>
            </div>
            <TactileButton
              variant="secondary"
              size="sm"
              data-testid="open-cloud-sync-btn"
              dataTip={MICROCOPY.tooltips.cloudSync}
              onClick={() => openCloudSyncModal()}
            >
              <Cloud className="h-3.5 w-3.5 text-[var(--color-accent-cyan)]" />
              <span>{MICROCOPY.cloudSync.manageBtn}</span>
            </TactileButton>
          </div>

          {/* Strictly Opt-In Local Notifications */}
          <div className="space-y-2.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3.5">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[var(--color-ink-primary)]">
                  <Bell className="h-4 w-4 text-[var(--color-accent-solar)]" />
                  <span>{MICROCOPY.reminders.title}</span>
                </div>
                <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                  {MICROCOPY.reminders.subtitle}
                </p>
              </div>
              <TactileButton
                variant={settings.notificationsEnabled ? 'primary' : 'secondary'}
                size="sm"
                role="switch"
                aria-checked={settings.notificationsEnabled}
                data-testid="settings-reminders-toggle"
                dataTip={MICROCOPY.tooltips.remindersToggle}
                onClick={() => void setNotificationsEnabled(!settings.notificationsEnabled)}
              >
                <span>{settings.notificationsEnabled ? 'On' : 'Off'}</span>
              </TactileButton>
            </div>

            {settings.notificationsEnabled && (
              <div className="space-y-2 border-t border-[var(--color-border-subtle)] pt-2.5">
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
                  <TactileButton
                    variant={settings.notifyOnExpedition ? 'primary' : 'secondary'}
                    size="sm"
                    role="switch"
                    aria-checked={settings.notifyOnExpedition}
                    dataTip={MICROCOPY.tooltips.remindersExpedition}
                    onClick={() =>
                      updateSettings({ notifyOnExpedition: !settings.notifyOnExpedition })
                    }
                  >
                    <span>{MICROCOPY.reminders.expeditionLabel}</span>
                  </TactileButton>
                  <TactileButton
                    variant={settings.notifyOnRefiner ? 'primary' : 'secondary'}
                    size="sm"
                    role="switch"
                    aria-checked={settings.notifyOnRefiner}
                    dataTip={MICROCOPY.tooltips.remindersRefiner}
                    onClick={() => updateSettings({ notifyOnRefiner: !settings.notifyOnRefiner })}
                  >
                    <span>{MICROCOPY.reminders.refinerLabel}</span>
                  </TactileButton>
                  <TactileButton
                    variant={settings.notifyOnOfflineCap ? 'primary' : 'secondary'}
                    size="sm"
                    role="switch"
                    aria-checked={settings.notifyOnOfflineCap}
                    dataTip={MICROCOPY.tooltips.remindersOfflineCap}
                    onClick={() =>
                      updateSettings({ notifyOnOfflineCap: !settings.notifyOnOfflineCap })
                    }
                  >
                    <span>{MICROCOPY.reminders.offlineCapLabel}</span>
                  </TactileButton>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <TactileButton
                    variant="ghost"
                    size="sm"
                    data-testid="settings-reminders-test-btn"
                    onClick={() => {
                      void scheduleExpeditionNotification({
                        title: 'Colony reminder active',
                        body: 'Opt-in expedition and refiner reminders are armed.',
                        delaySec: 15,
                        enabled: true,
                        categoryEnabled: true,
                      });
                      pushToast('Scheduled opt-in reminder test (ID 1001)', 'success');
                    }}
                  >
                    <span>{MICROCOPY.reminders.testBtn}</span>
                  </TactileButton>
                  <TactileButton
                    variant="ghost"
                    size="sm"
                    data-testid="settings-reminders-clear-btn"
                    onClick={() => {
                      void cancelAllColonyNotifications();
                      pushToast(MICROCOPY.notices.remindersDisabled, 'neutral');
                    }}
                  >
                    <span>{MICROCOPY.reminders.cancelAllBtn}</span>
                  </TactileButton>
                </div>
              </div>
            )}
          </div>

          {/* Platform & Android 16 Packaging Strip */}
          <div
            data-testid="settings-platform-strip"
            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] px-3.5 py-2.5 text-xs"
          >
            <div className="flex items-center gap-2 font-semibold text-[var(--color-ink-primary)]">
              <Smartphone className="h-4 w-4 text-[var(--color-accent-bio)]" />
              <span>
                {getPlatformKind() === 'android'
                  ? MICROCOPY.platform.androidBadge
                  : MICROCOPY.platform.webBadge}
              </span>
            </div>
            <span className="text-[11px] text-[var(--color-ink-secondary)]">
              {getPlayBillingStatus().enabled
                ? `Play Billing ${getPlayBillingStatus().targetLibraryVersion}`
                : MICROCOPY.platform.billingNote}
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3.5">
            <div>
              <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                {MICROCOPY.sheets.legalTitle}
              </div>
              <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                {MICROCOPY.sheets.legalSubtitle}
              </p>
            </div>
            <TactileButton
              variant="secondary"
              size="sm"
              data-testid="open-credits-legal-btn"
              dataTip={MICROCOPY.tooltips.legalTab}
              onClick={() => useSimStore.getState().ui.openDrawer('legal')}
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--color-accent-bio)]" />
              <span>{MICROCOPY.sheets.openLegal}</span>
            </TactileButton>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3.5">
            <div>
              <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                {MICROCOPY.sheets.cleanUnusedLabel}
              </div>
              <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                {(usage.filesBytes / (1024 * 1024)).toFixed(2)} MB across {usage.fileCount} files ·{' '}
                {usage.thumbCount} thumbs
              </p>
            </div>
            <TactileButton
              variant="secondary"
              size="sm"
              data-testid="clean-unused-btn"
              dataTip={MICROCOPY.tooltips.cleanUnused}
              onClick={() => {
                void cleanUnusedStorage().then(() => getVaultStorageUsageBytes().then(setUsage));
              }}
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{MICROCOPY.sheets.cleanUnusedBtn}</span>
            </TactileButton>
          </div>

          <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3.5">
            <div>
              <div className="text-sm font-semibold text-[var(--color-ink-primary)]">
                {MICROCOPY.sheets.confirmResetLabel}
              </div>
              <p className="mt-0.5 text-xs text-[var(--color-ink-secondary)]">
                {MICROCOPY.sheets.confirmResetHelp}
              </p>
            </div>
            <TactileButton
              variant={settings.confirmDestructiveActions ? 'primary' : 'secondary'}
              size="sm"
              role="switch"
              aria-checked={settings.confirmDestructiveActions}
              onClick={() =>
                updateSettings({
                  confirmDestructiveActions: !settings.confirmDestructiveActions,
                })
              }
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              <span>{settings.confirmDestructiveActions ? 'Protected' : '1-Tap'}</span>
            </TactileButton>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--color-border-subtle)] pt-3">
            <span className="text-xs text-[var(--color-ink-muted)]">
              Start fresh on this world seed
            </span>
            {confirmResetStep ? (
              <div className="flex items-center gap-2">
                <TactileButton
                  variant="ghost"
                  size="sm"
                  onClick={() => setConfirmResetStep(false)}
                >
                  <span>{MICROCOPY.hud.cancelAction}</span>
                </TactileButton>
                <TactileButton
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    setConfirmResetStep(false);
                    resetColony();
                    closeDrawer();
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>Confirm reset</span>
                </TactileButton>
              </div>
            ) : (
              <TactileButton
                variant="danger"
                size="sm"
                onClick={() => {
                  if (settings.confirmDestructiveActions) {
                    setConfirmResetStep(true);
                  } else {
                    resetColony();
                    closeDrawer();
                  }
                }}
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>{MICROCOPY.sheets.resetColony}</span>
              </TactileButton>
            )}
          </div>
        </div>
      )}

      {/* Persistent Quick Dev QA Launcher (always accessible cleanly in 1 tap from Settings) */}
      <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3">
        <div>
          <div className="text-xs font-semibold text-[var(--color-ink-primary)]">
            {MICROCOPY.qa.title}
          </div>
          <p className="text-[11px] text-[var(--color-ink-secondary)]">
            {MICROCOPY.qa.subtitle}
          </p>
        </div>
        <TactileButton
          variant="secondary"
          size="sm"
          data-testid="open-dev-qa-btn"
          dataTip={MICROCOPY.tooltips.qaTab}
          onClick={() => useSimStore.getState().ui.openDrawer('qa')}
        >
          <span>{MICROCOPY.sheets.openQa}</span>
        </TactileButton>
      </div>
    </div>
  );
}
