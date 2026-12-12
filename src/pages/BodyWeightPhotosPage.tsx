import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useForge } from '../context/ForgeContext';
import {
  formatFullDate,
  formatShortDate,
  getTodayDateStr,
  offsetDateStr,
} from '../data/seedData';
import { sheetBackdropVariants, sheetPanelVariants } from '../lib/motion';
import type { ProgressPhoto } from '../types/forge';
import { MaterialIcon } from '../components/MaterialIcon';
import { ResilientImage } from '../components/ResilientImage';

interface BodyWeightPhotosPageProps {
  onOpenLogWeight: () => void;
  addPhotoSignal: number;
}

type ChartRange = '1M' | '3M' | '6M' | 'All';

export const BodyWeightPhotosPage: React.FC<BodyWeightPhotosPageProps> = ({
  onOpenLogWeight,
  addPhotoSignal,
}) => {
  const {
    profile,
    weightLogs,
    progressPhotos,
    addProgressPhoto,
    deleteWeightLog,
    deleteProgressPhoto,
    resolvePhotoUrl,
  } = useForge();

  const todayStr = getTodayDateStr();
  const [range, setRange] = useState<ChartRange>('3M');
  const [addPhotoOpen, setAddPhotoOpen] = useState(false);
  const [comparePhoto, setComparePhoto] = useState<ProgressPhoto | null>(null);

  // Add photo modal state
  const [photoWeight, setPhotoWeight] = useState(
    profile.currentWeightKg > 0 ? profile.currentWeightKg.toFixed(1) : '',
  );
  const [photoNote, setPhotoNote] = useState('');
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState('');
  const [savingPhoto, setSavingPhoto] = useState(false);

  useEffect(() => {
    if (addPhotoSignal > 0) {
      setPhotoWeight(
        profile.currentWeightKg > 0 ? profile.currentWeightKg.toFixed(1) : '',
      );
      setPhotoPreviewUrl('');
      setAddPhotoOpen(true);
    }
  }, [addPhotoSignal, profile.currentWeightKg]);

  const sortedLogsDesc = useMemo(
    () =>
      [...weightLogs].sort((a, b) => b.dateStr.localeCompare(a.dateStr)),
    [weightLogs],
  );

  const rangeLogsAsc = useMemo(() => {
    const asc = [...sortedLogsDesc].reverse();
    if (range === '1M') {
      const cutoff = offsetDateStr(todayStr, -30);
      return asc.filter((l) => l.dateStr >= cutoff);
    }
    if (range === '3M') {
      const cutoff = offsetDateStr(todayStr, -90);
      return asc.filter((l) => l.dateStr >= cutoff);
    }
    if (range === '6M') {
      const cutoff = offsetDateStr(todayStr, -180);
      return asc.filter((l) => l.dateStr >= cutoff);
    }
    return asc;
  }, [range, sortedLogsDesc, todayStr]);

  const currentWeight =
    sortedLogsDesc[0]?.weightKg ?? profile.currentWeightKg;
  const hasWeight = currentWeight > 0;
  const startWeight = rangeLogsAsc[0]?.weightKg ?? currentWeight;
  const totalDelta =
    rangeLogsAsc.length >= 2
      ? Number((currentWeight - startWeight).toFixed(1))
      : 0;
  const sevenDayAvg = useMemo(() => {
    const slice = sortedLogsDesc.slice(0, 4);
    if (slice.length === 0) return 0;
    const sum = slice.reduce((acc, w) => acc + w.weightKg, 0);
    return Number((sum / slice.length).toFixed(1));
  }, [sortedLogsDesc]);

  const chartGeometry = useMemo(() => {
    if (rangeLogsAsc.length < 2) return null;
    const pts = rangeLogsAsc;
    const minW = Math.min(...pts.map((p) => p.weightKg)) - 0.3;
    const maxW = Math.max(...pts.map((p) => p.weightKg)) + 0.3;
    const span = Math.max(0.5, maxW - minW);

    const coords = pts.map((p, idx) => {
      const x = 8 + (idx / (pts.length - 1)) * 304;
      const norm = (p.weightKg - minW) / span;
      const y = 88 - norm * 68;
      return {
        x: Number(x.toFixed(1)),
        y: Number(y.toFixed(1)),
        label: formatShortDate(p.dateStr),
        weightKg: p.weightKg,
      };
    });

    const polyline = coords.map((c) => `${c.x},${c.y}`).join(' ');
    const area = `M ${coords[0].x},${coords[0].y} ${coords
      .slice(1)
      .map((c) => `L ${c.x},${c.y}`)
      .join(' ')} L ${coords[coords.length - 1].x},108 L ${coords[0].x},108 Z`;

    return { coords, polyline, area };
  }, [rangeLogsAsc]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreviewUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSavePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsedW = parseFloat(photoWeight);
    if (Number.isNaN(parsedW) || parsedW < 20 || parsedW > 400 || !photoPreviewUrl) {
      return;
    }
    setSavingPhoto(true);
    try {
      await addProgressPhoto({
        weightKg: parsedW,
        note: photoNote || 'Progress check-in',
        imageUrl: photoPreviewUrl,
        dateStr: todayStr,
      });
      setAddPhotoOpen(false);
      setPhotoNote('');
      setPhotoPreviewUrl('');
    } finally {
      setSavingPhoto(false);
    }
  };

  const displayPhotos = useMemo(() => {
    const sorted = [...progressPhotos].sort((a, b) =>
      b.dateStr.localeCompare(a.dateStr),
    );
    if (sorted.length === 2) {
      return [sorted[1], sorted[0]];
    }
    return sorted;
  }, [progressPhotos]);

  const latestPhotoId = useMemo(() => {
    const sorted = [...progressPhotos].sort((a, b) =>
      b.dateStr.localeCompare(a.dateStr),
    );
    return sorted[0]?.id;
  }, [progressPhotos]);

  return (
    <div className="flex flex-col">
      {/* Top Header */}
      <header className="px-page-margin pt-gutter-xl pb-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-md text-dark-on-surface-variant">
            Body Composition
          </span>
          <h1 className="font-headline text-headline-lg-mobile text-dark-on-surface">
            Weight &amp; Photos
          </h1>
        </div>

        <button
          type="button"
          onClick={onOpenLogWeight}
          className="min-h-[44px] inline-flex items-center gap-gutter-xs rounded-full bg-lime-accent text-on-lime-accent px-gutter-md py-gutter-sm shrink-0 transition-transform duration-state-change ease-state-change active:scale-95 whitespace-nowrap"
        >
          <MaterialIcon name="add" className="text-label-lg" />
          <span className="font-label text-label-md">Log kg</span>
        </button>
      </header>

      {/* Main Content */}
      <main className="px-page-margin grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left Column: Weight Trend Chart + Weight History */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-lg">
          {/* Weight Trend Chart Card */}
          <section aria-label="Weight trend chart">
            <article className="rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-lg flex flex-col gap-gutter-md">
              <header className="flex items-start justify-between gap-gutter-sm">
                <div className="flex flex-col gap-gutter-xs">
                  <span className="font-label text-label-md text-dark-on-surface-variant">
                    Current Weight
                  </span>
                  <div className="flex items-baseline gap-gutter-sm">
                    <span className="font-headline text-display-lg-mobile text-dark-on-surface tabular-nums">
                      {hasWeight ? `${currentWeight.toFixed(1)} kg` : '— kg'}
                    </span>
                    <span className="font-mono text-mono-sm rounded-full bg-dark-secondary-container text-dark-primary px-gutter-sm py-gutter-xs tabular-nums">
                      {totalDelta > 0 ? `+${totalDelta}` : totalDelta} kg
                    </span>
                  </div>
                  <span className="font-label text-label-sm text-dark-on-surface-variant">
                    {hasWeight && rangeLogsAsc[0]
                      ? `7-day avg: ${sevenDayAvg.toFixed(1)} kg · Since ${formatShortDate(rangeLogsAsc[0].dateStr)}`
                      : 'No weigh-ins recorded yet'}
                  </span>
                </div>
              </header>

              {/* Range Filter Chips */}
              <div
                className="flex items-center gap-gutter-xs"
                role="group"
                aria-label="Chart range"
              >
                {(['1M', '3M', '6M', 'All'] as const).map((r) => {
                  const active = range === r;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setRange(r)}
                      className={`min-h-[36px] rounded-full px-gutter-md py-gutter-xs font-mono text-mono-sm transition-colors ${
                        active
                          ? 'bg-dark-secondary-container border border-dark-primary text-dark-primary'
                          : 'bg-dark-surface-container-low border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface'
                      }`}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>

              {/* SVG Weight Trend Line */}
              {chartGeometry ? (
                <div className="flex flex-col gap-gutter-xs">
                  <svg
                    viewBox="0 0 320 110"
                    className="w-full h-28"
                    fill="none"
                    aria-label="Weight history chart"
                  >
                    <defs>
                      <linearGradient id="weightArea" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="0%"
                          stopColor="#2EE59D"
                          stopOpacity="0.28"
                        />
                        <stop
                          offset="100%"
                          stopColor="#2EE59D"
                          stopOpacity="0"
                        />
                      </linearGradient>
                    </defs>
                    <line
                      x1="0"
                      y1="22"
                      x2="320"
                      y2="22"
                      stroke="#3C4A41"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <line
                      x1="0"
                      y1="58"
                      x2="320"
                      y2="58"
                      stroke="#3C4A41"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <line
                      x1="0"
                      y1="94"
                      x2="320"
                      y2="94"
                      stroke="#3C4A41"
                      strokeDasharray="4 4"
                      strokeWidth="1"
                    />
                    <path d={chartGeometry.area} fill="url(#weightArea)" />
                    <polyline
                      points={chartGeometry.polyline}
                      stroke="#B4F83A"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {chartGeometry.coords.map((pt, idx) => {
                      const isLast = idx === chartGeometry.coords.length - 1;
                      if (isLast) {
                        return (
                          <circle
                            key={`${pt.x}-${pt.y}`}
                            cx={pt.x}
                            cy={pt.y}
                            r="5"
                            fill="#B4F83A"
                            stroke="#0D1510"
                            strokeWidth="2"
                          />
                        );
                      }
                      if (
                        idx === 0 ||
                        idx === Math.floor(chartGeometry.coords.length / 2)
                      ) {
                        return (
                          <circle
                            key={`${pt.x}-${pt.y}`}
                            cx={pt.x}
                            cy={pt.y}
                            r="4"
                            fill="#2EE59D"
                          />
                        );
                      }
                      return null;
                    })}
                  </svg>

                  <div className="flex items-center justify-between text-dark-on-surface-variant">
                    <span className="font-mono text-mono-sm tabular-nums">
                      {chartGeometry.coords[0]?.label} ·{' '}
                      {chartGeometry.coords[0]?.weightKg.toFixed(1)}
                    </span>
                    {chartGeometry.coords.length >= 3 && (
                      <span className="font-mono text-mono-sm tabular-nums">
                        {
                          chartGeometry.coords[
                            Math.floor(chartGeometry.coords.length / 2)
                          ]?.label
                        }{' '}
                        ·{' '}
                        {chartGeometry.coords[
                          Math.floor(chartGeometry.coords.length / 2)
                        ]?.weightKg.toFixed(1)}
                      </span>
                    )}
                    <span className="font-mono text-mono-sm text-lime-accent tabular-nums">
                      {chartGeometry.coords[chartGeometry.coords.length - 1]?.label}{' '}
                      ·{' '}
                      {chartGeometry.coords[
                        chartGeometry.coords.length - 1
                      ]?.weightKg.toFixed(1)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-lg bg-dark-surface-container-low border border-dashed border-dark-outline-variant p-gutter-lg text-center flex flex-col items-center gap-gutter-xs">
                  <MaterialIcon
                    name="show_chart"
                    className="text-headline-md text-dark-primary"
                  />
                  <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                    {rangeLogsAsc.length === 1
                      ? `Baseline ${rangeLogsAsc[0].weightKg.toFixed(1)} kg logged. Add one more weigh-in to plot your trend.`
                      : 'Log at least 2 weigh-ins to plot your body weight trend.'}
                  </p>
                </div>
              )}
            </article>
          </section>

          {/* Weight Change History Log */}
          <section
            aria-label="Weight history log"
            className="flex flex-col gap-gutter-sm"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                Weight History
              </h2>
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                {sortedLogsDesc.length} entries
              </span>
            </div>

            {sortedLogsDesc.length === 0 ? (
              <article className="rounded-lg bg-dark-surface-container border border-dashed border-dark-outline-variant p-gutter-lg text-center">
                <p className="font-body text-body-md text-dark-on-surface-variant">
                  No weight entries yet. Tap Log kg to save your starting weight.
                </p>
              </article>
            ) : (
              <article className="rounded-lg bg-dark-surface-container border border-dark-outline-variant divide-y divide-dark-outline-variant/60">
                {sortedLogsDesc.map((entry) => (
                  <div
                    key={entry.id}
                    className="px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm"
                  >
                    <div className="flex flex-col min-w-0">
                      <span className="font-headline text-title-md text-dark-on-surface tabular-nums">
                        {entry.weightKg.toFixed(1)} kg
                      </span>
                      <span className="font-label text-label-sm text-dark-on-surface-variant truncate">
                        {formatFullDate(entry.dateStr)} · {entry.timeStr}
                        {entry.note ? ` · ${entry.note}` : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-gutter-xs shrink-0">
                      <span
                        className={`font-mono text-mono-sm rounded-full px-gutter-sm py-gutter-xs tabular-nums ${
                          entry.deltaKg < 0
                            ? 'bg-dark-secondary-container text-dark-primary'
                            : 'bg-dark-surface-container-high text-dark-on-surface-variant'
                        }`}
                      >
                        {entry.deltaKg > 0
                          ? `+${entry.deltaKg.toFixed(1)}`
                          : entry.deltaKg.toFixed(1)}{' '}
                        kg
                      </span>
                      <button
                        type="button"
                        aria-label={`Delete ${entry.weightKg.toFixed(1)} kg entry`}
                        onClick={() => void deleteWeightLog(entry.id)}
                        className="w-8 h-8 rounded-full flex items-center justify-center text-dark-on-surface-variant hover:text-dark-error"
                      >
                        <MaterialIcon name="delete_outline" className="text-label-lg" />
                      </button>
                    </div>
                  </div>
                ))}
              </article>
            )}
          </section>
        </div>

        {/* Right Column: Dated Progress Photos Comparison */}
        <section
          aria-label="Progress photos"
          className="lg:col-span-5 flex flex-col gap-gutter-md"
        >
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex flex-col">
              <h2 className="font-headline text-title-lg text-dark-on-surface">
                Progress Photos
              </h2>
              <span className="font-label text-label-sm text-dark-on-surface-variant">
                {displayPhotos.length > 0
                  ? 'Tap any check-in to compare'
                  : 'Visual physique log'}
              </span>
            </div>

            <button
              type="button"
              onClick={() => {
                setPhotoWeight(
                  currentWeight > 0 ? currentWeight.toFixed(1) : '',
                );
                setPhotoPreviewUrl('');
                setAddPhotoOpen(true);
              }}
              className="min-h-[40px] inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface px-gutter-md py-gutter-xs hover:bg-dark-surface-container-highest whitespace-nowrap shrink-0"
            >
              <MaterialIcon
                name="photo_camera"
                className="text-label-lg text-lime-accent"
              />
              <span className="font-label text-label-md">Add Photo</span>
            </button>
          </div>

          {displayPhotos.length === 0 ? (
            <article className="rounded-lg bg-dark-surface-container border border-dashed border-dark-outline-variant p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
              <div className="w-12 h-12 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-dark-primary">
                <MaterialIcon name="photo_camera" className="text-headline-md" />
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <h3 className="font-headline text-title-md text-dark-on-surface">
                  No Progress Photos Yet
                </h3>
                <p className="font-body text-body-md text-dark-on-surface-variant text-pretty">
                  Upload dated check-in photos to track physique changes alongside your weight.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setPhotoWeight(
                    currentWeight > 0 ? currentWeight.toFixed(1) : '',
                  );
                  setPhotoPreviewUrl('');
                  setAddPhotoOpen(true);
                }}
                className="min-h-[44px] inline-flex items-center gap-gutter-xs rounded-full bg-lime-accent text-on-lime-accent px-gutter-lg py-gutter-sm font-label text-label-md"
              >
                <MaterialIcon name="add" className="text-label-lg" />
                <span>Add Check-In (+20 XP)</span>
              </button>
            </article>
          ) : (
            <div className="grid grid-cols-2 gap-gutter-md items-stretch">
              {displayPhotos.map((ph) => {
                const isLatest = ph.id === latestPhotoId;
                return (
                  <button
                    key={ph.id}
                    type="button"
                    onClick={() => setComparePhoto(ph)}
                    className={`text-left rounded-lg bg-dark-surface-container overflow-hidden flex flex-col transition-transform active:scale-[0.99] ${
                      isLatest
                        ? 'border-2 border-lime-accent'
                        : 'border border-dark-outline-variant'
                    }`}
                  >
                    <div className="relative h-44 w-full bg-dark-surface-container-low">
                      <ResilientImage
                        src={resolvePhotoUrl(ph.imageUrl)}
                        alt={`Progress check-in on ${ph.label} at ${ph.weightKg} kg`}
                        fallbackIcon="photo_camera"
                        fallbackLabel={ph.label}
                        className="w-full h-full object-cover"
                      />
                      {isLatest && (
                        <div className="absolute top-gutter-sm right-gutter-sm">
                          <span className="font-label text-label-sm rounded-full bg-lime-accent text-on-lime-accent px-gutter-sm py-gutter-xs">
                            Latest
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-dark-surface-dim/95 to-transparent p-gutter-sm flex items-center justify-between">
                        <span className="font-mono text-mono-sm text-dark-on-surface tabular-nums">
                          {ph.label}
                        </span>
                        <span
                          className={`font-mono text-mono-sm tabular-nums ${
                            isLatest
                              ? 'text-lime-accent'
                              : 'text-dark-on-surface-variant'
                          }`}
                        >
                          {ph.weightKg.toFixed(1)} kg
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      {/* Add Progress Photo Modal */}
      <AnimatePresence>
        {addPhotoOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Add progress check-in photo"
            variants={sheetBackdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-dark-surface-dim/80 backdrop-blur-sm"
            onClick={() => setAddPhotoOpen(false)}
          >
            <motion.form
              onSubmit={handleSavePhoto}
              variants={sheetPanelVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[430px] rounded-t-xl sm:rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
            >
            <header className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-dark-primary">
                  +20 XP Check-In
                </span>
                <h2 className="font-headline text-headline-md text-dark-on-surface">
                  Add Progress Photo
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close add photo modal"
                onClick={() => setAddPhotoOpen(false)}
                className="w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-dark-on-surface"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </header>

            <div className="flex items-center gap-gutter-md">
              <div className="w-20 h-24 rounded-md overflow-hidden border border-dark-outline-variant shrink-0 bg-dark-surface-container-low flex items-center justify-center">
                {photoPreviewUrl ? (
                  <ResilientImage
                    src={photoPreviewUrl}
                    alt="Check-in preview"
                    fallbackIcon="photo_camera"
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <MaterialIcon
                    name="photo_camera"
                    className="text-headline-md text-dark-on-surface-variant"
                  />
                )}
              </div>
              <div className="flex flex-col gap-gutter-xs flex-1">
                <label
                  htmlFor="photo-upload-input"
                  className="min-h-[40px] inline-flex items-center justify-center gap-2 rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-4 py-2 font-label text-label-md text-dark-on-surface cursor-pointer hover:bg-dark-surface-container-highest"
                >
                  <MaterialIcon
                    name="photo_camera"
                    className="text-label-lg text-lime-accent"
                  />
                  <span>{photoPreviewUrl ? 'Change Photo' : 'Choose Photo'}</span>
                </label>
                <input
                  id="photo-upload-input"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
                <span className="font-label text-label-sm text-dark-on-surface-variant">
                  Dated {formatShortDate(todayStr)}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="photo-weight"
                className="font-label text-label-md text-dark-on-surface-variant"
              >
                Check-In Weight (kg)
              </label>
              <input
                id="photo-weight"
                type="number"
                step="0.1"
                min="20"
                max="400"
                required
                placeholder="70.0"
                value={photoWeight}
                onChange={(e) => setPhotoWeight(e.target.value)}
                className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-mono text-title-md px-gutter-md py-gutter-sm tabular-nums focus:border-lime-accent focus:outline-none"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label
                htmlFor="photo-note"
                className="font-label text-label-md text-dark-on-surface-variant"
              >
                Check-In Note
              </label>
              <input
                id="photo-note"
                type="text"
                maxLength={140}
                value={photoNote}
                onChange={(e) => setPhotoNote(e.target.value)}
                placeholder="Morning lighting, fasted check-in"
                className="w-full rounded-md bg-dark-surface-container-high border border-dark-outline-variant text-dark-on-surface font-body text-body-md px-gutter-md py-gutter-sm focus:border-lime-accent focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingPhoto || !photoPreviewUrl}
              className="min-h-[48px] w-full rounded-full bg-gradient-to-r from-lime-accent to-dark-primary-container text-on-lime-accent py-gutter-md px-gutter-xl font-label text-label-lg transition-transform active:scale-95 disabled:opacity-60"
            >
              {savingPhoto
                ? 'Saving…'
                : !photoPreviewUrl
                  ? 'Select a Photo First'
                  : 'Save Check-In (+20 XP)'}
            </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Photo Comparison Modal */}
      <AnimatePresence>
        {comparePhoto && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Compare progress check-ins"
            variants={sheetBackdropVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="fixed inset-0 z-50 flex items-center justify-center bg-dark-surface-dim/85 backdrop-blur-sm p-4"
            onClick={() => setComparePhoto(null)}
          >
            <motion.div
              variants={sheetPanelVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-xl bg-dark-surface-container border border-dark-outline-variant p-gutter-xl flex flex-col gap-gutter-md"
            >
            <header className="flex items-center justify-between">
              <div className="flex flex-col">
                <span className="font-label text-label-sm text-dark-primary">
                  {displayPhotos.length > 1 ? 'Side-by-Side Comparison' : 'Progress Check-In'}
                </span>
                <h2 className="font-headline text-headline-md text-dark-on-surface">
                  {comparePhoto.label} · {comparePhoto.weightKg.toFixed(1)} kg
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close comparison"
                onClick={() => setComparePhoto(null)}
                className="w-11 h-11 rounded-full bg-dark-surface-container-high border border-dark-outline-variant flex items-center justify-center text-dark-on-surface"
              >
                <MaterialIcon name="close" className="text-title-md" />
              </button>
            </header>

            <div
              className={`grid gap-gutter-md ${
                displayPhotos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {displayPhotos.slice(0, 2).map((p) => (
                <div
                  key={p.id}
                  className={`rounded-lg overflow-hidden bg-dark-surface-container-low ${
                    p.id === comparePhoto.id
                      ? 'border-2 border-lime-accent'
                      : 'border border-dark-outline-variant'
                  }`}
                >
                  <div className="h-56 w-full">
                    <ResilientImage
                      src={resolvePhotoUrl(p.imageUrl)}
                      alt={`${p.label} check-in`}
                      fallbackIcon="photo_camera"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-gutter-sm flex items-center justify-between">
                    <span className="font-mono text-mono-sm text-dark-on-surface">
                      {p.label}
                    </span>
                    <span className="font-mono text-mono-sm text-lime-accent tabular-nums">
                      {p.weightKg.toFixed(1)} kg
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {comparePhoto.note ? (
              <p className="font-body text-body-md text-dark-on-surface-variant">
                {comparePhoto.note}
              </p>
            ) : null}

            <button
              type="button"
              onClick={async () => {
                const targetId = comparePhoto.id;
                setComparePhoto(null);
                await deleteProgressPhoto(targetId);
              }}
              className="min-h-[40px] self-end inline-flex items-center gap-gutter-xs rounded-full bg-dark-surface-container-high border border-dark-outline-variant px-gutter-md py-gutter-xs font-label text-label-sm text-dark-error hover:border-dark-error"
            >
              <MaterialIcon name="delete_outline" className="text-label-lg" />
              <span>Delete Photo</span>
            </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
