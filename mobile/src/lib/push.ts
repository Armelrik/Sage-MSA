import { Platform } from "react-native";
import Constants from "expo-constants";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import { api } from "./api";
import { getItem, setItem } from "./storage";

// Notifications push via le service Expo. Le jeton de l'appareil est enregistré
// pour le compte connecté ; le serveur envoie selon les préférences de chacun.
const KEY = "sage-msa.push-token";

export const pushSupported = Platform.OS !== "web" && Device.isDevice;

export function configureNotifications() {
  if (Platform.OS === "web") return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: true }),
  });
  if (Platform.OS === "android") {
    Notifications.setNotificationChannelAsync("default", {
      name: "Sage MSA",
      importance: Notifications.AndroidImportance.DEFAULT,
      lightColor: "#D9A52C",
    }).catch(() => {});
  }
}

/** Demande l'autorisation et enregistre l'appareil. Renvoie un message en cas d'échec. */
export async function registerPush(): Promise<string | null> {
  if (!pushSupported) return "Les notifications push fonctionnent sur un téléphone (pas sur simulateur ni sur le web).";
  const projectId = (Constants.expoConfig?.extra?.eas as { projectId?: string } | undefined)?.projectId ?? Constants.easConfig?.projectId;
  if (!projectId) return "Notifications push non configurées pour cette version de l'application.";
  let { status } = await Notifications.getPermissionsAsync();
  if (status !== "granted") status = (await Notifications.requestPermissionsAsync()).status;
  if (status !== "granted") return "Autorisez les notifications dans les réglages du téléphone.";
  const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
  await api("/push", { body: { token, platform: Platform.OS === "ios" ? "ios" : "android" } });
  await setItem(KEY, token);
  return null;
}

export async function unregisterPush() {
  const token = await getItem(KEY);
  if (!token) return;
  await api("/push", { method: "DELETE", body: { token } }).catch(() => {});
  await setItem(KEY, null);
}

export const pushRegistered = async () => Boolean(await getItem(KEY));
