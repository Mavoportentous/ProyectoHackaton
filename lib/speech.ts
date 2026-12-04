"use client";

// Voz es-MX con Web Speech API.
// iOS solo permite hablar después de un gesto del usuario: llama a unlockSpeech()
// dentro de un onClick (botón "Activar bocina" o "Cobrar") antes del primer anuncio.

let unlocked = false;
let cachedVoice: SpeechSynthesisVoice | null = null;

function pickVoice(): SpeechSynthesisVoice | null {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return null;
  if (cachedVoice) return cachedVoice;
  const voices = window.speechSynthesis.getVoices();
  cachedVoice =
    voices.find((v) => v.lang === "es-MX") ??
    voices.find((v) => v.lang.startsWith("es-US")) ??
    voices.find((v) => v.lang.startsWith("es")) ??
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
  window.speechSynthesis.cancel();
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
