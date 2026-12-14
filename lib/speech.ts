"use client";

// Voz es-MX con Web Speech API.
// iOS solo permite hablar después de un gesto del usuario: llama a unlockSpeech()
// dentro de un gesto (cualquier toque: lo hace <ListenProvider>, "Activar voz" o "Cobrar") antes del primer anuncio.

let unlocked = false;
let cachedVoice: SpeechSynthesisVoice | null = null;

// La API no dice el género de la voz: se elige por nombre.
// Voces femeninas conocidas en español: Edge/Windows (Dalia, Sabina, Elvira), macOS/iOS (Paulina, Mónica),
// y las voces "Google español" de Chrome, que son femeninas.
const FEMALE_HINTS = ["dalia", "sabina", "paulina", "renata", "beatriz", "larissa", "marisol", "elvira", "monica", "mónica", "helena", "laura", "google español"];
const MALE_HINTS = ["raul", "raúl", "jorge", "juan", "diego", "carlos", "pablo", "jaime", "alvaro", "álvaro"];

const has = (v: SpeechSynthesisVoice, hints: string[]) => hints.some((h) => v.name.toLowerCase().includes(h));

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  if (cachedVoice) return cachedVoice;
  const voices = window.speechSynthesis.getVoices();
  const mx = voices.filter((v) => v.lang.replace("_", "-") === "es-MX");
  const us = voices.filter((v) => v.lang.replace("_", "-") === "es-US");
  const es = voices.filter((v) => v.lang.startsWith("es"));
  cachedVoice =
    mx.find((v) => has(v, FEMALE_HINTS)) ?? // femenina de México
    mx.find((v) => !has(v, MALE_HINTS)) ?? // de México, sin nombre masculino conocido
    us.find((v) => has(v, FEMALE_HINTS)) ?? // femenina de EE. UU. (español latino)
    es.find((v) => has(v, FEMALE_HINTS)) ?? // femenina en cualquier español
    mx[0] ??
    us[0] ??
    es[0] ??
    null;
  return cachedVoice;
}

export function speechSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function isSpeechUnlocked(): boolean {
  return unlocked;
}

/** Llamar dentro de un handler de clic. */
export function unlockSpeech(): void {
  if (!speechSupported() || unlocked) return;
  const u = new SpeechSynthesisUtterance(" ");
  u.volume = 0;
  window.speechSynthesis.speak(u);
  unlocked = true;
  // Algunas plataformas cargan las voces de forma asíncrona.
  window.speechSynthesis.onvoiceschanged = () => {
    cachedVoice = null;
    pickVoice();
  };
}

/**
 * Anuncia un texto. Los anuncios se forman en fila: si entran dos pagos seguidos,
 * se escuchan los dos (antes cada anuncio cortaba al anterior).
 */
export function announce(text: string): void {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.([200, 100, 200]);
  if (!speechSupported()) {
    playFallbackSound();
    return;
  }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "es-MX";
  u.rate = 0.95;
  const v = pickVoice();
  if (v) u.voice = v;
  // Chrome a veces deja la síntesis en pausa (pestaña en segundo plano): reanudar antes de hablar.
  window.speechSynthesis.resume();
  window.speechSynthesis.speak(u);
}

/** Respaldo: coloca un mp3 en /public/sounds/caja.mp3 */
function playFallbackSound(): void {
  try {
    void new Audio("/sounds/caja.mp3").play();
  } catch {
    /* sin audio */
  }
}
