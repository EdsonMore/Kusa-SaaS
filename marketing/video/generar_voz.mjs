// Genera la voz en off del pitch y la deja sincronizada en public/voz.mp3.
//
//   node generar_voz.mjs              -> genera voz.mp3 (pide API key si no hay)
//   node generar_voz.mjs --render     -> además renderiza out/video_horizontal.mp4 y out/video_vertical.mp4
//   node generar_voz.mjs --proveedor=edge|openai|elevenlabs
//
// Proveedor (en este orden): ELEVENLABS_API_KEY > OPENAI_API_KEY > key pegada al preguntar >
// "edge" (voz neural gratuita es-PE-AlexNeural de Microsoft, requiere `pip install edge-tts`).
//
// Sincronía: cada frase se genera por separado y se coloca al inicio de su escena. Los tiempos se leen
// de ESCENAS en src/Pitch.tsx, así que si cambias la duración de una escena la voz se recoloca sola.
// Si una frase dura más que su escena, se acelera un poco (máx. 1.25x) para no pisar la siguiente.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { createInterface } from "node:readline/promises";

const FPS = 30;
const T = 10; // frames de transición (igual que en Pitch.tsx)
const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1];

const PERFIL =
  "Hombre peruano de 30 a 40 años, acento neutro de Lima o Piura. Voz cálida y cercana, como un amigo " +
  "que te recomienda algo que le funcionó, NO como vendedor de TV ni locutor. Natural, con respiraciones, " +
  "inflexiones y emoción reales; nada robótico. Sonríe al hablar. Pronuncia 'Kusa' como KÚ-sa y 'Yape' como YÁ-pe. " +
  "Haz pausas naturales en los puntos suspensivos.";

// Una frase por escena (mismo orden que ESCENAS en Pitch.tsx)
const FRASES = [
  { texto: "¿Cansado de anotar tus ventas en un cuaderno... y equivocarte con el vuelto?", tono: "Empático, comprensivo, como quien conoce el problema de cerca." },
  { texto: "Conoce Kusa. La caja de tu bodega, ordenada.", tono: "Cambio a esperanza, con una sonrisa; presenta algo bueno." },
  { texto: "Escanea productos con tu celular,", tono: "Entusiasta y ágil, enumerando beneficios." },
  { texto: "cobra en efectivo o Yape,", tono: "Entusiasta y ágil, continúa la enumeración." },
  { texto: "y emite boletas con QR al instante.", tono: "Entusiasta, cierra la enumeración con energía." },
  { texto: "Controla tu inventario,", tono: "Seguro y entusiasta, nueva enumeración." },
  { texto: "cierra tu caja en un toque,", tono: "Ligero, casi divertido por lo fácil que es." },
  { texto: "y mira cuánto has ganado desde tu casa.", tono: "Cálido, con orgullo y tranquilidad." },
  { texto: "Únete a la nueva era de bodegueros digitales.", tono: "Firme, inspirador, invitando." },
  { texto: "Kusa. Simple, rápido, y hecho para ti.", tono: "Firme, seguro y cercano; cierre memorable, sin gritar." },
];

/* ---------- Línea de tiempo desde Pitch.tsx ---------- */
const pitch = readFileSync("src/Pitch.tsx", "utf8");
const bloque = pitch.slice(pitch.indexOf("export const ESCENAS"), pitch.indexOf("export const DURACION"));
const duraciones = [...bloque.matchAll(/\[\w+, (\d+)\]/g)].map((m) => Number(m[1]));
if (duraciones.length !== FRASES.length) throw new Error(`Pitch.tsx tiene ${duraciones.length} escenas y hay ${FRASES.length} frases`);
const inicios = duraciones.map((_, i) => duraciones.slice(0, i).reduce((a, d) => a + d - T, 0) / FPS);
const total = (duraciones.reduce((a, d) => a + d, 0) - T * (duraciones.length - 1)) / FPS;

/* ---------- Proveedores ---------- */
async function openai(key, f) {
  const r = await fetch("https://api.openai.com/v1/audio/speech", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: process.env.OPENAI_TTS_MODEL || "gpt-4o-mini-tts",
      voice: process.env.OPENAI_TTS_VOICE || "ash",
      input: f.texto,
      instructions: `${PERFIL} Tono de esta frase: ${f.tono}`,
      response_format: "mp3",
    }),
  });
  if (!r.ok) throw new Error(`OpenAI ${r.status}: ${await r.text()}`);
  return Buffer.from(await r.arrayBuffer());
}

async function elevenlabs(key, f, i) {
  // Elige una voz masculina latina en la Voice Library y pon su ID en ELEVENLABS_VOICE_ID
  const voz = process.env.ELEVENLABS_VOICE_ID || "pNInz6obpgDQGcFmaJgB";
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json" },
    body: JSON.stringify({
      text: f.texto,
      model_id: process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2",
      // contexto vecino = entonación continua entre frases
      previous_text: FRASES[i - 1]?.texto,
      next_text: FRASES[i + 1]?.texto,
      voice_settings: { stability: 0.45, similarity_boost: 0.75, style: 0.25, use_speaker_boost: true, speed: 0.97 },
    }),
  });
  if (!r.ok) throw new Error(`ElevenLabs ${r.status}: ${await r.text()}`);
  return Buffer.from(await r.arrayBuffer());
}

function edge(f, i) {
  const out = `public/voz/${String(i + 1).padStart(2, "0")}.edge.mp3`;
  execFileSync("python", ["-m", "edge_tts", "--voice", process.env.EDGE_VOICE || "es-PE-AlexNeural", "--pitch=-2Hz", "--text", f.texto, "--write-media", out], { stdio: "ignore" });
  const buf = readFileSync(out);
  unlinkSync(out);
  return buf;
}

async function elegirProveedor() {
  const forzado = opt("proveedor");
  if (forzado === "edge") return { nombre: "edge" };
  if (process.env.ELEVENLABS_API_KEY && forzado !== "openai") return { nombre: "elevenlabs", key: process.env.ELEVENLABS_API_KEY };
  if (process.env.OPENAI_API_KEY && forzado !== "elevenlabs") return { nombre: "openai", key: process.env.OPENAI_API_KEY };
  if (process.stdin.isTTY) {
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const key = (await rl.question("Pega tu API key (sk-... = OpenAI, otra = ElevenLabs) o Enter para la voz gratuita es-PE: ")).trim();
    rl.close();
    if (key) return { nombre: key.startsWith("sk-") ? "openai" : "elevenlabs", key };
  }
  return { nombre: "edge" };
}

/* ---------- Audio ---------- */
const duracion = (file) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString());

const prov = await elegirProveedor();
console.log(`Proveedor de voz: ${prov.nombre}`);
mkdirSync("public/voz", { recursive: true });

const pistas = [];
for (const [i, f] of FRASES.entries()) {
  const file = `public/voz/${String(i + 1).padStart(2, "0")}.mp3`;
  const buf = prov.nombre === "openai" ? await openai(prov.key, f) : prov.nombre === "elevenlabs" ? await elevenlabs(prov.key, f, i) : edge(f, i);
  writeFileSync(`${file}.raw`, buf);
  // recorta silencios al inicio/fin (los proveedores dejan ~0.2-1 s) para medir solo la voz
  const sil = "silenceremove=start_periods=1:start_threshold=-45dB";
  execFileSync("ffmpeg", ["-y", "-v", "error", "-f", "mp3", "-i", `${file}.raw`, "-af", `${sil},areverse,${sil},areverse`, file]);
  unlinkSync(`${file}.raw`);
  const inicio = i === 0 ? 0.3 : inicios[i] + 0.2; // tras la transición
  const fin = (i + 1 < FRASES.length ? inicios[i + 1] : total - 0.4) - 0.05;
  const dur = duracion(file);
  const tempo = Math.min(1.1, Math.max(1, dur / (fin - inicio)));
  if (dur / (fin - inicio) > 1.1) console.warn(`  ⚠ frase ${i + 1} no cabe ni a 1.1x: alarga esa escena en Pitch.tsx`);
  console.log(`  ${i + 1}. ${inicio.toFixed(2)}s  ${dur.toFixed(2)}s${tempo > 1 ? ` (x${tempo.toFixed(2)})` : ""}  ${f.texto}`);
  pistas.push({ file, inicio, tempo });
}

// Mezcla: cada frase en su segundo, volumen normalizado para redes (-16 LUFS)
const filtros = pistas.map((p, i) => `[${i}]atempo=${p.tempo.toFixed(3)},adelay=${Math.round(p.inicio * 1000)}:all=1[a${i}]`);
const mezcla = `${pistas.map((_, i) => `[a${i}]`).join("")}amix=inputs=${pistas.length}:normalize=0,apad,atrim=0:${total},loudnorm=I=-16:TP=-1.5:LRA=11[out]`;
execFileSync("ffmpeg", ["-y", "-v", "error", ...pistas.flatMap((p) => ["-i", p.file]), "-filter_complex", [...filtros, mezcla].join(";"), "-map", "[out]", "-ar", "44100", "-b:a", "192k", "public/voz.mp3"]);
console.log(`✔ public/voz.mp3 (${total.toFixed(1)} s)`);

// Activa la voz en las composiciones
const root = readFileSync("src/Root.tsx", "utf8").replace(/voz: false/g, "voz: true");
writeFileSync("src/Root.tsx", root);

if (args.includes("--render")) {
  for (const [id, out] of [["Horizontal", "out/video_horizontal.mp4"], ["Vertical", "out/video_vertical.mp4"]]) {
    console.log(`Renderizando ${out}...`);
    execFileSync("npx", ["remotion", "render", id, out], { stdio: "inherit", shell: true });
  }
}
