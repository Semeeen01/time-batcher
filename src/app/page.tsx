"use client";

import { useEffect, useState } from "react";
import styles from "./page.module.css";

type Schedule = { name: string; startHour: number; endHour: number };
type BatchState = Schedule & { start: Date; end: Date; remaining: number; progress: number; active: boolean };

const schedule: Schedule[] = [
  { name: "Morning Batch", startHour: 9, endHour: 12 },
  { name: "Afternoon Batch", startHour: 12, endHour: 15 },
  { name: "Evening Batch", startHour: 15, endHour: 18 },
];

function getBatchState(now: Date): BatchState {
  const secondsNow = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds() + now.getMilliseconds() / 1000;
  const current = schedule.find(({ startHour, endHour }) => secondsNow >= startHour * 3600 && secondsNow < endHour * 3600);
  const next = current ?? schedule[0];
  const start = new Date(now);
  const end = new Date(now);

  if (current) {
    start.setHours(current.startHour, 0, 0, 0);
    end.setHours(current.endHour, 0, 0, 0);
    const duration = end.getTime() - start.getTime();
    return { ...current, start, end, remaining: Math.max(0, end.getTime() - now.getTime()), progress: ((now.getTime() - start.getTime()) / duration) * 100, active: true };
  }

  start.setHours(next.startHour, 0, 0, 0);
  if (secondsNow >= 18 * 3600) start.setDate(start.getDate() + 1);
  end.setTime(start.getTime() + 3 * 60 * 60 * 1000);
  return { ...next, name: "Batch Not Started", start, end, remaining: Math.max(0, start.getTime() - now.getTime()), progress: 0, active: false };
}

function pad(value: number) { return String(value).padStart(2, "0"); }

function formatCountdown(milliseconds: number) {
  const totalSeconds = Math.ceil(milliseconds / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

function formatTime(date: Date) {
  return date.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
}

export default function Home() {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const timer = window.setInterval(() => setNow(new Date()), 100);
    return () => window.clearInterval(timer);
  }, []);

  if (!now) {
    return <main className={styles.shell} aria-busy="true"><div className={styles.ambient} aria-hidden="true" /><p className={styles.loading}>SYNCING LOCAL TIME<span>...</span></p></main>;
  }

  const batch = getBatchState(now);
  const hour12 = now.getHours() % 12 || 12;
  const dateLabel = now.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric" });
  const progress = batch.active ? Math.min(100, Math.max(0, batch.progress)) : 0;

  return (
    <main className={styles.shell}>
      <div className={styles.ambient} aria-hidden="true" />
      <div className={styles.grid} aria-hidden="true" />
      <header className={styles.header}>
        <a className={styles.brand} href="#dashboard" aria-label="Batch Control home"><span className={styles.brandMark} aria-hidden="true">B</span><span>BATCH<span className={styles.brandAccent}>CTRL</span></span></a>
        <div className={styles.system}><span className={styles.systemDot} />LOCAL SYSTEM ONLINE</div>
      </header>

      <section className={styles.dashboard} id="dashboard" aria-label="Batch Time Controller">
        <section className={`${styles.panel} ${styles.clockPanel}`} aria-labelledby="clock-heading">
          <div className={styles.panelLabel} id="clock-heading"><span className={styles.labelMark} />LIVE CLOCK</div>
          <div className={styles.clock} aria-live="off">
            <span>{pad(hour12)}:{pad(now.getMinutes())}<span className={styles.seconds}>:{pad(now.getSeconds())}</span></span>
            <span className={styles.ampm}>{now.getHours() >= 12 ? "PM" : "AM"}</span>
          </div>
          <p className={styles.date}>{dateLabel}</p>
          <div className={styles.clockRule}><span />LOCAL TIME ZONE<span /></div>
        </section>

        <section className={`${styles.panel} ${styles.batchPanel}`} aria-labelledby="batch-heading">
          <div className={styles.batchTop}>
            <div className={styles.panelLabel}><span className={styles.labelMark} />CURRENT BATCH</div>
            <div className={`${styles.status} ${batch.active ? styles.statusLive : styles.statusIdle}`}><span className={styles.statusDot} />{batch.active ? "IN PROGRESS" : "STANDBY"}</div>
          </div>
          <div className={styles.batchTitleWrap}>
            <p className={styles.eyebrow}>SCHEDULED SESSION</p>
            <h1 className={styles.batchName} id="batch-heading">{batch.name}</h1>
            <p className={styles.window}>{formatTime(batch.start)} <span>—</span> {formatTime(batch.end)}</p>
          </div>
          <div className={styles.metrics}>
            <div><p className={styles.metricLabel}>{batch.active ? "TIME REMAINING" : "TIME TO START"}</p><p className={styles.countdown} aria-label={`${formatCountdown(batch.remaining)} remaining`}>{formatCountdown(batch.remaining)}</p></div>
            <div className={styles.progressMetric}><p className={styles.metricLabel}>SESSION PROGRESS</p><p className={styles.progressValue}>{Math.floor(progress)}<span>%</span></p></div>
          </div>
          <div className={styles.progressArea}>
            <div className={styles.progressTrack} role="progressbar" aria-label="Batch completion" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.floor(progress)}>
              <div className={styles.progressFill} style={{ width: `${progress}%` }} />
            </div>
            <div className={styles.progressScale}><span>SESSION START</span><span>SESSION END</span></div>
          </div>
        </section>
      </section>
      <footer className={styles.footer}><span />AUTO-SYNC ENABLED <b>·</b> BROWSER LOCAL TIME<span /></footer>
    </main>
  );
}
