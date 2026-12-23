"use client";

import { useEffect, useState } from "react";

export function getTimeGreeting(date: Date = new Date()): string {
  const hour = date.getHours();

  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  if (hour >= 17 && hour < 21) return "Good evening";
  return "Good night";
}

export function TimeGreeting({ className }: { className?: string }) {
  const [greeting, setGreeting] = useState("Good day");

  useEffect(() => {
    const update = () => setGreeting(getTimeGreeting());

    update();
    const timer = window.setInterval(update, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return <span className={className}>{greeting}</span>;
}
