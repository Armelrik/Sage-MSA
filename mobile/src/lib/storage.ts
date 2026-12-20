import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

// Petit stockage clé/valeur : trousseau sécurisé sur téléphone, localStorage sur le web.
const web = Platform.OS === "web";

export async function getItem(key: string): Promise<string | null> {
  if (web) return typeof localStorage === "undefined" ? null : localStorage.getItem(key);
  return SecureStore.getItemAsync(key);
}

export async function setItem(key: string, value: string | null): Promise<void> {
  if (web) {
    if (typeof localStorage === "undefined") return;
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
    return;
  }
  if (value === null) await SecureStore.deleteItemAsync(key);
  else await SecureStore.setItemAsync(key, value);
}

export async function getJSON<T>(key: string, fallback: T): Promise<T> {
  try {
    const v = await getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}

export const setJSON = (key: string, value: unknown) => setItem(key, JSON.stringify(value));

// Brouillons longs (témoignage en cours) : un fichier dans le dossier de l'application,
// car le trousseau sécurisé est limité à quelques kilo-octets par valeur.
export async function loadDraft<T>(name: string): Promise<T | null> {
  try {
    if (web) return typeof localStorage === "undefined" ? null : JSON.parse(localStorage.getItem(`draft.${name}`) ?? "null");
    const { File, Paths } = await import("expo-file-system");
    const f = new File(Paths.document, `${name}.json`);
    return f.exists ? (JSON.parse(await f.text()) as T) : null;
  } catch {
    return null;
  }
}

export async function saveDraft(name: string, value: unknown | null): Promise<void> {
  try {
    if (web) {
      if (typeof localStorage === "undefined") return;
      if (value === null) localStorage.removeItem(`draft.${name}`);
      else localStorage.setItem(`draft.${name}`, JSON.stringify(value));
      return;
    }
    const { File, Paths } = await import("expo-file-system");
    const f = new File(Paths.document, `${name}.json`);
    if (value === null) { if (f.exists) f.delete(); return; }
    if (!f.exists) f.create();
    await f.write(JSON.stringify(value));
  } catch {
    /* brouillon non sauvegardé : sans conséquence */
  }
}
