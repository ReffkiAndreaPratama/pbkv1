/**
 * DeviceChassis — visual workbench with realistic SVG images and interactive hotspots.
 *
 * PC   : single SVG (pc-tower.svg) showing ATX case side-panel off.
 * Laptop: three SVG panels stacked — lid (screen), base (keyboard deck), internals (bottom cover removed).
 *
 * Hotspot positions are expressed as percentages of each image's natural size
 * and translated to absolute CSS positions at render time.
 */
import { CheckCircle2, Eye, ListChecks } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RepairComponentState, RepairDeviceType } from "@/lib/types";
import { componentIcon } from "./component-icons";

// ------------------------------------------------------------------ types
interface HotspotDef {
  slot:   string;
  panel:  "pc" | "lid" | "base" | "internals";
  // percentage of panel image: left %, top %, width %, height %
  left:   number;
  top:    number;
  w:      number;
  h:      number;
}

interface DeviceChassisProps {
  deviceType:  RepairDeviceType;
  components:  RepairComponentState[];
  selectedKey: string | null;
  disabled:    boolean;
  onSelect:    (key: string) => void;
}

// ------------------------------------------------------------------ hotspot maps
// Coordinates derived from the SVG viewBox elements (500×630 for PC, 700×500 lid, 700×280 base, 700×220 internals)
// Each value is a percentage of that image's width/height.

const PC_HOTSPOTS: HotspotDef[] = [
  // Koordinat % terhadap viewBox 500×630 pc-tower.svg
  // mobo: rect x=22 y=50 w=345 h=430 → left=22/500*100=4.4, top=50/630*100=7.9
  { slot: "mobo",            panel: "pc", left: 4,  top: 8,  w: 69, h: 68 },
  // cpu: rect x=30 y=105 w=130 h=130 → left=6, top=16.7, w=26, h=20.6
  { slot: "cpu",             panel: "pc", left: 6,  top: 17, w: 26, h: 21 },
  // fan: same area as cpu (fan covers cpu)
  { slot: "fan",             panel: "pc", left: 6,  top: 17, w: 26, h: 21 },
  // ram: rect x=175 y=58 w=75 h=180 → left=35, top=9.2, w=15, h=28.6
  { slot: "ram",             panel: "pc", left: 35, top: 9,  w: 15, h: 29 },
  // cmos: circle cx=260 cy=340 r=20 → center 52%, 54%
  { slot: "cmos",            panel: "pc", left: 48, top: 50, w: 8,  h: 8  },
  // gpu: rect x=22 y=296 w=310 h=80 → left=4.4, top=47, w=62, h=12.7
  { slot: "gpu",             panel: "pc", left: 4,  top: 47, w: 65, h: 13 },
  // nic: rect x=22 y=395 w=140 h=38 → left=4.4, top=62.7, w=28, h=6
  { slot: "nic",             panel: "pc", left: 4,  top: 63, w: 28, h: 6  },
  // psu: rect x=22 y=495 w=220 h=100 → left=4.4, top=78.6, w=44, h=15.9
  { slot: "psu",             panel: "pc", left: 4,  top: 79, w: 44, h: 16 },
  // hdd: rect x=250 y=450 w=118 h=80 → left=50, top=71.4, w=23.6, h=12.7
  { slot: "hdd",             panel: "pc", left: 50, top: 71, w: 24, h: 13 },
  // cable_power: rect x=295 y=58 w=62 h=38 → left=59, top=9.2, w=12.4, h=6
  { slot: "cable_power",     panel: "pc", left: 59, top: 9,  w: 12, h: 6  },
  // power_button: front panel x=384..490, top=46..70 → left=77, top=7.3, w=21, h=3.8
  { slot: "power_button",    panel: "pc", left: 77, top: 7,  w: 21, h: 4  },
  // usb_port: front panel y=170..180 → left=77, top=25, w=21, h=3.5
  { slot: "usb_port",        panel: "pc", left: 77, top: 25, w: 21, h: 4  },
  // cables on mobo right side (SATA area x=285 y=230-308)
  { slot: "cable_usb",       panel: "pc", left: 57, top: 16, w: 12, h: 5  },
  { slot: "cable_display",   panel: "pc", left: 57, top: 23, w: 12, h: 5  },
  { slot: "cable_lan",       panel: "pc", left: 57, top: 30, w: 12, h: 5  },
  { slot: "cable_data",      panel: "pc", left: 57, top: 37, w: 12, h: 5  },
  { slot: "cable_sata_power",panel: "pc", left: 57, top: 44, w: 12, h: 5  },
];

const LID_HOTSPOTS: HotspotDef[] = [
  // laptop-open.svg viewBox 700×500
  // lcd: rect x=46 y=34 w=608 h=372 → left=6.6, top=6.8, w=86.9, h=74.4
  { slot: "lcd",       panel: "lid",  left: 6.5, top: 7,   w: 87,  h: 74 },
  // webcam: circle cx=350 cy=18 r=6 → left=49.1, top=2.4, w=1.7, h=4.8
  { slot: "webcam",    panel: "lid",  left: 48,  top: 1.5, w: 4,   h: 7  },
  // lcd_cable: rect x=310 y=416 w=80 h=22 → left=44.3, top=83.2, w=11.4, h=4.4
  { slot: "lcd_cable", panel: "lid",  left: 43,  top: 83,  w: 13,  h: 7  },
  // hinge left: rect x=34 y=425 w=80 h=20 → left=4.9, top=85, w=11.4, h=4
  { slot: "hinge",     panel: "lid",  left: 4,   top: 85,  w: 12,  h: 6  },
];

const BASE_HOTSPOTS: HotspotDef[] = [
  // laptop-base.svg viewBox 700×280
  // keyboard: rect x=30 y=22 w=435 h=156 → left=4.3, top=7.9, w=62.1, h=55.7
  { slot: "laptop_keyboard", panel: "base", left: 4,  top: 8,  w: 62, h: 56 },
  // touchpad: rect x=230 y=186 w=130 h=80 → left=32.9, top=66.4, w=18.6, h=28.6
  { slot: "touchpad",        panel: "base", left: 33, top: 66, w: 19, h: 29 },
  // speaker left: rect x=30 y=196 w=90 h=66 → left=4.3, top=70, w=12.9, h=23.6
  { slot: "speaker",         panel: "base", left: 4,  top: 70, w: 13, h: 24 },
  // power_button: rect x=510 y=22 w=90 h=52 → left=72.9, top=7.9, w=12.9, h=18.6
  { slot: "power_button",    panel: "base", left: 73, top: 8,  w: 13, h: 19 },
  // usb_port: rect x=490 y=82 w=90 h=52 → left=70, top=29.3, w=12.9, h=18.6
  { slot: "usb_port",        panel: "base", left: 70, top: 29, w: 13, h: 19 },
  // dc_jack: rect x=600 y=22 w=90 h=62 → left=85.7, top=7.9, w=12.9, h=22.1
  { slot: "dc_jack",         panel: "base", left: 86, top: 8,  w: 13, h: 22 },
];

const INTERNALS_HOTSPOTS: HotspotDef[] = [
  // laptop-internals.svg viewBox 700×220
  { slot: "mobo",             panel: "internals", left: 0,  top: 0,  w: 100, h: 100 },
  // battery: rect x=20 y=20 w=130 h=180 → left=2.9, top=9.1, w=18.6, h=81.8
  { slot: "battery",          panel: "internals", left: 3,  top: 9,  w: 19,  h: 82 },
  // ram: rect x=166 y=20 w=52 h=180 → left=23.7, top=9.1, w=7.4, h=81.8
  { slot: "ram_sodimm",       panel: "internals", left: 24, top: 9,  w: 7,   h: 82 },
  // ssd: rect x=232 y=20 w=52 h=180 → left=33.1, top=9.1
  { slot: "ssd",              panel: "internals", left: 33, top: 9,  w: 7,   h: 82 },
  // keyboard_ribbon: rect x=298 y=20 w=44 h=180 → left=42.6
  { slot: "keyboard_ribbon",  panel: "internals", left: 43, top: 9,  w: 6,   h: 82 },
  // touchpad_ribbon: rect x=356 y=20 w=44 h=180 → left=50.9
  { slot: "touchpad_ribbon",  panel: "internals", left: 51, top: 9,  w: 6,   h: 82 },
  // fan: rect x=414 y=20 w=60 h=180 → left=59.1
  { slot: "laptop_fan",       panel: "internals", left: 59, top: 9,  w: 9,   h: 82 },
  // thermal_paste: rect x=488 y=20 w=44 h=90 → left=69.7, top=9.1, h=40.9
  { slot: "thermal_paste",    panel: "internals", left: 70, top: 9,  w: 6,   h: 41 },
  // wifi_card: rect x=488 y=118 w=44 h=90 → left=69.7, top=53.6
  { slot: "wifi_card",        panel: "internals", left: 70, top: 54, w: 6,   h: 41 },
  // wifi_antenna: rect x=546 y=20 w=44 h=90 → left=78
  { slot: "wifi_antenna",     panel: "internals", left: 78, top: 9,  w: 6,   h: 41 },
];

const LAPTOP_TRAY_SLOTS = new Set(["charger", "router"]);
const PC_TRAY_SLOTS     = new Set(["monitor", "keyboard", "printer", "mouse", "router"]);

// ------------------------------------------------------------------ hotspot component
interface HotspotProps {
  def:         HotspotDef;
  comp:        RepairComponentState;
  selected:    boolean;
  disabled:    boolean;
  onSelect:    () => void;
}

function Hotspot({ def, comp, selected, disabled, onSelect }: HotspotProps) {
  const Icon = componentIcon(comp);
  const isFixed     = comp.fixed;
  const isInspected = comp.inspected && !comp.fixed;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onSelect}
      aria-pressed={selected}
      title={comp.name}
      style={{
        position: "absolute",
        left:   `${def.left}%`,
        top:    `${def.top}%`,
        width:  `${def.w}%`,
        height: `${def.h}%`,
      }}
      className={cn(
        "group flex flex-col items-start justify-end p-1 overflow-hidden rounded-md border transition-all duration-150",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400",
        selected
          ? "border-amber-400 bg-amber-400/20 shadow-[0_0_0_2px_rgba(251,191,36,0.4),0_0_16px_rgba(251,191,36,0.2)]"
          : isFixed
          ? "border-emerald-400/60 bg-emerald-400/10 hover:border-emerald-300 hover:bg-emerald-400/20"
          : isInspected
          ? "border-sky-400/60 bg-sky-400/10 hover:border-sky-300 hover:bg-sky-400/20"
          : "border-transparent bg-transparent hover:border-white/40 hover:bg-white/10",
        disabled && "cursor-default"
      )}
    >
      {/* corner badge */}
      <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-sm">
        {isFixed ? (
          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 drop-shadow-[0_0_4px_rgba(52,211,153,0.9)]" />
        ) : isInspected ? (
          <Eye className="h-3.5 w-3.5 text-sky-400 drop-shadow-[0_0_4px_rgba(56,189,248,0.9)]" />
        ) : null}
      </span>

      {/* label bar at bottom */}
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded px-1 py-0.5 font-mono text-[8px] font-bold leading-none opacity-0 transition-opacity group-hover:opacity-100",
          selected ? "opacity-100" : "",
          "bg-black/70 text-white backdrop-blur-sm"
        )}
      >
        <Icon className="h-2.5 w-2.5 shrink-0" />
        <span className="truncate max-w-[80px]">{comp.name}</span>
      </span>

      {/* selected corner brackets */}
      {selected && (
        <>
          <span className="pointer-events-none absolute left-0.5 top-0.5 h-3 w-3 border-l-2 border-t-2 border-amber-400" />
          <span className="pointer-events-none absolute right-0.5 top-0.5 h-3 w-3 border-r-2 border-t-2 border-amber-400" />
          <span className="pointer-events-none absolute bottom-0.5 left-0.5 h-3 w-3 border-b-2 border-l-2 border-amber-400" />
          <span className="pointer-events-none absolute bottom-0.5 right-0.5 h-3 w-3 border-b-2 border-r-2 border-amber-400" />
        </>
      )}
    </button>
  );
}

// ------------------------------------------------------------------ panel
interface PanelProps {
  imgSrc:   string;
  imgAlt:   string;
  hotspots: HotspotDef[];
  panel:    HotspotDef["panel"];
  bySlot:   Map<string, RepairComponentState>;
  selectedKey: string | null;
  disabled:    boolean;
  onSelect:    (key: string) => void;
  label?:   string;
  className?: string;
}

function Panel({ imgSrc, imgAlt, hotspots, panel, bySlot, selectedKey, disabled, onSelect, label, className }: PanelProps) {
  return (
    <div className={cn("relative w-full overflow-hidden rounded-xl border border-white/10", className)}>
      {label && (
        <div className="absolute left-2 top-2 z-10 rounded bg-black/60 px-2 py-0.5 font-mono text-[8px] font-bold uppercase tracking-widest text-slate-400 backdrop-blur-sm">
          {label}
        </div>
      )}
      <img
        src={imgSrc}
        alt={imgAlt}
        className="block h-auto w-full select-none"
        draggable={false}
      />
      {/* hotspot overlay */}
      <div className="pointer-events-none absolute inset-0">
        <div className="pointer-events-auto relative h-full w-full">
          {hotspots
            .filter((h) => h.panel === panel)
            .map((h) => {
              const comp = bySlot.get(h.slot);
              if (!comp) return null;
              return (
                <Hotspot
                  key={h.slot}
                  def={h}
                  comp={comp}
                  selected={comp.key === selectedKey}
                  disabled={disabled}
                  onSelect={() => onSelect(comp.key)}
                />
              );
            })}
        </div>
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ tray
interface TrayProps {
  components:  RepairComponentState[];
  traySlots:   Set<string>;
  selectedKey: string | null;
  disabled:    boolean;
  onSelect:    (key: string) => void;
}

function Tray({ components, traySlots, selectedKey, disabled, onSelect }: TrayProps) {
  const items = components.filter((c) => traySlots.has(c.slot));
  if (items.length === 0) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-[#060f1b] p-3">
      <div className="mb-2 font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-slate-500">
        Periferal &amp; kabel di meja
      </div>
      <div className="flex flex-wrap gap-2">
        {items.map((comp) => {
          const Icon       = componentIcon(comp);
          const isSelected = comp.key === selectedKey;
          const isFixed    = comp.fixed;
          const isInspected = comp.inspected;
          return (
            <button
              key={comp.key}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(comp.key)}
              aria-pressed={isSelected}
              className={cn(
                "inline-flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-all",
                isSelected
                  ? "border-amber-400/60 bg-amber-400/10 text-amber-200 shadow-[0_0_10px_rgba(251,191,36,0.2)]"
                  : isFixed
                  ? "border-emerald-400/50 bg-emerald-400/10 text-emerald-300"
                  : isInspected
                  ? "border-sky-400/40 bg-sky-400/10 text-sky-300"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10"
              )}
            >
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-full",
                  isFixed     ? "bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)]"
                  : isInspected ? "bg-sky-400 shadow-[0_0_6px_rgba(56,189,248,0.8)]"
                  : "bg-slate-500"
                )}
              />
              <Icon className="h-3.5 w-3.5" />
              {comp.name}
              {isFixed && <CheckCircle2 className="h-3 w-3 text-emerald-400" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ------------------------------------------------------------------ mobile component list
function MobileList({ components, selectedKey, disabled, onSelect, handled }: {
  components:  RepairComponentState[];
  selectedKey: string | null;
  disabled:    boolean;
  onSelect:    (key: string) => void;
  handled:     number;
}) {
  return (
    <details className="mt-3 overflow-hidden rounded-xl border border-white/10 bg-[#060f1b] lg:hidden">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2.5">
        <span className="inline-flex items-center gap-2 font-mono text-[9.5px] font-bold uppercase tracking-widest text-emerald-400">
          <ListChecks className="h-3.5 w-3.5" /> Daftar komponen
        </span>
        <span className="font-mono text-[9px] text-slate-500">{handled}/{components.length} beres</span>
      </summary>
      <div className="grid grid-cols-2 gap-1.5 p-2.5">
        {components.map((comp) => {
          const Icon       = componentIcon(comp);
          const isSelected = comp.key === selectedKey;
          return (
            <button
              key={comp.key}
              type="button"
              disabled={disabled}
              onClick={() => onSelect(comp.key)}
              aria-pressed={isSelected}
              className={cn(
                "flex min-h-[44px] items-center gap-2 rounded-lg border px-2.5 py-2 text-left transition-all",
                isSelected
                  ? "border-amber-400/60 bg-amber-400/10 text-amber-200"
                  : comp.fixed
                  ? "border-emerald-400/40 bg-emerald-400/8 text-emerald-300"
                  : comp.inspected
                  ? "border-sky-400/40 bg-sky-400/8 text-sky-300"
                  : "border-white/10 bg-white/5 text-slate-300 hover:border-white/20"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="min-w-0 flex-1 text-[10px] font-semibold leading-tight">{comp.name}</span>
              {comp.fixed ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" />
              ) : comp.inspected ? (
                <Eye className="h-3.5 w-3.5 shrink-0 text-sky-400" />
              ) : null}
            </button>
          );
        })}
      </div>
    </details>
  );
}

// ------------------------------------------------------------------ main export
export function DeviceChassis({ deviceType, components, selectedKey, disabled, onSelect }: DeviceChassisProps) {
  const isLaptop = deviceType === "LAPTOP";
  const bySlot   = new Map(components.map((c) => [c.slot, c]));
  const handled  = components.filter((c) => c.fixed).length;

  if (!isLaptop) {
    // PC: one panel image
    const traySlots = PC_TRAY_SLOTS;
    return (
      <div className="space-y-3">
        <Panel
          imgSrc="/assets/repair/pc-tower.svg"
          imgAlt="PC tower terbuka — side panel dilepas"
          hotspots={PC_HOTSPOTS}
          panel="pc"
          bySlot={bySlot}
          selectedKey={selectedKey}
          disabled={disabled}
          onSelect={onSelect}
          label="PC TOWER · SIDE PANEL OFF"
        />
        <Tray components={components} traySlots={traySlots} selectedKey={selectedKey} disabled={disabled} onSelect={onSelect} />
        <MobileList components={components} selectedKey={selectedKey} disabled={disabled} onSelect={onSelect} handled={handled} />
      </div>
    );
  }

  // Laptop: three stacked panels
  const traySlots = LAPTOP_TRAY_SLOTS;
  return (
    <div className="space-y-3">
      {/* Lid — screen panel */}
      <Panel
        imgSrc="/assets/repair/laptop-open.svg"
        imgAlt="Layar laptop terbuka"
        hotspots={LID_HOTSPOTS}
        panel="lid"
        bySlot={bySlot}
        selectedKey={selectedKey}
        disabled={disabled}
        onSelect={onSelect}
        label="LID · LAYAR"
      />
      {/* Base — keyboard deck */}
      <Panel
        imgSrc="/assets/repair/laptop-base.svg"
        imgAlt="Dek keyboard laptop"
        hotspots={BASE_HOTSPOTS}
        panel="base"
        bySlot={bySlot}
        selectedKey={selectedKey}
        disabled={disabled}
        onSelect={onSelect}
        label="BASE · DEK KEYBOARD"
      />
      {/* Internals — bottom cover removed */}
      <Panel
        imgSrc="/assets/repair/laptop-internals.svg"
        imgAlt="Panel bawah laptop dilepas — komponen internal"
        hotspots={INTERNALS_HOTSPOTS}
        panel="internals"
        bySlot={bySlot}
        selectedKey={selectedKey}
        disabled={disabled}
        onSelect={onSelect}
        label="INTERNALS · BOTTOM COVER OFF"
      />
      <Tray components={components} traySlots={traySlots} selectedKey={selectedKey} disabled={disabled} onSelect={onSelect} />
      <MobileList components={components} selectedKey={selectedKey} disabled={disabled} onSelect={onSelect} handled={handled} />
    </div>
  );
}
