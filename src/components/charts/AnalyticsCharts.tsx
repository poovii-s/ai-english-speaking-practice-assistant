"use client";

import React from "react";

export interface ActivityBarDatum {
  date: string;
  label: string;
  speakingMinutes: number;
  activitiesCount: number;
}

export function WeeklyActivityChart({
  data,
  metric = "speakingMinutes",
  height = 210,
}: {
  data: ActivityBarDatum[];
  metric?: "speakingMinutes" | "activitiesCount";
  height?: number;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-sm text-[#64748B]">
        No activity data available yet.
      </div>
    );
  }

  const values = data.map((d) => d[metric]);
  const maxVal = Math.max(...values, metric === "speakingMinutes" ? 10 : 3);
  const allZero = values.every((v) => v === 0);

  return (
    <div>
      {allZero && (
        <p className="mb-3 text-xs text-[#64748B]">
          No recorded sessions in this period yet — your progress bars will grow as you practice.
        </p>
      )}
      <div
        className="flex items-end justify-between gap-2 pt-4"
        style={{ height }}
        aria-label="Activity bar chart"
      >
        {data.map((item) => {
          const val = item[metric];
          const pct = maxVal > 0 ? Math.max(val > 0 ? 8 : 3, Math.round((val / maxVal) * 100)) : 3;
          return (
            <div key={item.date} className="group flex flex-1 flex-col items-center gap-2 h-full justify-end">
              <span className="text-[11px] font-semibold text-[#172554] opacity-80 group-hover:opacity-100">
                {val > 0 ? (metric === "speakingMinutes" ? `${val}m` : val) : "0"}
              </span>
              <div className="relative flex w-full max-w-[40px] flex-1 items-end rounded-lg bg-slate-100/90 p-0.5">
                <div
                  className={`w-full rounded-md transition-all duration-300 ${
                    val > 0
                      ? "bg-gradient-to-t from-[#4338CA] to-[#7C3AED]"
                      : "bg-slate-200"
                  }`}
                  style={{ height: `${pct}%` }}
                  title={`${item.date}: ${val} ${metric === "speakingMinutes" ? "min" : "activities"}`}
                />
              </div>
              <span className="text-[11px] font-medium text-[#64748B] truncate max-w-full">
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function GrammarErrorTrendChart({
  data,
}: {
  data: Array<{ attempt: number; errorCount: number; date: string }>;
}) {
  if (data.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center text-sm text-[#64748B]">
        Complete at least one Grammar Check to track error trends.
      </div>
    );
  }

  const width = 480;
  const height = 160;
  const padX = 28;
  const padY = 20;
  const maxErr = Math.max(...data.map((d) => d.errorCount), 5);

  const points = data.map((d, idx) => {
    const x =
      data.length === 1
        ? width / 2
        : padX + (idx / (data.length - 1)) * (width - padX * 2);
    const y = height - padY - (d.errorCount / maxErr) * (height - padY * 2);
    return { x, y, ...d };
  });

  const polyline = points.map((p) => `${p.x},${p.y}`).join(" ");

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-44 w-full min-w-[300px]"
        role="img"
        aria-label="Grammar error trend line chart"
      >
        <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#E2E8F0" />
        <line x1={padX} y1={padY} x2={padX} y2={height - padY} stroke="#E2E8F0" />
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#06B6D4"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={polyline}
          />
        )}
        {points.map((p) => (
          <g key={p.attempt}>
            <circle cx={p.x} cy={p.y} r="5" fill="#4338CA" stroke="#FFFFFF" strokeWidth="2" />
            <text
              x={p.x}
              y={p.y - 10}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#172554"
            >
              {p.errorCount}
            </text>
            <text
              x={p.x}
              y={height - 4}
              textAnchor="middle"
              fontSize="10"
              fill="#64748B"
            >
              #{p.attempt}
            </text>
          </g>
        ))}
      </svg>
    </div>
  );
}
