import React from "react";
import { AbsoluteFill, Img, staticFile, useVideoConfig } from "remotion";
import { C, Logo, fontFamily } from "./Pitch";

// QR de relleno (no escaneable): reemplazar por el QR real de WhatsApp antes de publicar
const QrFalso: React.FC<{ size: number }> = ({ size }) => {
  const n = 25;
  const cell = size / n;
  const finder = (x: number, y: number) =>
    x < 7 && y < 7 ? [x, y] : x >= n - 7 && y < 7 ? [x - (n - 7), y] : x < 7 && y >= n - 7 ? [x, y - (n - 7)] : null;
  const rects: React.ReactNode[] = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const f = finder(x, y);
      const on = f
        ? Math.max(Math.abs(f[0] - 3), Math.abs(f[1] - 3)) !== 2
        : ((x * 7 + y * 13 + x * y) % 5) < 2;
      if (on) rects.push(<rect key={`${x}-${y}`} x={x * cell} y={y * cell} width={cell} height={cell} />);
    }
  return (
    <div style={{ background: "white", padding: size * 0.07, borderRadius: size * 0.08 }}>
      <svg width={size} height={size} fill={C.bg}>
        {rects}
      </svg>
    </div>
  );
};

const Laptop: React.FC<{ width: number }> = ({ width }) => {
  const h = width * (900 / 1440);
  return (
    <div style={{ width: width * 1.12 }}>
      <div
        style={{
          margin: "0 auto",
          width: width + 24,
          padding: 12,
          background: "#0b1120",
          borderRadius: 22,
          border: "2px solid #334155",
          boxShadow: "0 50px 120px rgba(0,0,0,0.65), 0 0 120px rgba(79,70,229,0.35)",
        }}
      >
        <Img src={staticFile("capturas/desktop-carrito.png")} style={{ width, height: h, display: "block", borderRadius: 10 }} />
      </div>
      <div
        style={{
          height: width * 0.035,
          background: "linear-gradient(#475569, #1e293b)",
          borderRadius: "0 0 24px 24px",
        }}
      />
    </div>
  );
};

// Recorte del ticket dentro de f4-boleta.png (1440x900): x 528..912, y 88..734
const Boleta: React.FC<{ width: number; rotate: number }> = ({ width, rotate }) => {
  const s = width / 384;
  return (
    <div
      style={{
        width,
        height: 646 * s,
        overflow: "hidden",
        position: "relative",
        borderRadius: 8,
        background: "white",
        transform: `rotate(${rotate}deg)`,
        boxShadow: "0 40px 90px rgba(0,0,0,0.6)",
      }}
    >
      <Img
        src={staticFile("capturas/f4-boleta.png")}
        style={{ position: "absolute", width: 1440 * s, maxWidth: "none", left: -528 * s, top: -88 * s }}
      />
    </div>
  );
};

const Titular: React.FC<{ size: number; align: "left" | "center"; subW?: number }> = ({ size, align, subW }) => (
  <div style={{ textAlign: align }}>
    <div style={{ fontFamily, fontWeight: 800, fontSize: size, lineHeight: 1.1, letterSpacing: "-0.04em", color: C.text }}>
      La caja de tu bodega,{" "}
      <span
        style={{
          background: C.indigo,
          padding: "0 0.16em",
          borderRadius: "0.14em",
          boxShadow: "0 16px 60px rgba(79,70,229,0.6)",
          whiteSpace: "nowrap",
        }}
      >
        ordenada.
      </span>
    </div>
    <div
      style={{
        fontFamily,
        fontWeight: 500,
        fontSize: size * 0.36,
        lineHeight: 1.3,
        color: "#cbd5e1",
        marginTop: size * 0.32,
        maxWidth: subW,
      }}
    >
      Vende más rápido, sin errores y controla todo desde tu celular.
    </div>
  </div>
);

const Cta: React.FC<{ qr: number; font: number }> = ({ qr, font }) => (
  <div style={{ display: "flex", alignItems: "center", gap: font * 0.7 }}>
    <QrFalso size={qr} />
    <div>
      <div
        style={{
          fontFamily,
          fontWeight: 800,
          fontSize: font,
          color: C.bg,
          background: "white",
          padding: `${font * 0.4}px ${font * 0.8}px`,
          borderRadius: 999,
          boxShadow: "0 20px 70px rgba(129,140,248,0.55)",
          whiteSpace: "nowrap",
        }}
      >
        Empieza hoy gratis →
      </div>
      <div style={{ fontFamily, fontWeight: 500, fontSize: font * 0.5, color: C.muted, marginTop: font * 0.45 }}>
        Escanea y escríbenos por WhatsApp
      </div>
    </div>
  </div>
);

const Fondo: React.FC = () => (
  <AbsoluteFill
    style={{
      background: `radial-gradient(circle at 80% 70%, rgba(79,70,229,0.55), transparent 55%), radial-gradient(circle at 10% 0%, rgba(99,102,241,0.25), transparent 45%), ${C.bg}`,
    }}
  >
    <AbsoluteFill
      style={{
        backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
        backgroundSize: "72px 72px",
        opacity: 0.3,
        maskImage: "radial-gradient(circle at 70% 70%, black, transparent 70%)",
      }}
    />
  </AbsoluteFill>
);

const Marca: React.FC<{ size: number }> = ({ size }) => (
  <div style={{ display: "flex", alignItems: "center", gap: size * 0.3 }}>
    <Logo size={size} />
    <span style={{ fontFamily, fontWeight: 800, fontSize: size * 0.8, color: C.text, letterSpacing: "-0.03em" }}>Kusa</span>
    <span style={{ fontFamily, fontWeight: 500, fontSize: size * 0.34, color: C.muted, marginLeft: size * 0.2 }}>
      Sistema de caja para bodegas
    </span>
  </div>
);

export const Flyer: React.FC = () => {
  const { height } = useVideoConfig();
  const story = height > 1500;

  if (!story) {
    return (
      <AbsoluteFill>
        <Fondo />
        <div style={{ position: "absolute", left: 72, top: 64, right: 72 }}>
          <Marca size={64} />
          <div style={{ marginTop: 52 }}>
            <Titular size={92} align="left" subW={420} />
          </div>
        </div>
        <div style={{ position: "absolute", right: -150, bottom: 205 }}>
          <Laptop width={660} />
        </div>
        <div style={{ position: "absolute", left: 455, bottom: 225 }}>
          <Boleta width={190} rotate={-6} />
        </div>
        <div style={{ position: "absolute", left: 72, bottom: 64 }}>
          <Cta qr={130} font={42} />
        </div>
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill>
      <Fondo />
      <div style={{ position: "absolute", left: 80, right: 80, top: 150, display: "flex", flexDirection: "column", alignItems: "center", gap: 70 }}>
        <Marca size={72} />
        <Titular size={124} align="center" />
      </div>
      <div style={{ position: "absolute", left: 40, top: 900 }}>
        <Laptop width={880} />
      </div>
      <div style={{ position: "absolute", right: 70, top: 1080 }}>
        <Boleta width={300} rotate={5} />
      </div>
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 150, display: "flex", justifyContent: "center" }}>
        <Cta qr={170} font={52} />
      </div>
    </AbsoluteFill>
  );
};
