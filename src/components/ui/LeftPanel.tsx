"use client";

import { useActivePlanet, useAppStore, useSelectedMoon } from "@/lib/store";
import type { AxisId } from "@/lib/types";
import {
  Dot,
  IconButton,
  Panel,
  Section,
  Segmented,
  Slider,
  Toggle,
  Vec3Input,
} from "./controls";
import {
  CloseIcon,
  PlusIcon,
  SoundOffIcon,
  SoundOnIcon,
  TrashIcon,
} from "./icons";

const AXIS_OPTIONS: { value: AxisId; label: string; title: string }[] = [
  { value: "radial", label: "RAD", title: "Radial axis" },
  { value: "normal", label: "NORM", title: "Orbital normal" },
  { value: "tangent", label: "TAN", title: "Tangent axis" },
  { value: "vertical", label: "VERT", title: "World vertical" },
];

export function LeftPanel() {
  const planet = useActivePlanet();
  const moon = useSelectedMoon();
  const planets = useAppStore((s) => s.planets);
  const activePlanetId = useAppStore((s) => s.activePlanetId);
  const selectedMoonId = useAppStore((s) => s.selectedMoonId);
  const speed = useAppStore((s) => s.speed);
  const selectPlanet = useAppStore((s) => s.selectPlanet);
  const selectMoon = useAppStore((s) => s.selectMoon);
  const addMoon = useAppStore((s) => s.addMoon);
  const removeMoon = useAppStore((s) => s.removeMoon);
  const addPlanet = useAppStore((s) => s.addPlanet);
  const removePlanet = useAppStore((s) => s.removePlanet);
  const updateMoon = useAppStore((s) => s.updateMoon);
  const updateReference = useAppStore((s) => s.updateReference);
  const updateVoice = useAppStore((s) => s.updateVoice);
  const setSpeed = useAppStore((s) => s.setSpeed);

  return (
    <Panel
      title="01 · Orbital System"
      meta={planet ? planet.name.toUpperCase() : undefined}
      className="h-full"
      action={
        <IconButton
          onClick={addPlanet}
          title="Add a new planetary system"
          aria-label="Add planetary system"
        >
          <PlusIcon size={11} />
        </IconButton>
      }
    >
      <Section title="Simulation Clock" meta={`${speed.toFixed(2)}×`}>
        <Slider
          label="Playback speed"
          value={speed}
          min={0.25}
          max={4}
          step={0.25}
          onChange={setSpeed}
          valueLabel={`${speed.toFixed(2)}×`}
        />
      </Section>

      <Section
        title="Systems"
        meta={`${planets.length} LOADED`}
        action={
          planets.length > 1 && planet ? (
            <IconButton
              onClick={() => removePlanet(planet.id)}
              title="Remove this system"
            >
              <TrashIcon size={11} />
            </IconButton>
          ) : undefined
        }
      >
        <div className="grid grid-cols-2 gap-1.5">
          {planets.map((p) => {
            const active = p.id === activePlanetId;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPlanet(p.id)}
                className={
                  active
                    ? "flex flex-col items-start gap-1.5 rounded-lg border border-lilac/50 bg-lilac/10 p-2 text-left transition"
                    : "flex flex-col items-start gap-1.5 rounded-lg border border-white/10 bg-white/[0.02] p-2 text-left transition hover:border-white/25"
                }
              >
                <span
                  className="h-5 w-5 rounded-full"
                  style={{
                    background: `radial-gradient(circle at 32% 30%, ${p.accent}, ${p.color} 55%, #0a0612 100%)`,
                    boxShadow: `0 0 12px ${p.color}66`,
                  }}
                />
                <span className="w-full truncate text-[10px] uppercase tracking-[0.08em] text-cream/80">
                  {p.name}
                </span>
                <span className="font-mono text-[7.5px] uppercase tracking-[0.1em] text-cream/30">
                  {p.moons.length} moons
                </span>
              </button>
            );
          })}
        </div>
      </Section>

      <Section
        title="Moons"
        meta={`${planet?.moons.length ?? 0}`}
        action={
          <IconButton onClick={addMoon} title="Add a moon">
            <PlusIcon size={11} />
          </IconButton>
        }
      >
        <div className="space-y-1">
          {planet?.moons.map((m) => {
            const active = m.id === selectedMoonId;
            return (
              <div
                key={m.id}
                className={
                  active
                    ? "group flex items-center gap-1 rounded-md border border-lilac/40 bg-lilac/10 px-1.5 py-1"
                    : "group flex items-center gap-1 rounded-md border border-transparent px-1.5 py-1 hover:border-white/10 hover:bg-white/[0.03]"
                }
              >
                <button
                  type="button"
                  onClick={() => selectMoon(m.id)}
                  className="flex min-w-0 flex-1 items-center gap-2 text-left"
                >
                  <Dot color={m.color} size={6} />
                  <span className="truncate text-[10.5px] text-cream/80">
                    {m.name}
                  </span>
                  <span className="ml-auto shrink-0 font-mono text-[8px] text-cream/30">
                    {m.period.toFixed(1)}s
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateVoice(m.id, { enabled: !m.voice.enabled })
                  }
                  title={m.voice.enabled ? "Mute moon" : "Unmute moon"}
                  className={
                    m.voice.enabled
                      ? "text-cream/60 hover:text-cream"
                      : "text-cream/20 hover:text-cream/50"
                  }
                >
                  {m.voice.enabled ? (
                    <SoundOnIcon size={10} />
                  ) : (
                    <SoundOffIcon size={10} />
                  )}
                </button>
                {planet.moons.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeMoon(m.id)}
                    title="Remove moon"
                    className="text-cream/20 opacity-0 transition hover:text-rose group-hover:opacity-100"
                  >
                    <CloseIcon size={10} />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </Section>

      {moon && (
        <>
          <Section title="Orbital Mechanics" meta={moon.name.toUpperCase()}>
            <Slider
              label="Orbital period"
              value={moon.period}
              min={2}
              max={48}
              step={0.5}
              onChange={(value) =>
                updateMoon(moon.id, (m) => ({ ...m, period: value }))
              }
              valueLabel={`${moon.period.toFixed(1)} s`}
              accent={moon.color}
            />
            <Slider
              label="Orbital radius"
              value={moon.radius}
              min={3}
              max={11}
              step={0.1}
              onChange={(value) =>
                updateMoon(moon.id, (m) => ({ ...m, radius: value }))
              }
              valueLabel={moon.radius.toFixed(1)}
              accent={moon.color}
            />
            <Slider
              label="Inclination"
              value={moon.inclination}
              min={-90}
              max={90}
              step={1}
              onChange={(value) =>
                updateMoon(moon.id, (m) => ({ ...m, inclination: value }))
              }
              valueLabel={`${moon.inclination.toFixed(0)}°`}
              accent={moon.color}
            />
            <Slider
              label="Phase"
              value={moon.phase}
              min={0}
              max={360}
              step={1}
              onChange={(value) =>
                updateMoon(moon.id, (m) => ({ ...m, phase: value }))
              }
              valueLabel={`${moon.phase.toFixed(0)}°`}
              accent={moon.color}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="text-[9.5px] uppercase tracking-[0.16em] text-cream/45">
                Direction
              </span>
              <Segmented
                compact
                options={[
                  { value: "prograde", label: "Prograde" },
                  { value: "retrograde", label: "Retro" },
                ]}
                value={moon.direction === 1 ? "prograde" : "retrograde"}
                onChange={(value) =>
                  updateMoon(moon.id, (m) => ({
                    ...m,
                    direction: value === "prograde" ? 1 : -1,
                  }))
                }
              />
            </div>
          </Section>

          <Section
            title="Helical Path"
            meta={
              moon.helixAmp > 0 || moon.helixPitch !== 0
                ? "COILED"
                : "PLANAR"
            }
          >
            <Slider
              label="Helix amplitude"
              value={moon.helixAmp}
              min={0}
              max={1.5}
              step={0.05}
              onChange={(value) =>
                updateMoon(moon.id, (m) => ({ ...m, helixAmp: value }))
              }
              valueLabel={moon.helixAmp.toFixed(2)}
            />
            <Slider
              label="Helix pitch"
              value={moon.helixPitch}
              min={-2}
              max={2}
              step={0.05}
              onChange={(value) =>
                updateMoon(moon.id, (m) => ({ ...m, helixPitch: value }))
              }
              valueLabel={moon.helixPitch.toFixed(2)}
            />
            <Slider
              label="Helix orientation"
              value={moon.helixOrientation}
              min={-90}
              max={90}
              step={1}
              onChange={(value) =>
                updateMoon(moon.id, (m) => ({
                  ...m,
                  helixOrientation: value,
                }))
              }
              valueLabel={`${moon.helixOrientation.toFixed(0)}°`}
            />
          </Section>

          <Section
            title="Reference Detector"
            meta={
              [
                moon.reference.usePlane ? "PLANE" : null,
                moon.reference.usePoint ? "POINT" : null,
              ]
                .filter(Boolean)
                .join(" + ") || "OFF"
            }
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[9.5px] uppercase tracking-[0.16em] text-cream/45">
                Axis marker
              </span>
              <Segmented
                compact
                options={AXIS_OPTIONS}
                value={moon.axis}
                onChange={(axis) =>
                  updateMoon(moon.id, (m) => ({ ...m, axis }))
                }
                className="max-w-[190px] flex-1"
              />
            </div>
            <Slider
              label="Marker offset"
              value={moon.markerOffset}
              min={0.1}
              max={2}
              step={0.05}
              onChange={(value) =>
                updateMoon(moon.id, (m) => ({ ...m, markerOffset: value }))
              }
              valueLabel={moon.markerOffset.toFixed(2)}
            />
            <Vec3Input
              label="Reference position"
              value={moon.reference.position}
              onChange={(position) =>
                updateReference(moon.id, { position })
              }
            />
            <Vec3Input
              label="Plane normal"
              value={moon.reference.normal}
              min={-1}
              max={1}
              step={0.05}
              onChange={(normal) => updateReference(moon.id, { normal })}
            />
            <Slider
              label="Proximity radius"
              value={moon.reference.radius}
              min={0.2}
              max={3}
              step={0.05}
              onChange={(value) =>
                updateReference(moon.id, { radius: value })
              }
              valueLabel={moon.reference.radius.toFixed(2)}
            />
            <div className="flex gap-5">
              <Toggle
                checked={moon.reference.usePlane}
                onChange={(usePlane) =>
                  updateReference(moon.id, { usePlane })
                }
                label="Plane"
              />
              <Toggle
                checked={moon.reference.usePoint}
                onChange={(usePoint) =>
                  updateReference(moon.id, { usePoint })
                }
                label="Point"
                accent="#d8466e"
              />
            </div>
          </Section>

          {moon.real && (
            <div className="border-t border-white/[0.06] pt-3">
              <p className="meta">ASTRONOMICAL REFERENCE</p>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="rounded-md border border-white/10 bg-white/[0.02] px-2 py-1.5">
                  <div className="text-[8px] uppercase tracking-[0.14em] text-cream/30">
                    Period
                  </div>
                  <div className="font-mono text-[11px] text-cream/80">
                    {moon.real.periodDays.toFixed(2)} d
                  </div>
                </div>
                <div className="rounded-md border border-white/10 bg-white/[0.02] px-2 py-1.5">
                  <div className="text-[8px] uppercase tracking-[0.14em] text-cream/30">
                    Semi-major axis
                  </div>
                  <div className="font-mono text-[11px] text-cream/80">
                    {moon.real.semiMajorAxisKm.toLocaleString()} km
                  </div>
                </div>
              </div>
              <p className="mt-2 text-[8.5px] leading-relaxed text-cream/30">
                Real values shown for reference. Visual radii and periods are
                scaled for legibility.
              </p>
            </div>
          )}
        </>
      )}
    </Panel>
  );
}
