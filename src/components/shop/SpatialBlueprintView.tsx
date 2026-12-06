import React, { useMemo, useRef, useState } from 'react';
import {
  Crosshair,
  Flame,
  Layers,
  Maximize2,
  PackageCheck,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { AreaSnapshot, MachineSnapshot, PartSnapshot, ShopSnapshot, TimelineIndex } from '../../engine/replayEngine';
import { formatDurationCompact } from '../../engine/replayEngine';
import { getHeatBorderStyle, getHeatColorHex, getPartTypeStyle } from '../../utils/visualTokens';

interface SpatialBlueprintViewProps {
  index: TimelineIndex;
  snapshot: ShopSnapshot;
  selectedPartId: string | null;
  selectedMachineId: string | null;
  filterOrderId: string;
  filterTypeId: string;
  showHeatmap: boolean;
  onSelectPart: (partId: string) => void;
  onSelectMachine: (machineId: string) => void;
}

interface AreaCoord {
  x: number;
  y: number;
  w: number;
  h: number;
  cx: number;
  cy: number;
}

const STAGE_WIDTH = 1320;
const STAGE_HEIGHT = 640;

export const SpatialBlueprintView: React.FC<SpatialBlueprintViewProps> = ({
  index,
  snapshot,
  selectedPartId,
  selectedMachineId,
  filterOrderId,
  filterTypeId,
  showHeatmap,
  onSelectPart,
  onSelectMachine,
}) => {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [focusedAreaId, setFocusedAreaId] = useState<string | null>(null);
  const [highlightedTypeId, setHighlightedTypeId] = useState<string | null>(null);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  const sortedAreas = useMemo(
    () => [...snapshot.areas].sort((a, b) => a.area.routeStep - b.area.routeStep),
    [snapshot.areas]
  );

  const allTypeIds = useMemo(
    () => index.dataset.partTypes.map((pt) => pt.id),
    [index.dataset.partTypes]
  );

  // Compute deterministic two-tier architectural floor coordinates from catalog areas
  const areaCoords = useMemo(() => {
    const map = new Map<string, AreaCoord>();
    const count = sortedAreas.length;
    // Arrange in an ergonomic U-flow / staggered line so bypass arcs are crystal clear:
    // Row 1 (y=48): steps 1..4 (Токарная, Фрезерная, Термообработка, Слесарная)
    // Row 2 (y=364): steps 5..7 (Испытательная, Контроль, Склад ГП)
    const topCount = Math.min(4, Math.ceil(count / 2) + (count === 7 ? 0 : 0));
    const cardW = 286;
    const cardH = 242;
    const gapX = 36;

    sortedAreas.forEach((aSnap, idx) => {
      if (idx < topCount) {
        const x = 34 + idx * (cardW + gapX);
        const y = 52;
        map.set(aSnap.area.areaId, { x, y, w: cardW, h: cardH, cx: x + cardW / 2, cy: y + cardH / 2 });
      } else {
        const bottomIdx = idx - topCount;
        const bottomCount = count - topCount;
        const totalBottomW = bottomCount * cardW + Math.max(0, bottomCount - 1) * gapX;
        const startX = Math.max(34, (STAGE_WIDTH - totalBottomW) / 2);
        const x = startX + bottomIdx * (cardW + gapX);
        const y = 368;
        map.set(aSnap.area.areaId, { x, y, w: cardW, h: cardH, cx: x + cardW / 2, cy: y + cardH / 2 });
      }
    });
    return map;
  }, [sortedAreas]);

  const selectedPart = selectedPartId ? snapshot.partsById.get(selectedPartId) ?? null : null;
  const activeRouteTypeId = selectedPart?.typeId ?? (filterTypeId !== 'all' ? filterTypeId : highlightedTypeId);

  // Build route polylines for all part types so user sees bypass topology explicitly
  const routeLines = useMemo(() => {
    return index.dataset.partTypes.map((pt, ptIdx) => {
      const style = getPartTypeStyle(pt.id, allTypeIds);
      const offsetY = (ptIdx - 1) * 10;
      const segments: Array<{
        fromId: string;
        toId: string;
        d: string;
        isBypass: boolean;
      }> = [];

      for (let i = 0; i < pt.route.length - 1; i++) {
        const fromId = pt.route[i].areaId;
        const toId = pt.route[i + 1].areaId;
        const from = areaCoords.get(fromId);
        const to = areaCoords.get(toId);
        if (!from || !to) continue;

        const fromStep = index.areasById.get(fromId)?.routeStep ?? i;
        const toStep = index.areasById.get(toId)?.routeStep ?? i + 1;
        const isBypass = toStep - fromStep > 1;

        let d = '';
        const sameRow = Math.abs(from.y - to.y) < 20;
        if (sameRow && !isBypass) {
          const x1 = from.x + from.w;
          const y1 = from.cy + offsetY;
          const x2 = to.x;
          const y2 = to.cy + offsetY;
          d = `M ${x1} ${y1} L ${x2} ${y2}`;
        } else if (sameRow && isBypass) {
          // Elevated bypass bus cleanly routing over skipped area (e.g., тип-2 bypassing печь)
          const x1 = from.cx + offsetY * 1.4;
          const y1 = from.y;
          const x2 = to.cx + offsetY * 1.4;
          const y2 = to.y;
          const archY = from.y - 30 - ptIdx * 7;
          d = `M ${x1} ${y1} L ${x1} ${archY} L ${x2} ${archY} L ${x2} ${y2}`;
        } else {
          // Cross-row routing through central bus corridor (y ~ 328)
          const corridorY = 322 + offsetY;
          const x1 = from.cx + offsetY * 1.2;
          const y1 = from.y + from.h;
          const x2 = to.cx + offsetY * 1.2;
          const y2 = to.y;
          d = `M ${x1} ${y1} L ${x1} ${corridorY} L ${x2} ${corridorY} L ${x2} ${y2}`;
        }

        segments.push({ fromId, toId, d, isBypass });
      }

      return { partType: pt, style, segments };
    });
  }, [index.dataset.partTypes, index.areasById, allTypeIds, areaCoords]);

  const focusOnArea = (areaId: string, targetZoom = 1.65) => {
    const coord = areaCoords.get(areaId);
    const vp = viewportRef.current;
    if (!coord || !vp) return;
    const vpW = vp.clientWidth;
    const vpH = vp.clientHeight;
    const nextPanX = vpW / 2 - coord.cx * targetZoom;
    const nextPanY = vpH / 2 - coord.cy * targetZoom;
    setZoom(targetZoom);
    setPan({ x: nextPanX, y: nextPanY });
    setFocusedAreaId(areaId);
  };

  const resetCamera = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setFocusedAreaId(null);
  };

  const handleWheel: React.WheelEventHandler<HTMLDivElement> = (e) => {
    if (!e.ctrlKey && !e.metaKey && Math.abs(e.deltaY) < 4) return;
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.14 : 0.14;
    setZoom((z) => Number(Math.max(0.65, Math.min(2.6, z + delta)).toFixed(2)));
  };

  const handleMouseDown: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if ((e.target as HTMLElement).closest('button')) return;
    setIsDragging(true);
    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y };
  };

  const handleMouseMove: React.MouseEventHandler<HTMLDivElement> = (e) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({ x: dragStartRef.current.panX + dx, y: dragStartRef.current.panY + dy });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const partMatchesFilter = (p: PartSnapshot): boolean => {
    if (filterOrderId !== 'all' && p.orderId !== filterOrderId) return false;
    if (filterTypeId !== 'all' && p.typeId !== filterTypeId) return false;
    return true;
  };

  // Parts currently visually transitioning between areas
  const transitParts = useMemo(
    () =>
      snapshot.parts.filter(
        (p) =>
          p.previousAreaId &&
          p.previousAreaId !== p.areaId &&
          p.transitProgress > 0 &&
          p.transitProgress < 1 &&
          partMatchesFilter(p)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [snapshot.parts, filterOrderId, filterTypeId]
  );

  return (
    <div className="flex flex-col border border-slate-800 bg-[#0A0E17] overflow-hidden">
      {/* Spatial HUD Control Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-800 bg-[#0D121F]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono uppercase tracking-wider text-slate-400">
            Масштаб цеха
          </span>
          <div className="flex items-center border border-slate-800 bg-[#07090F]">
            <button
              type="button"
              onClick={resetCamera}
              className={`px-2.5 py-1 text-xs font-mono transition-colors ${
                zoom <= 1.05 && !focusedAreaId
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              100% Цех
            </button>
            <button
              type="button"
              onClick={() =>
                focusOnArea(focusedAreaId ?? snapshot.bottleneckAreaId ?? 'area-cnc-turn', 1.65)
              }
              className={`px-2.5 py-1 text-xs font-mono border-l border-slate-800 transition-colors ${
                zoom > 1.2 && zoom < 2.1
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              165% Участок
            </button>
            <button
              type="button"
              onClick={() =>
                focusOnArea(focusedAreaId ?? snapshot.bottleneckAreaId ?? 'area-heat', 2.35)
              }
              className={`px-2.5 py-1 text-xs font-mono border-l border-slate-800 transition-colors ${
                zoom >= 2.1
                  ? 'bg-cyan-500/20 text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              235% Станок
            </button>
          </div>

          <div className="flex items-center gap-1 ml-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Number(Math.max(0.65, z - 0.2).toFixed(2)))}
              title="Отдалить"
              className="p-1.5 border border-slate-800 bg-[#07090F] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-mono tabular-nums text-slate-300 w-12 text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Number(Math.min(2.6, z + 0.2).toFixed(2)))}
              title="Приблизить"
              className="p-1.5 border border-slate-800 bg-[#07090F] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetCamera}
              title="Сбросить вид"
              className="p-1.5 border border-slate-800 bg-[#07090F] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Route Topology Legend (Interactive hover to isolate part type route) */}
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[11px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1">
            <Layers className="w-3.5 h-3.5" /> Маршруты типов:
          </span>
          {index.dataset.partTypes.map((pt) => {
            const st = getPartTypeStyle(pt.id, allTypeIds);
            const active = activeRouteTypeId === pt.id;
            return (
              <button
                key={pt.id}
                type="button"
                onMouseEnter={() => setHighlightedTypeId(pt.id)}
                onMouseLeave={() => setHighlightedTypeId(null)}
                onClick={() =>
                  setHighlightedTypeId((prev) => (prev === pt.id ? null : pt.id))
                }
                className={`flex items-center gap-1.5 px-2 py-1 text-xs border transition-colors ${
                  active
                    ? `${st.bgClass} ${st.borderClass} ${st.textClass}`
                    : 'border-slate-800 bg-[#07090F] text-slate-400 hover:text-slate-200'
                }`}
              >
                <span
                  className="w-2.5 h-0.5 inline-block"
                  style={{ backgroundColor: st.accentHex }}
                />
                <span className="font-mono text-[11px]">{pt.id}</span>
                <span className="hidden xl:inline text-[11px] text-slate-400">
                  {pt.name} ({pt.route.length - 1} оп.)
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Interactive Zoomable Floor Stage */}
      <div
        ref={viewportRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        className={`relative w-full h-[640px] overflow-hidden blueprint-grid select-none ${
          isDragging ? 'cursor-grabbing' : 'cursor-grab'
        }`}
      >
        <div
          className="origin-top-left transition-transform duration-150 ease-out"
          style={{
            width: STAGE_WIDTH,
            height: STAGE_HEIGHT,
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          {/* SVG Orthogonal Routing Buses & Transit Particles */}
          <svg
            width={STAGE_WIDTH}
            height={STAGE_HEIGHT}
            className="absolute inset-0 pointer-events-none"
          >
            <defs>
              <filter id="neon-glow" x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Bypass corridor label */}
            <text
              x={38}
              y={18}
              fill="#64748b"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              ВЕРХНЯЯ ШИНА ОБХОДА (тип-2 обходит печь · тип-3 обходит фрезерную и испытания)
            </text>
            <text
              x={38}
              y={312}
              fill="#475569"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
            >
              МЕЖУЧАСТКОВЫЙ ПОТОК ДЕТАЛЕЙ
            </text>

            {/* Route bus paths */}
            {routeLines.map(({ partType, style, segments }) => {
              const isHighlighted = activeRouteTypeId === partType.id;
              const isDimmed = activeRouteTypeId !== null && !isHighlighted;
              return (
                <g key={partType.id}>
                  {segments.map((seg, sIdx) => (
                    <g key={`${partType.id}-${sIdx}`}>
                      <path
                        d={seg.d}
                        fill="none"
                        stroke={style.accentHex}
                        strokeWidth={isHighlighted ? 2.5 : 1.4}
                        strokeOpacity={isDimmed ? 0.12 : isHighlighted ? 0.92 : 0.35}
                        strokeDasharray={seg.isBypass ? '6 4' : undefined}
                        filter={isHighlighted ? 'url(#neon-glow)' : undefined}
                      />
                      {isHighlighted && (
                        <path
                          d={seg.d}
                          fill="none"
                          stroke="#ffffff"
                          strokeWidth={1.2}
                          strokeOpacity={0.75}
                          strokeDasharray="4 24"
                          className="animate-flow-dash"
                        />
                      )}
                    </g>
                  ))}
                </g>
              );
            })}

            {/* Animated in-transit part particles moving between stations */}
            {transitParts.map((part) => {
              const from = part.previousAreaId ? areaCoords.get(part.previousAreaId) : null;
              const to = areaCoords.get(part.areaId);
              if (!from || !to) return null;
              const t = part.transitProgress;
              const x = from.cx + (to.cx - from.cx) * t;
              const y = from.cy + (to.cy - from.cy) * t;
              const st = getPartTypeStyle(part.typeId, allTypeIds);
              return (
                <g key={`transit-${part.partId}`} transform={`translate(${x}, ${y})`}>
                  <circle r={11} fill={st.accentHex} fillOpacity={0.22} />
                  <circle r={5.5} fill={st.accentHex} stroke="#07090F" strokeWidth={1.5} />
                  <text
                    y={-12}
                    textAnchor="middle"
                    fill="#e2e8f0"
                    fontSize="9"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {part.partId}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Area Station Nodes */}
          {sortedAreas.map((areaSnap) => {
            const coord = areaCoords.get(areaSnap.area.areaId);
            if (!coord) return null;
            return (
              <AreaStationCard
                key={areaSnap.area.areaId}
                areaSnap={areaSnap}
                coord={coord}
                allTypeIds={allTypeIds}
                selectedPartId={selectedPartId}
                selectedMachineId={selectedMachineId}
                isInHighlightedRoute={
                  activeRouteTypeId
                    ? (index.partTypesById
                        .get(activeRouteTypeId)
                        ?.route.some((r) => r.areaId === areaSnap.area.areaId) ?? false)
                    : true
                }
                showHeatmap={showHeatmap}
                partMatchesFilter={partMatchesFilter}
                onSelectPart={onSelectPart}
                onSelectMachine={(mId) => {
                  onSelectMachine(mId);
                  focusOnArea(areaSnap.area.areaId, Math.max(zoom, 1.85));
                }}
                onFocusArea={() => focusOnArea(areaSnap.area.areaId, 1.7)}
              />
            );
          })}
        </div>

        {/* Bottom-left Quick Area Focus Strip */}
        <div className="absolute bottom-3 left-3 flex flex-wrap items-center gap-1.5 bg-[#07090F]/92 border border-slate-800 px-2.5 py-1.5">
          <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
            Фокус:
          </span>
          {sortedAreas.map((aSnap) => (
            <button
              key={aSnap.area.areaId}
              type="button"
              onClick={() => focusOnArea(aSnap.area.areaId, 1.75)}
              className={`px-2 py-0.5 text-[11px] font-mono border transition-colors ${
                focusedAreaId === aSnap.area.areaId
                  ? 'border-cyan-400 bg-cyan-500/20 text-cyan-200'
                  : aSnap.isBottleneck
                    ? 'border-orange-500/70 bg-orange-500/15 text-orange-300'
                    : 'border-slate-800 bg-[#0D121F] text-slate-400 hover:text-slate-200'
              }`}
            >
              {aSnap.area.routeStep}. {aSnap.area.areaName.split(' ')[0]}
              {aSnap.queueLength > 0 && (
                <span className="ml-1 text-amber-300">[{aSnap.queueLength}]</span>
              )}
            </button>
          ))}
        </div>

        {/* Bottom-right Thermal Scale Legend */}
        <div className="absolute bottom-3 right-3 flex items-center gap-3 bg-[#07090F]/92 border border-slate-800 px-3 py-1.5 text-[11px] font-mono text-slate-400">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-cyan-400 inline-block" /> В работе
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-amber-400 inline-block" /> Очередь
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-orange-500 inline-block" /> Узкое место
          </span>
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 bg-sky-400 inline-block" /> Склад ГП
          </span>
        </div>
      </div>
    </div>
  );
};

interface AreaStationCardProps {
  areaSnap: AreaSnapshot;
  coord: AreaCoord;
  allTypeIds: string[];
  selectedPartId: string | null;
  selectedMachineId: string | null;
  isInHighlightedRoute: boolean;
  showHeatmap: boolean;
  partMatchesFilter: (p: PartSnapshot) => boolean;
  onSelectPart: (partId: string) => void;
  onSelectMachine: (machineId: string) => void;
  onFocusArea: () => void;
}

const AreaStationCard: React.FC<AreaStationCardProps> = ({
  areaSnap,
  coord,
  allTypeIds,
  selectedPartId,
  selectedMachineId,
  isInHighlightedRoute,
  showHeatmap,
  partMatchesFilter,
  onSelectPart,
  onSelectMachine,
  onFocusArea,
}) => {
  const { area } = areaSnap;
  const isWarehouse = area.role === 'warehouse';
  const heatHex = getHeatColorHex(areaSnap.heatIntensity);
  const borderClass = showHeatmap
    ? getHeatBorderStyle(areaSnap.heatIntensity)
    : 'border-slate-800';

  const visibleQueue = areaSnap.queuedParts.filter(partMatchesFilter);
  const visibleStock = areaSnap.stockParts.filter(partMatchesFilter);
  const visiblePickedUp = areaSnap.pickedUpParts.filter(partMatchesFilter);

  return (
    <div
      style={{
        left: coord.x,
        top: coord.y,
        width: coord.w,
        height: coord.h,
      }}
      className={`absolute flex flex-col bg-[#0D121F]/95 border transition-all ${borderClass} ${
        !isInHighlightedRoute ? 'opacity-40' : 'opacity-100'
      }`}
    >
      {/* Thermal Heatmap Overlay Wash */}
      {showHeatmap && areaSnap.heatIntensity > 0.25 && (
        <div
          className={`absolute inset-0 pointer-events-none ${
            areaSnap.isBottleneck ? 'animate-heat-aura' : ''
          }`}
          style={{
            background: `radial-gradient(circle at 80% 15%, ${heatHex}28, transparent 70%)`,
          }}
        />
      )}

      {/* Area Header */}
      <div className="relative z-10 flex items-center justify-between px-3 py-2 border-b border-slate-800/90 bg-[#101726]">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-mono text-[10px] text-slate-500">0{area.routeStep}</span>
            <h3 className="text-xs font-semibold text-slate-100 truncate">{area.areaName}</h3>
          </div>
          <div className="flex items-center gap-2 mt-0.5 text-[10px] font-mono text-slate-400">
            <span>{area.machineClassLabel ?? 'склад'}</span>
            {area.decidesFitness && <span className="text-cyan-400">· годность</span>}
            {!isWarehouse && (
              <span className="tabular-nums text-slate-300">· загр. {areaSnap.utilizationPct}%</span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {areaSnap.isBottleneck && (
            <span className="px-1.5 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-orange-500/20 text-orange-300 border border-orange-500/60 flex items-center gap-1">
              <Flame className="w-3 h-3" /> Узкое
            </span>
          )}
          <button
            type="button"
            onClick={onFocusArea}
            title="Приблизить участок"
            className="p-1 text-slate-400 hover:text-cyan-300 hover:bg-slate-800/80 transition-colors"
          >
            <Crosshair className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Station Body: Machines or Warehouse */}
      <div className="relative z-10 flex-1 p-2.5 flex flex-col gap-2 overflow-hidden">
        {isWarehouse ? (
          <div className="flex flex-col h-full justify-between">
            <div className="grid grid-cols-2 gap-2">
              <div className="border border-sky-500/30 bg-sky-500/10 px-2.5 py-2">
                <div className="text-[10px] font-mono uppercase text-sky-300">На складе ГП</div>
                <div className="text-lg font-mono font-bold tabular-nums text-slate-100">
                  {visibleStock.length}
                  <span className="text-[10px] font-normal text-slate-400 ml-1">дет.</span>
                </div>
                <div className="text-[10px] font-mono text-slate-400">окно отгрузки 360м</div>
              </div>
              <div className="border border-slate-800 bg-[#080B12] px-2.5 py-2">
                <div className="text-[10px] font-mono uppercase text-slate-400">Отгружено</div>
                <div className="text-lg font-mono font-bold tabular-nums text-slate-200">
                  {visiblePickedUp.length}
                  <span className="text-[10px] font-normal text-slate-400 ml-1">дет.</span>
                </div>
                <div className="text-[10px] font-mono text-slate-500">по расчёту +360м</div>
              </div>
            </div>

            <div className="flex-1 mt-1.5 overflow-y-auto space-y-1 pr-0.5">
              {visibleStock.length === 0 && visiblePickedUp.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[11px] font-mono text-slate-500">
                  <PackageCheck className="w-3.5 h-3.5 mr-1.5 opacity-60" /> Ожидание выпуска
                </div>
              ) : (
                [...visibleStock, ...visiblePickedUp.slice(0, 4)].map((p) => {
                  const st = getPartTypeStyle(p.typeId, allTypeIds);
                  const isSel = selectedPartId === p.partId;
                  return (
                    <button
                      key={p.partId}
                      type="button"
                      onClick={() => onSelectPart(p.partId)}
                      className={`w-full flex items-center justify-between px-2 py-1 text-[11px] font-mono border transition-colors ${
                        isSel
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-slate-800 bg-[#080B12] text-slate-300 hover:border-sky-400/50'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 truncate">
                        <span
                          className="w-1.5 h-1.5 shrink-0"
                          style={{ backgroundColor: st.accentHex }}
                        />
                        <span className="truncate">{p.partId}</span>
                      </span>
                      <span className="text-[10px] tabular-nums text-sky-300 shrink-0 ml-1">
                        {p.status === 'picked-up'
                          ? 'отгруж.'
                          : `−${p.pickupRemainingMinutes ?? 0}м`}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Machines Strip */}
            <div
              className={`grid gap-1.5 ${
                areaSnap.machines.length > 1 ? 'grid-cols-2' : 'grid-cols-1'
              }`}
            >
              {areaSnap.machines.map((m) => (
                <MachineSlotMini
                  key={m.resource.id}
                  machine={m}
                  allTypeIds={allTypeIds}
                  selectedMachineId={selectedMachineId}
                  selectedPartId={selectedPartId}
                  partMatchesFilter={partMatchesFilter}
                  onSelectMachine={onSelectMachine}
                  onSelectPart={onSelectPart}
                />
              ))}
            </div>

            {/* Area Waiting Queue Tray */}
            <div className="flex-1 flex flex-col border-t border-slate-800/80 pt-1.5 min-h-0">
              <div className="flex items-center justify-between text-[10px] font-mono mb-1">
                <span className="text-slate-400 uppercase tracking-wider">
                  Очередь участка:{' '}
                  <strong
                    className={
                      visibleQueue.length > 0 ? 'text-amber-300 tabular-nums' : 'text-slate-500'
                    }
                  >
                    {visibleQueue.length}
                  </strong>
                </span>
                {areaSnap.maxCurrentWait > 0 && (
                  <span className="text-amber-300 tabular-nums">
                    макс. {formatDurationCompact(areaSnap.maxCurrentWait)}
                  </span>
                )}
              </div>

              {visibleQueue.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-[10px] font-mono text-slate-600 border border-dashed border-slate-800/80">
                  очередь пуста
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto flex flex-wrap content-start gap-1 pr-0.5">
                  {visibleQueue.slice(0, 12).map((part) => {
                    const st = getPartTypeStyle(part.typeId, allTypeIds);
                    const isSel = selectedPartId === part.partId;
                    const highWait = part.currentStepWaitMinutes >= 180;
                    return (
                      <button
                        key={part.partId}
                        type="button"
                        onClick={() => onSelectPart(part.partId)}
                        title={`${part.partId} · ${part.orderId} · ожидание ${part.currentStepWaitMinutes} мин`}
                        className={`px-1.5 py-0.5 text-[10px] font-mono tabular-nums border flex items-center gap-1 transition-colors ${
                          isSel
                            ? 'border-cyan-300 bg-cyan-500/25 text-white'
                            : highWait
                              ? 'border-orange-500/70 bg-orange-500/15 text-orange-200 hover:border-orange-400'
                              : 'border-amber-500/45 bg-amber-500/10 text-amber-200 hover:border-amber-400'
                        }`}
                      >
                        <span
                          className="w-1.5 h-1.5 shrink-0"
                          style={{ backgroundColor: st.accentHex }}
                        />
                        <span>{part.partId.replace(/^offer-|^batch-/, 'п')}</span>
                        <span className="text-[9px] opacity-80">{part.currentStepWaitMinutes}м</span>
                      </button>
                    );
                  })}
                  {visibleQueue.length > 12 && (
                    <span className="px-1.5 py-0.5 text-[10px] font-mono text-amber-300">
                      +{visibleQueue.length - 12}
                    </span>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

interface MachineSlotMiniProps {
  machine: MachineSnapshot;
  allTypeIds: string[];
  selectedMachineId: string | null;
  selectedPartId: string | null;
  partMatchesFilter: (p: PartSnapshot) => boolean;
  onSelectMachine: (machineId: string) => void;
  onSelectPart: (partId: string) => void;
}

const MachineSlotMini: React.FC<MachineSlotMiniProps> = ({
  machine,
  allTypeIds,
  selectedMachineId,
  selectedPartId,
  partMatchesFilter,
  onSelectMachine,
  onSelectPart,
}) => {
  const isSelected = selectedMachineId === machine.resource.id;
  const isCharge = machine.resource.machineClass === 'charge';
  const capacity = machine.chargeCapacity ?? 8;
  const activeFiltered = machine.parts.filter(partMatchesFilter);

  return (
    <div
      className={`border p-2 transition-colors ${
        isSelected
          ? 'border-cyan-400 bg-cyan-500/12'
          : machine.busy
            ? isCharge
              ? 'border-orange-500/55 bg-orange-500/10'
              : 'border-cyan-500/45 bg-[#09121F]'
            : 'border-slate-800 bg-[#080B12]'
      }`}
    >
      <div className="flex items-center justify-between gap-1 mb-1">
        <button
          type="button"
          onClick={() => onSelectMachine(machine.resource.id)}
          className="text-[10px] font-mono font-semibold text-slate-200 hover:text-cyan-300 truncate text-left"
          title={`Открыть станок ${machine.resource.id}`}
        >
          {machine.resource.typeName}
        </button>
        <span
          className={`text-[9px] font-mono uppercase shrink-0 ${
            machine.busy ? (isCharge ? 'text-orange-300' : 'text-cyan-300') : 'text-slate-500'
          }`}
        >
          {machine.busy ? (isCharge ? `${machine.chargeCount}/${capacity}` : 'РАБ') : 'СВОБ'}
        </span>
      </div>

      {isCharge ? (
        /* 8-slot Furnace Charge Chamber Visualizer */
        <div className="space-y-1.5">
          <div className="grid grid-cols-8 gap-0.5">
            {Array.from({ length: capacity }).map((_, slotIdx) => {
              const part = activeFiltered[slotIdx];
              const st = part ? getPartTypeStyle(part.typeId, allTypeIds) : null;
              return (
                <button
                  key={slotIdx}
                  type="button"
                  disabled={!part}
                  onClick={() => part && onSelectPart(part.partId)}
                  title={
                    part
                      ? `${part.partId} (${part.orderId}) · цикл 1440м`
                      : `Свободный слот садки ${slotIdx + 1}/${capacity}`
                  }
                  className={`h-4 border transition-colors ${
                    part
                      ? selectedPartId === part.partId
                        ? 'border-white bg-orange-400'
                        : 'border-orange-400/80 hover:border-white'
                      : 'border-slate-800 bg-[#07090F] cursor-default'
                  }`}
                  style={part && st ? { backgroundColor: `${st.accentHex}99` } : undefined}
                />
              );
            })}
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex-1 h-1 bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-orange-400 transition-all duration-150"
                style={{ width: `${Math.round(machine.activeProgress * 100)}%` }}
              />
            </div>
            <span className="text-[9px] font-mono tabular-nums text-orange-300">
              {machine.busy ? `${Math.round(machine.activeProgress * 100)}%` : '0%'}
            </span>
          </div>
        </div>
      ) : (
        /* Discrete / Personnel single-part machine slot */
        <div className="space-y-1">
          {activeFiltered[0] ? (
            <button
              type="button"
              onClick={() => onSelectPart(activeFiltered[0].partId)}
              className={`w-full flex items-center justify-between text-[10px] font-mono px-1.5 py-0.5 border transition-colors ${
                selectedPartId === activeFiltered[0].partId
                  ? 'border-cyan-300 bg-cyan-500/25 text-white'
                  : 'border-cyan-500/35 bg-cyan-500/10 text-cyan-200 hover:border-cyan-300'
              }`}
            >
              <span className="truncate">{activeFiltered[0].partId}</span>
              <span className="tabular-nums text-[9px] ml-1 shrink-0">
                {Math.round(activeFiltered[0].stepProgress * 100)}%
              </span>
            </button>
          ) : (
            <div className="text-[10px] font-mono text-slate-600 px-1 py-0.5">простой</div>
          )}
          <div className="h-1 bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-cyan-400 transition-all duration-150"
              style={{ width: `${Math.round(machine.activeProgress * 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};
