import { useEffect, useRef, useState } from "react";

const bootKey = "apartment.booted";
type Power = "boot" | "intro" | "on" | "off";

export function useMonitor(showProjects: boolean) {
  const [ready, setReady] = useState(false);
  const photo = useRef<HTMLImageElement>(null);
  const [power, setPower] = useState<Power>(() => {
    if (showProjects || location.pathname !== "/") return "on";
    try {
      return sessionStorage.getItem(bootKey) ? "on" : "boot";
    } catch {
      return "boot";
    }
  });
  useEffect(() => {
    if (power !== "boot") return;
    try {
      sessionStorage.setItem(bootKey, "1");
    } catch {
      // Storage can be disabled. Keep the startup local to this document.
    }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const image = photo.current!;
    let timer: number;
    function start() {
      setReady(true);
      timer = window.setTimeout(
        () => setPower(reduced ? "on" : "intro"),
        reduced ? 700 : 2800,
      );
    }
    if (image.complete) start();
    else {
      image.addEventListener("load", start);
      image.addEventListener("error", start);
    }
    return () => {
      image.removeEventListener("load", start);
      image.removeEventListener("error", start);
      clearTimeout(timer);
    };
  }, [power]);

  function togglePower() {
    setPower((current) => (current === "off" ? "on" : "off"));
  }
  return { power, photo, ready, togglePower };
}

// Fictional boot messages for the CRT, independent of the visitor's machine.
const bootLines = [
  "MANAS / ROM  1.0",
  "Checking memory ............... 65536K",
  "Loading kernel /boot/manas",
  "Unpacking initramfs...",
  "Starting kernel...",
  "[ 0.0000 ] Console: tty0",
  "[ 0.0120 ] clocksource: monotonic",
  "[ 0.0326 ] ACPI: power button detected",
  "[ 0.0521 ] input: AT keyboard",
  "[ 0.0774 ] input: PS/2 mouse",
  "[ 0.1300 ] fb0: amber phosphor display",
  "[ 0.1422 ] EXT4-fs: mounted root",
  "[ 0.1918 ] Init: switching to userspace",
  "[ OK ] Mounted /home/manas",
  "[ OK ] Reached local file systems",
  "[ OK ] Started device manager",
  "[ OK ] Loaded console font",
  "[ OK ] Activated swap",
  "[ OK ] Started system clock",
  "[ OK ] Started session bus",
  "[ OK ] Initialized sound device",
  "[ OK ] Started audio service",
  "[ OK ] Started window manager",
  "[ OK ] Indexed ~/Projects",
  "[ OK ] Loaded snowflake module",
  "[ OK ] Mounted /mnt/meadow",
  "[ OK ] Reached graphical target",
  "",
  "manas@apartment:~$ startx",
];

export function BootLog() {
  const [count, setCount] = useState(() =>
    matchMedia("(prefers-reduced-motion: reduce)").matches
      ? bootLines.length
      : 1,
  );
  useEffect(() => {
    if (count === bootLines.length) return;
    const timer = window.setTimeout(
      () => setCount(count + 1),
      [1, 4, 13, 27].includes(count) ? 215 : 55,
    );
    return () => clearTimeout(timer);
  }, [count]);
  return (
    <div className="boot-log" role="status" aria-label="Starting desktop">
      <div aria-hidden="true">
        {bootLines.slice(0, count).map((line, i) => (
          <div key={i}>{line}</div>
        ))}
      </div>
    </div>
  );
}
