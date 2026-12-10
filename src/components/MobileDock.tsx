"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { clsx } from "clsx";
import { LeftPanel } from "./ui/LeftPanel";
import { RightPanel } from "./ui/RightPanel";
import { BottomPanel } from "./ui/BottomPanel";
import { IconButton } from "./ui/controls";
import {
  CloseIcon,
  OrbitIcon,
  SlidersIcon,
  WaveIcon,
} from "./ui/icons";

type Tab = "orbit" | "audio" | "events";

const TABS: { id: Tab; label: string; icon: typeof OrbitIcon }[] = [
  { id: "orbit", label: "Orbit", icon: OrbitIcon },
  { id: "audio", label: "Audio", icon: WaveIcon },
  { id: "events", label: "Events", icon: SlidersIcon },
];

export function MobileDock() {
  const [open, setOpen] = useState<Tab | null>(null);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 lg:hidden">
      <AnimatePresence>
        {open && (
          <motion.div
            key="sheet"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 34 }}
            className="flex max-h-[74vh] flex-col overflow-hidden rounded-t-2xl border-t border-white/10 bg-[#0a0711]/95 backdrop-blur-2xl"
          >
            <div className="flex items-center justify-between border-b border-white/[0.06] px-4 py-2.5">
              <span className="label">
                {open === "orbit"
                  ? "Orbital System"
                  : open === "audio"
                    ? "Audio Synthesis"
                    : "Events & Recording"}
              </span>
              <IconButton
                onClick={() => setOpen(null)}
                aria-label="Close panel"
              >
                <CloseIcon size={11} />
              </IconButton>
            </div>
            <div className="thin-scrollbar min-h-0 flex-1 overflow-y-auto p-2.5">
              {open === "orbit" && (
                <div className="h-[62vh]">
                  <LeftPanel />
                </div>
              )}
              {open === "audio" && (
                <div className="h-[62vh]">
                  <RightPanel />
                </div>
              )}
              {open === "events" && <BottomPanel embedded />}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex border-t border-white/10 bg-[#07050c]/95 backdrop-blur-xl">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = open === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setOpen(active ? null : tab.id)}
              className={clsx(
                "flex flex-1 flex-col items-center gap-1 py-2.5 text-[7.5px] uppercase tracking-[0.18em] transition",
                active ? "text-cream" : "text-cream/35",
              )}
            >
              <Icon size={14} />
              {tab.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
