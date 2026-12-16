"use client";

import React, { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Booking } from "@/types";

interface BookingCalendarProps {
  startDate: string;
  endDate: string;
  minDate: string;
  existingBookings: Booking[];
  onChangeDates: (start: string, end: string) => void;
}

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, "0");
  const d = String(day).padStart(2, "0");
  return `${year}-${m}-${d}`;
}

export default function BookingCalendar({
  startDate,
  endDate,
  minDate,
  existingBookings,
  onChangeDates,
}: BookingCalendarProps) {
  const initialDate = useMemo(() => {
    const parsed = startDate ? new Date(startDate) : new Date();
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }, [startDate]);

  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());
  const [selectingEnd, setSelectingEnd] = useState(false);

  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();

  const monthLabel = new Date(viewYear, viewMonth, 1).toLocaleDateString(
    "en-IN",
    {
      month: "long",
      year: "numeric",
    }
  );

  const isDateBooked = (iso: string) =>
    existingBookings.some(
      (b) => iso >= b.start_date && iso <= b.end_date
    );

  const rangeHasBookedDate = (s: string, e: string) =>
    existingBookings.some(
      (b) => s <= b.end_date && e >= b.start_date
    );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleDayClick = (iso: string) => {
    if (iso < minDate || isDateBooked(iso)) return;

    if (!selectingEnd || iso < startDate) {
      onChangeDates(iso, iso);
      setSelectingEnd(true);
      return;
    }

    if (rangeHasBookedDate(startDate, iso)) {
      onChangeDates(iso, iso);
      setSelectingEnd(true);
      return;
    }

    onChangeDates(startDate, iso);
    setSelectingEnd(false);
  };

  return (
    <div className="rounded-2xl border border-zinc-800 bg-zinc-950/90 p-3.5">
      <div className="mb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={handlePrevMonth}
          className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:border-orange-500"
          aria-label="Previous month"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span className="text-xs font-bold text-white">{monthLabel}</span>
        <button
          type="button"
          onClick={handleNextMonth}
          className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:border-orange-500"
          aria-label="Next month"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-semibold text-zinc-500">
        {WEEKDAYS.map((d) => (
          <div key={d} className="py-1">
            {d}
          </div>
        ))}
      </div>

      <div className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
        {Array.from({ length: firstWeekday }).map((_, i) => (
          <div key={`empty-${i}`} />
        ))}

        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const day = idx + 1;
          const iso = toIsoDate(viewYear, viewMonth, day);
          const isPast = iso < minDate;
          const booked = isDateBooked(iso);
          const isStart = iso === startDate;
          const isEnd = iso === endDate;
          const inRange = iso > startDate && iso < endDate;

          return (
            <button
              key={iso}
              type="button"
              disabled={isPast || booked}
              onClick={() => handleDayClick(iso)}
              title={booked ? "Booked" : iso}
              className={`h-8 rounded-lg font-medium transition ${
                booked
                  ? "cursor-not-allowed bg-red-500/15 text-red-400 line-through"
                  : isPast
                  ? "cursor-not-allowed text-zinc-700"
                  : isStart || isEnd
                  ? "bg-orange-500 font-bold text-white shadow-sm shadow-orange-500/30"
                  : inRange
                  ? "bg-orange-500/20 text-orange-300"
                  : "text-zinc-200 hover:bg-zinc-800"
              }`}
            >
              {day}
            </button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-zinc-800/80 pt-2.5 text-[10px] text-zinc-400">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-orange-500" />
          Selected
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-red-500/40" />
          Booked
        </span>
        <span className="text-zinc-500">
          {selectingEnd ? "Pick return date" : "Click to set trip"}
        </span>
      </div>
    </div>
  );
}
