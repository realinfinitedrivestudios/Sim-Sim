import {
  Copy,
  Image as ImageIcon,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { MICROCOPY } from '../../data/microcopy';
import { EVO_TURRET_RECIPES, getDoctrineById, getRelicById } from '../../data/relicCatalog';
import { downloadBuildSummaryPng } from '../../services/buildCardExporter';
import { useSimStore } from '../../store/useSimStore';
import { TactileButton } from '../TactileButton';

export function SprintRecapModal() {
  const recap = useSimStore((s) => s.sprint.lastRunRecap);
  const dismissRunRecap = useSimStore((s) => s.sprint.dismissRunRecap);
  const colonyName = useSimStore((s) => s.world.colonyName);
  const pushToast = useSimStore((s) => s.ui.pushToast);

  if (!recap) return null;

  const doctrine = getDoctrineById(recap.doctrineId);
  const heading =
    recap.outcome === 'victory'
      ? MICROCOPY.sprintCombat.recapVictory
      : recap.outcome === 'extracted'
        ? MICROCOPY.sprintCombat.recapExtracted
        : MICROCOPY.sprintCombat.recapDefeat;

  const handleCopySeed = () => {
    if (navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(recap.runSeed);
    }
    pushToast(MICROCOPY.notices.runSeedCopied, 'success');
  };

  const handleShareBuild = () => {
    downloadBuildSummaryPng(recap, colonyName);
    pushToast(MICROCOPY.notices.buildCardReady, 'success');
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/65 p-3 backdrop-blur-sm"
      data-testid="sprint-recap-modal"
    >
      <div className="w-full max-w-xl rounded-3xl border border-[var(--color-border-strong)] bg-[var(--color-surface-elevated)] p-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              {recap.outcome === 'victory' ? (
                <Trophy className="h-5 w-5 text-[var(--color-accent-solar)]" />
              ) : (
                <Sparkles className="h-5 w-5 text-[var(--color-accent-cyan)]" />
              )}
              <h2 className="font-display text-xl font-bold text-[var(--color-ink-primary)]">
                {heading}
              </h2>
            </div>
            <p className="mt-1 text-xs text-[var(--color-ink-secondary)]">
              {doctrine.name} · Anomaly Heat {recap.heatLevel} · Seed {recap.runSeed}
            </p>
          </div>
          <span className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] px-2.5 py-1 font-numeric text-xs font-bold text-[var(--color-accent-solar)]">
            Wave {recap.waveReached}
          </span>
        </div>

        {/* Zero-Permadeath Reassurance */}
        <div className="mt-3 flex items-center gap-2 rounded-2xl border border-[var(--color-accent-bio)]/35 bg-[var(--color-accent-bio)]/10 px-3 py-2 text-xs text-[var(--color-accent-bio)]">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>{MICROCOPY.sprintCombat.recapSafeNote}</span>
        </div>

        {/* Earned Permanent Rewards */}
        <div className="mt-3 grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3 text-center">
            <div className="text-[11px] text-[var(--color-ink-muted)]">Ship Stars</div>
            <div className="mt-0.5 font-numeric text-lg font-bold text-[var(--color-accent-solar)]">
              +{recap.shipStarsEarned} ★
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3 text-center">
            <div className="text-[11px] text-[var(--color-ink-muted)]">Starlight</div>
            <div className="mt-0.5 font-numeric text-lg font-bold text-[var(--color-accent-starlight)]">
              +{recap.starlightEarned}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3 text-center">
            <div className="text-[11px] text-[var(--color-ink-muted)]">Credits</div>
            <div className="mt-0.5 font-numeric text-lg font-bold text-[var(--color-accent-bio)]">
              +{recap.creditsEarned.toLocaleString()}
            </div>
          </div>
        </div>

        {/* Cause of Loss & Actionable Tactical Tip */}
        <div className="mt-3 space-y-1.5 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] p-3 text-xs">
          <div className="font-semibold text-[var(--color-ink-primary)]">
            {recap.causeOfLoss}
          </div>
          <div className="text-[var(--color-ink-secondary)]">
            Tip: {recap.tacticalTip}
          </div>
          <div className="text-[11px] text-[var(--color-ink-muted)]">
            Bosses felled: {recap.bossesDefeated} · Duration: {recap.durationSec}s · Relics drafted: {recap.draftedRelicIds.length}
          </div>
        </div>

        {/* EVO & Relic Chips */}
        {(recap.evolvedTurretIds.length > 0 || recap.draftedRelicIds.length > 0) && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {recap.evolvedTurretIds.map((id) => {
              const r = EVO_TURRET_RECIPES.find((e) => e.id === id);
              return (
                <span
                  key={id}
                  className="rounded-lg border border-[var(--color-accent-solar)]/45 bg-[var(--color-accent-solar)]/15 px-2 py-0.5 text-[11px] font-semibold text-[var(--color-accent-solar)]"
                >
                  EVO · {r?.name ?? id}
                </span>
              );
            })}
            {recap.draftedRelicIds.slice(0, 6).map((id) => {
              const rel = getRelicById(id);
              return (
                <span
                  key={id}
                  className="rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-surface-base)] px-2 py-0.5 text-[11px] text-[var(--color-ink-secondary)]"
                >
                  {rel?.name ?? id}
                </span>
              );
            })}
          </div>
        )}

        {/* Action Row: <2s Retry, Share Build PNG, Copy Seed, Symmetrical Return */}
        <div className="mt-4 grid grid-cols-2 gap-2">
          <TactileButton
            variant="primary"
            size="md"
            dataTip="Launch a fresh sprint immediately"
            data-testid="recap-retry-btn"
            onClick={() => dismissRunRecap(true)}
          >
            <RotateCcw className="h-4 w-4" />
            <span>{MICROCOPY.sprintCombat.retrySprint}</span>
          </TactileButton>
          <TactileButton
            variant="secondary"
            size="md"
            dataTip="Return to your peaceful city view"
            data-testid="recap-return-btn"
            onClick={() => dismissRunRecap(false)}
          >
            <span>{MICROCOPY.sprintCombat.returnToCity}</span>
          </TactileButton>
          <TactileButton
            variant="secondary"
            size="sm"
            dataTip="Download a 1200x675 offline PNG Build Summary Card"
            data-testid="recap-share-png-btn"
            onClick={handleShareBuild}
          >
            <ImageIcon className="h-3.5 w-3.5 text-[var(--color-accent-cyan)]" />
            <span>{MICROCOPY.sprintCombat.shareBuild}</span>
          </TactileButton>
          <TactileButton
            variant="secondary"
            size="sm"
            dataTip="Copy this sprint run seed to replay or share"
            data-testid="recap-copy-seed-btn"
            onClick={handleCopySeed}
          >
            <Copy className="h-3.5 w-3.5 text-[var(--color-accent-solar)]" />
            <span>{MICROCOPY.sprintCombat.copyRunSeed}</span>
          </TactileButton>
        </div>
      </div>
    </div>
  );
}
