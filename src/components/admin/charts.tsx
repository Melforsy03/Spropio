// Gráficos del panel en HTML/CSS (sin librería). Una sola serie: color de marca, sin leyenda;
// el título de la tarjeta dice qué se grafica. Tooltip al pasar el mouse y tabla accesible.

const compact = new Intl.NumberFormat("es-EC", { notation: "compact", maximumFractionDigits: 1 });

/** Columnas por día. */
export function DailyColumns({ data, label }: { data: { date: string; count: number }[]; label: string }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  // Marcas del eje Y redondeadas.
  const step = Math.max(1, Math.ceil(max / 4));
  const top = step * 4;
  const fmt = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString("es-EC", { day: "numeric", month: "short" });

  return (
    <figure>
      <div className="flex gap-2">
        <div className="flex h-44 flex-col justify-between pb-0 text-right text-[11px] tabular-nums text-muted-foreground" aria-hidden>
          {[4, 3, 2, 1, 0].map((i) => (
            <span key={i} className="-translate-y-1/2 leading-none first:translate-y-0 last:translate-y-0">
              {compact.format(step * i)}
            </span>
          ))}
        </div>
        <div className="relative flex-1">
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="border-t border-border" />
            ))}
          </div>
          <div className="relative flex h-44 items-end gap-[2px]" role="img" aria-label={label}>
            {data.map((d) => (
              <div key={d.date} className="group relative flex h-full flex-1 items-end justify-center">
                <div
                  className="w-full max-w-6 rounded-t-[4px] bg-brand-orange transition group-hover:bg-brand-orange-hover"
                  style={{ height: `${(d.count / top) * 100}%`, minHeight: d.count ? 2 : 0 }}
                />
                <div className="pointer-events-none absolute bottom-full z-10 mb-1 hidden rounded-lg bg-brand-black px-2.5 py-1.5 text-xs whitespace-nowrap text-white shadow-lg group-hover:block">
                  <span className="text-white/70">{fmt(d.date)}</span> · <strong>{d.count}</strong>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="mt-2 flex justify-between pl-8 text-[11px] text-muted-foreground" aria-hidden>
        <span>{fmt(data[0].date)}</span>
        <span>{fmt(data[Math.floor(data.length / 2)].date)}</span>
        <span>{fmt(data[data.length - 1].date)}</span>
      </div>
      <table className="sr-only">
        <caption>{label}</caption>
        <tbody>
          {data.map((d) => (
            <tr key={d.date}>
              <th>{d.date}</th>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

/** Barras horizontales con el valor en la punta. */
export function HorizontalBars({ data }: { data: { label: string; value: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  if (data.length === 0) return <p className="py-8 text-center text-sm text-muted-foreground">Sin datos en este periodo.</p>;
  return (
    <ul className="space-y-3">
      {data.map((d) => (
        <li key={d.label} className="grid grid-cols-[110px_minmax(0,1fr)] items-center gap-3 text-sm">
          <span className="truncate text-muted-foreground">{d.label}</span>
          <span className="flex items-center gap-2">
            <span className="h-3 rounded-r-[4px] bg-brand-orange" style={{ width: `${(d.value / max) * 85}%`, minWidth: 3 }} />
            <span className="font-semibold tabular-nums">{d.value}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}
