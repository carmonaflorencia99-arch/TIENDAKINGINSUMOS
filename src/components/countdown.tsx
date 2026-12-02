"use client";
/** Cuenta regresiva de campañas (Black Friday, Cyber Week…) que corre segundo a segundo. */
import Link from "next/link";
import { useEffect, useState } from "react";
import { activeCampaign, upcomingCampaign, type Campaign } from "@/lib/promo";

/** Hora actual que se actualiza cada segundo. null hasta montar (evita diferencias con el servidor). */
function useNow(): number | null {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}

const pad = (n: number) => String(n).padStart(2, "0");

function parts(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  return { d: Math.floor(t / 86400), h: Math.floor((t % 86400) / 3600), m: Math.floor((t % 3600) / 60), s: t % 60 };
}

/** Qué mostrar ahora: la campaña vigente (cuenta hasta el final) o la próxima (cuenta hasta el inicio). */
function campaignState(now: number): { campaign: Campaign; phase: "live" | "soon"; target: number } | null {
  const live = activeCampaign(now);
  if (live) return { campaign: live, phase: "live", target: live.ends };
  const soon = upcomingCampaign(now);
  if (soon) return { campaign: soon, phase: "soon", target: soon.starts };
  return null;
}

/** Dígitos en cajitas: 2d 03:41:22 */
export function CountdownDigits({ target, size = "sm" }: { target: number; size?: "sm" | "lg" }) {
  const now = useNow();
  const { d, h, m, s } = parts(now == null ? 0 : target - now);
  const box =
    size === "lg"
      ? "min-w-[64px] border border-gold/60 bg-paper/5 px-2 py-2 text-[34px] md:min-w-[84px] md:text-[48px]"
      : "min-w-[30px] bg-paper/10 px-1.5 py-0.5 text-[13px]";
  const label = size === "lg" ? "mt-1.5 block text-[10px] tracking-[2px] text-paper/60" : "hidden";
  const units: [string, string][] = [
    ...(d > 0 ? ([[String(d), "días"]] as [string, string][]) : []),
    [pad(h), "horas"],
    [pad(m), "min"],
    [pad(s), "seg"],
  ];
  return (
    <span className="inline-flex items-start gap-1.5 tabular-nums md:gap-2" aria-live="off">
      {units.map(([v, u], i) => (
        <span key={u} className="inline-flex items-start gap-1.5 md:gap-2">
          {i > 0 && <span className={size === "lg" ? "pt-2 text-[28px] text-gold md:text-[40px]" : "text-gold"}>:</span>}
          <span className="text-center">
            <span className={`inline-block font-medium leading-none text-paper ${box}`}>{now == null ? "--" : v}</span>
            <span className={label}>{u}</span>
          </span>
        </span>
      ))}
    </span>
  );
}

/**
 * Barra de anuncios de arriba. Durante una campaña (o en las 48 h previas) muestra
 * la cuenta regresiva; el resto del tiempo, el texto de anuncios de siempre.
 */
export function CampaignBar({ fallback }: { fallback: string | null }) {
  const now = useNow();
  const st = now == null ? null : campaignState(now);
  if (!st) {
    if (!fallback) return null;
    return (
      <div className="bg-ink px-4 py-2.5 text-center text-[11px] font-normal uppercase leading-4 tracking-[2px] text-paper">
        {fallback}
      </div>
    );
  }
  const { campaign, phase, target } = st;
  return (
    <Link
      href={campaign.path}
      className="campaign-bar block bg-ink px-3 py-2 text-center text-[11px] font-normal uppercase leading-5 tracking-[2px] text-paper"
    >
      <span className="inline-flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <span className="inline-flex items-center gap-2">
          <span className="campaign-dot" aria-hidden />
          <span className="font-medium text-gold">{campaign.name}</span>
          <span>{phase === "soon" ? "arranca en" : "termina en"}</span>
        </span>
        <CountdownDigits target={target} />
        <span className="hidden sm:inline">
          {phase === "soon" ? `· hasta ${campaign.maxPct}% OFF` : `· hasta ${campaign.maxPct}% OFF`}{" "}
          <span className="text-gold" aria-hidden>→</span>
        </span>
      </span>
    </Link>
  );
}

/** Cuenta regresiva grande para el banner del inicio y la página de la campaña. */
export function CampaignCountdown({ starts, ends }: { starts: number; ends: number }) {
  // Recibe solo las fechas: un objeto de campaña (con funciones) no se puede pasar a un componente de cliente
  const now = useNow();
  if (now == null) return <div className="h-[86px] md:h-[104px]" aria-hidden />;
  const soon = now < starts;
  if (now >= ends) return null;
  return (
    <div className="flex flex-col items-center gap-3">
      <span className="text-[11px] font-medium uppercase tracking-[3px] text-paper/70">
        {soon ? "Arranca en" : "Termina en"}
      </span>
      <CountdownDigits target={soon ? starts : ends} size="lg" />
    </div>
  );
}
