"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function Grafico({ datos }: { datos: { dia: string; total: number }[] }) {
  return (
    <div className="h-72 w-full">
      <ResponsiveContainer>
        <BarChart data={datos} margin={{ left: 8, right: 8 }}>
          <CartesianGrid vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="dia" tick={{ fontSize: 16 }} tickLine={false} axisLine={false} />
          <YAxis tick={{ fontSize: 16 }} tickLine={false} axisLine={false} tickFormatter={(v) => `S/ ${v}`} />
          <Tooltip formatter={(v) => [`S/ ${Number(v).toFixed(2)}`, "Ventas"]} cursor={{ fill: "#f1f5f9" }} />
          <Bar dataKey="total" fill="#4338ca" radius={[8, 8, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
