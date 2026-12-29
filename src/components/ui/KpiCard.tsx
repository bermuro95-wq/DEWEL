"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

export function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  tone = "teal",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: LucideIcon;
  tone?: "teal" | "navy" | "slate";
}) {
  const reduce = useReducedMotion();
  const tones = {
    teal: "bg-dewel-teal-50 text-dewel-teal-600",
    navy: "bg-dewel-navy-100 text-dewel-navy",
    slate: "bg-dewel-neutral-100 text-dewel-neutral-600",
  };

  return (
    <motion.div
      className="kpi-card"
      initial={reduce ? false : { opacity: 0, y: 12 }}
      whileInView={reduce ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.4 }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-dewel-neutral-500">{label}</p>
          <p className="mt-2 text-3xl font-bold tracking-tight text-dewel-navy">
            {value}
          </p>
          {hint ? (
            <p className="mt-1 text-xs text-dewel-neutral-400">{hint}</p>
          ) : null}
        </div>
        <div className={`rounded-xl p-2.5 ${tones[tone]}`}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
    </motion.div>
  );
}
