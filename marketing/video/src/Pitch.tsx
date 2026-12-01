import React from "react";
import {
  AbsoluteFill,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { Audio } from "remotion";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { slide } from "@remotion/transitions/slide";
import { fade } from "@remotion/transitions/fade";
import { loadFont } from "@remotion/google-fonts/BricolageGrotesque";
import { loadFont as loadHand } from "@remotion/google-fonts/Caveat";

export const { fontFamily } = loadFont("normal", { weights: ["500", "700", "800"] });
const { fontFamily: hand } = loadHand("normal", { weights: ["700"] });

// Marca: slate + índigo (mismos tonos que la app)
export const C = {
  bg: "#020617",
  panel: "#0f172a",
  line: "#1e293b",
  indigo: "#4f46e5",
  indigoSoft: "#818cf8",
  text: "#f8fafc",
  muted: "#94a3b8",
  green: "#047857",
  red: "#dc2626",
};

export type PitchProps = { voz: boolean };

const useVertical = () => {
  const { width, height } = useVideoConfig();
  return height > width;
};

const pop = (frame: number, fps: number, delay = 0) =>
  spring({ frame: frame - delay, fps, config: { damping: 14, stiffness: 180 } });

/* ---------- Fondo ---------- */
const Fondo: React.FC = () => {
  const frame = useCurrentFrame();
  const x = 50 + Math.sin(frame / 90) * 20;
  const y = 35 + Math.cos(frame / 120) * 15;
  return (
    <AbsoluteFill
      style={{
        background: `radial-gradient(circle at ${x}% ${y}%, rgba(79,70,229,0.45), transparent 55%), radial-gradient(circle at ${100 - x}% ${100 - y}%, rgba(99,102,241,0.18), transparent 50%), ${C.bg}`,
      }}
    >
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
          backgroundSize: "80px 80px",
          opacity: 0.25,
          maskImage: "radial-gradient(circle at 50% 50%, black, transparent 75%)",
        }}
      />
    </AbsoluteFill>
  );
};

/* ---------- Texto grande estilo TikTok: palabras entre *asteriscos* se resaltan ---------- */
const BigText: React.FC<{
  lines: string[];
  size?: number;
  delay?: number;
  align?: "left" | "center";
}> = ({ lines, size, delay = 0, align }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vertical = useVertical();
  const fs = size ?? (vertical ? 104 : 88);
  let i = 0;
  let on = false;
  return (
    <div
      style={{
        fontFamily,
        fontWeight: 800,
        fontSize: fs,
        lineHeight: 1.05,
        letterSpacing: "-0.03em",
        color: C.text,
        textAlign: align ?? (vertical ? "center" : "left"),
      }}
    >
      {lines.map((line, li) => (
        <div key={li}>
          {line.split(" ").map((raw, wi) => {
            if (raw.startsWith("*")) on = true;
            const hl = on;
            if (raw.endsWith("*")) on = false;
            const word = raw.replace(/\*/g, "").replace(/_/g, " ");
            const p = pop(frame, fps, delay + i++ * 3);
            return (
              <span
                key={wi}
                style={{
                  display: "inline-block",
                  marginRight: "0.25em",
                  transform: `translateY(${(1 - p) * 40}px) scale(${0.7 + 0.3 * p})`,
                  opacity: p,
                  ...(hl && {
                    background: C.indigo,
                    padding: "0 0.18em",
                    borderRadius: "0.15em",
                    boxShadow: `0 10px 40px rgba(79,70,229,0.55)`,
                  }),
                }}
              >
                {word}
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

/* ---------- Captura con zoom hacia un botón ---------- */
const Shot: React.FC<{
  src: string;
  w: number; // tamaño real de la imagen
  h: number;
  focus: [number, number]; // punto a enfocar, en px de la imagen
  zoom: number;
  at?: number; // frame en que empieza el zoom
  boxW: number;
  boxH: number;
}> = ({ src, w, h, focus, zoom, at = 25, boxW, boxH: boxHMax }) => {
  let boxH = boxHMax;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = pop(frame, fps);
  const p = spring({ frame: frame - at, fps, config: { damping: 200 }, durationInFrames: 30 });
  const vertical = useVertical();
  // horizontal: la caja toma la proporción de la imagen; vertical: recorte tipo "cover"
  if (!vertical) boxH = Math.min(boxH, (boxW * h) / w);
  const base = Math.max(boxW / w, boxH / h);
  const s0 = base;
  const s1 = base * (vertical ? 1 + (zoom - 1) * 0.5 : zoom); // en vertical ya parte recortado
  const s = s0 + (s1 - s0) * p;
  // sin zoom: imagen centrada; con zoom: el foco al centro de la caja
  const tx0 = (boxW - w * s0) / 2;
  const ty0 = (boxH - h * s0) / 2;
  const tx1 = boxW / 2 - focus[0] * s1;
  const ty1 = boxH / 2 - focus[1] * s1;
  const clamp = (v: number, min: number) => Math.min(0, Math.max(min, v));
  const tx = clamp(tx0 + (tx1 - tx0) * p, boxW - w * s);
  const ty = clamp(ty0 + (ty1 - ty0) * p, boxH - h * s);
  const ring = interpolate(frame - at - 30, [0, 30], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "extend",
  });
  return (
    <div
      style={{
        width: boxW,
        height: boxH,
        borderRadius: 28,
        overflow: "hidden",
        position: "relative",
        background: "#f1f5f9",
        border: `2px solid ${C.line}`,
        boxShadow: "0 40px 120px rgba(0,0,0,0.6), 0 0 0 10px rgba(79,70,229,0.12)",
        transform: `translateY(${(1 - enter) * 120}px) rotate(${(1 - enter) * -4}deg)`,
        opacity: enter,
      }}
    >
      <Img
        src={staticFile(`capturas/${src}`)}
        style={{
          position: "absolute",
          width: w,
          height: h,
          maxWidth: "none",
          transformOrigin: "0 0",
          transform: `translate(${tx}px, ${ty}px) scale(${s})`,
        }}
      />
      {ring > 0 && (
        <div
          style={{
            position: "absolute",
            left: boxW / 2,
            top: boxH / 2,
            width: 300,
            height: 300,
            marginLeft: -150,
            marginTop: -150,
            borderRadius: "50%",
            border: `6px solid ${C.indigoSoft}`,
            transform: `scale(${0.6 + (ring % 1) * 1.2})`,
            opacity: 1 - (ring % 1),
          }}
        />
      )}
    </div>
  );
};

/* ---------- Celular con captura móvil ---------- */
const Phone: React.FC<{ src: string; scroll?: number; height: number }> = ({
  src,
  scroll = 0,
  height,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = pop(frame, fps);
  const y = interpolate(frame, [30, 110], [0, -scroll], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  const width = height * (390 / 844);
  return (
    <div
      style={{
        width: width + 28,
        height: height + 28,
        padding: 14,
        borderRadius: 64,
        background: "#0b1120",
        border: "3px solid #334155",
        boxShadow: "0 40px 120px rgba(0,0,0,0.6), 0 0 80px rgba(79,70,229,0.35)",
        transform: `translateY(${(1 - enter) * 200}px) rotate(${(1 - enter) * 8}deg)`,
        opacity: enter,
      }}
    >
      <div style={{ width, height, borderRadius: 50, overflow: "hidden", position: "relative" }}>
        <Img
          src={staticFile(`capturas/${src}`)}
          style={{ width, position: "absolute", top: y, maxWidth: "none" }}
        />
      </div>
    </div>
  );
};

/* ---------- Plantilla de escena: texto + visual ---------- */
const Escena: React.FC<{ text: React.ReactNode; visual: (box: { w: number; h: number }) => React.ReactNode }> = ({
  text,
  visual,
}) => {
  const vertical = useVertical();
  if (vertical) {
    return (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "120px 60px", gap: 70 }}>
        <div>{text}</div>
        {visual({ w: 960, h: 1100 })}
      </AbsoluteFill>
    );
  }
  return (
    <AbsoluteFill style={{ flexDirection: "row", alignItems: "center", padding: "0 90px", gap: 70 }}>
      <div style={{ width: 700 }}>{text}</div>
      {visual({ w: 980, h: 760 })}
    </AbsoluteFill>
  );
};

const Pills: React.FC<{ items: { label: string; color: string }[]; delay: number }> = ({ items, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vertical = useVertical();
  return (
    <div style={{ display: "flex", gap: 20, marginTop: 36, justifyContent: vertical ? "center" : "flex-start" }}>
      {items.map((it, i) => {
        const p = pop(frame, fps, delay + i * 6);
        return (
          <div
            key={it.label}
            style={{
              fontFamily,
              fontWeight: 700,
              fontSize: 44,
              color: "white",
              background: it.color,
              padding: "14px 34px",
              borderRadius: 999,
              transform: `scale(${p})`,
            }}
          >
            {it.label}
          </div>
        );
      })}
    </div>
  );
};

/* ---------- Escenas ---------- */
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vertical = useVertical();
  const enter = pop(frame, fps, 4);
  const strike = interpolate(frame, [95, 110], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const shake = frame > 110 && frame < 125 ? Math.sin(frame * 2.5) * 10 : 0;
  const cuaderno = (
    <div
      style={{
        width: vertical ? 820 : 760,
        padding: "40px 50px",
        background: "#fefce8",
        borderRadius: 16,
        backgroundImage: "repeating-linear-gradient(transparent 0 63px, #93c5fd 63px 65px)",
        boxShadow: "0 40px 100px rgba(0,0,0,0.55)",
        fontFamily: hand,
        fontSize: 58,
        color: "#1e3a8a",
        lineHeight: "65px",
        transform: `rotate(${-3 + shake / 4}deg) translateX(${shake}px) scale(${enter})`,
        position: "relative",
      }}
    >
      <div>Inca Kola ........ 3.50</div>
      <div>Pan x3 ............ 0.90</div>
      <div>Atún ............... 6.20</div>
      <div>Total ............. 11.60 ??</div>
      <div style={{ color: C.red }}>Vuelto ... ¿8.40? ¿9.40?</div>
      <div
        style={{
          position: "absolute",
          left: 40,
          right: 40,
          top: "56%",
          height: 10,
          background: C.red,
          borderRadius: 6,
          transformOrigin: "left",
          transform: `scaleX(${strike}) rotate(-8deg)`,
        }}
      />
    </div>
  );
  return (
    <Escena
      text={
        <div>
          <BigText lines={["¿Cansado de anotar", "en un *cuaderno*?"]} />
          <Sequence from={80} layout="none">
            <div style={{ marginTop: 30 }}>
              <BigText lines={["…y equivocarte", "con el *vuelto*"]} size={vertical ? 80 : 72} />
            </div>
          </Sequence>
        </div>
      }
      visual={() => cuaderno}
    />
  );
};

export const Logo: React.FC<{ size: number }> = ({ size }) => (
  <div
    style={{
      width: size,
      height: size,
      borderRadius: size * 0.24,
      background: `linear-gradient(135deg, ${C.indigoSoft}, ${C.indigo})`,
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      fontFamily,
      fontWeight: 800,
      fontSize: size * 0.6,
      color: "white",
      boxShadow: "0 30px 90px rgba(79,70,229,0.7)",
    }}
  >
    K
  </div>
);

const Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vertical = useVertical();
  const p = pop(frame, fps);
  const t = pop(frame, fps, 8);
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 50 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 40, flexDirection: vertical ? "column" : "row" }}>
        <div style={{ transform: `scale(${p}) rotate(${(1 - p) * -90}deg)` }}>
          <Logo size={vertical ? 240 : 200} />
        </div>
        <div
          style={{
            fontFamily,
            fontWeight: 800,
            fontSize: vertical ? 220 : 200,
            color: C.text,
            letterSpacing: "-0.04em",
            opacity: t,
            transform: `translateX(${vertical ? 0 : (1 - t) * -60}px)`,
          }}
        >
          Kusa
        </div>
      </div>
      <BigText
        lines={vertical ? ["La caja de tu bodega,", "*ordenada.*"] : ["La caja de tu bodega, *ordenada.*"]}
        size={vertical ? 84 : 76}
        delay={20}
        align="center"
      />
    </AbsoluteFill>
  );
};

const Escanea: React.FC = () => (
  <Escena
    text={<BigText lines={["*Escanea*", "productos con", "tu celular"]} />}
    visual={(b) => <Shot src="desktop-carrito.png" w={1440} h={900} focus={[928, 116]} zoom={2.4} boxW={b.w} boxH={b.h} />}
  />
);

const Cobra: React.FC = () => (
  <Escena
    text={
      <div>
        <BigText lines={["Cobra en", "*efectivo* o *Yape*"]} />
        <Pills
          delay={30}
          items={[
            { label: "Vuelto exacto", color: C.green },
            { label: "Yape", color: "#7c3aed" },
          ]}
        />
      </div>
    }
    visual={(b) => <Shot src="desktop-efectivo.png" w={1440} h={900} focus={[720, 460]} zoom={2} boxW={b.w} boxH={b.h} />}
  />
);

const Boleta: React.FC = () => (
  <Escena
    text={<BigText lines={["Emite *boletas*", "con QR", "al instante"]} />}
    visual={(b) => <Shot src="f4-boleta.png" w={1440} h={900} focus={[720, 420]} zoom={1.9} at={15} boxW={b.w} boxH={b.h} />}
  />
);

const Inventario: React.FC = () => {
  const vertical = useVertical();
  return (
    <Escena
      text={<BigText lines={["Controla tu", "*inventario*"]} />}
      visual={() => (
        <div style={{ flex: vertical ? undefined : 1, display: "flex", justifyContent: "center" }}>
          <Phone src="inv-movil.png" height={vertical ? 1050 : 760} scroll={0} />
        </div>
      )}
    />
  );
};

const Cierre: React.FC = () => (
  <Escena
    text={<BigText lines={["Cierra tu caja", "en *un_toque*"]} />}
    visual={(b) => <Shot src="cierre.png" w={1440} h={1100} focus={[720, 470]} zoom={1.9} at={15} boxW={b.w} boxH={b.h} />}
  />
);

const Ganancias: React.FC = () => (
  <Escena
    text={<BigText lines={["Mira cuánto", "has *ganado*", "desde tu casa"]} />}
    visual={(b) => <Shot src="dashboard.png" w={1440} h={900} focus={[400, 385]} zoom={2.3} boxW={b.w} boxH={b.h} />}
  />
);

const Unete: React.FC = () => {
  const vertical = useVertical();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: 80 }}>
      <BigText
        lines={vertical ? ["Únete a la", "nueva era de", "*bodegueros*", "*digitales*"] : ["Únete a la nueva era de", "*bodegueros_digitales*"]}
        size={vertical ? 120 : 112}
        align="center"
      />
    </AbsoluteFill>
  );
};

const Outro: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const vertical = useVertical();
  const p = pop(frame, fps);
  const cta = pop(frame, fps, 40);
  const pulse = 1 + Math.sin(frame / 6) * 0.025 * cta;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: vertical ? 70 : 50 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 36, transform: `scale(${p})` }}>
        <Logo size={vertical ? 170 : 150} />
        <div style={{ fontFamily, fontWeight: 800, fontSize: vertical ? 170 : 150, color: C.text, letterSpacing: "-0.04em" }}>
          Kusa
        </div>
      </div>
      <BigText
        lines={vertical ? ["Simple, rápido", "y *hecho_para_ti.*"] : ["Simple, rápido y *hecho_para_ti.*"]}
        size={vertical ? 88 : 76}
        delay={12}
        align="center"
      />
      <div
        style={{
          fontFamily,
          fontWeight: 800,
          fontSize: vertical ? 64 : 56,
          color: C.bg,
          background: "white",
          padding: "26px 60px",
          borderRadius: 999,
          transform: `scale(${cta * pulse})`,
          boxShadow: "0 20px 80px rgba(129,140,248,0.6)",
        }}
      >
        Empieza hoy gratis →
      </div>
      <div style={{ fontFamily, fontWeight: 500, fontSize: vertical ? 44 : 36, color: C.muted, opacity: cta }}>
        Escríbenos por WhatsApp · Piura · Catacaos
      </div>
    </AbsoluteFill>
  );
};

/* ---------- Línea de tiempo (30 fps) ---------- */
const T = 10; // frames de transición
export const ESCENAS: [React.FC, number][] = [
  [Hook, 160],
  [Reveal, 145],
  [Escanea, 100],
  [Cobra, 95],
  [Boleta, 105],
  [Inventario, 90],
  [Cierre, 90],
  [Ganancias, 105],
  [Unete, 115],
  [Outro, 180],
];
export const DURACION = ESCENAS.reduce((a, [, d]) => a + d, 0) - T * (ESCENAS.length - 1);

const transiciones = [slide({ direction: "from-right" }), slide({ direction: "from-bottom" }), fade()];

export const Pitch: React.FC<PitchProps> = ({ voz }) => (
  <AbsoluteFill style={{ background: C.bg }}>
    <Fondo />
    <TransitionSeries>
      {ESCENAS.flatMap(([Comp, d], i) => [
        <TransitionSeries.Sequence key={`s${i}`} durationInFrames={d}>
          <Comp />
        </TransitionSeries.Sequence>,
        i < ESCENAS.length - 1 ? (
          <TransitionSeries.Transition
            key={`t${i}`}
            presentation={transiciones[i % transiciones.length]}
            timing={springTiming({ config: { damping: 200 }, durationInFrames: T })}
          />
        ) : null,
      ]).filter(Boolean)}
    </TransitionSeries>
    {voz && <Audio src={staticFile("voz.mp3")} />}
  </AbsoluteFill>
);
