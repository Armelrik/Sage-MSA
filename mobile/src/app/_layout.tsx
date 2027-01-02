import { useEffect } from "react";
import { Platform } from "react-native";
import { Stack, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/lib/auth";
import { UsageProvider } from "@/lib/usage";
import { AudioProvider } from "@/lib/audio";
import { ReadsProvider } from "@/lib/reads";
import { configureNotifications } from "@/lib/push";
import { appRoute } from "@/lib/format";
import { api } from "@/lib/api";
import { useVisitTracking } from "@/lib/visits";
import { syncEventReminders } from "@/lib/reminders";
import type { EventCard } from "@/lib/types";
import { C } from "@/lib/theme";

SplashScreen.preventAutoHideAsync().catch(() => {});
configureNotifications();

const queryClient = new QueryClient({
  defaultOptions: { queries: { staleTime: 60_000, retry: 1, refetchOnWindowFocus: false } },
});

/** Ouvre l'écran correspondant quand on touche une notification. */
const useLastResponse = Platform.OS === "web" ? () => null : Notifications.useLastNotificationResponse;

function useNotificationRouting() {
  const last = useLastResponse();
  useEffect(() => {
    const url = last?.notification.request.content.data?.url;
    if (typeof url === "string") {
      const r = appRoute(url);
      if (r) router.push(r as never);
    }
  }, [last]);
}

/** Rappels locaux des programmes : remis en phase avec les inscriptions du compte (vidés à la déconnexion). */
function useReminderSync() {
  const { ready, user } = useAuth();
  useEffect(() => {
    if (!ready || Platform.OS === "web") return;
    (user ? api<{ events: EventCard[] }>("/me/registrations").then((r) => r.events) : Promise.resolve([]))
      .then(syncEventReminders).catch(() => {});
  }, [ready, user]);
}

function Root() {
  useVisitTracking();
  const { ready } = useAuth();
  useNotificationRouting();
  useReminderSync();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;
  return (
    <UsageProvider>
    <AudioProvider>
    <ReadsProvider>
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: C.deep },
        headerTintColor: C.white,
        headerTitleStyle: { fontWeight: "700" },
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: C.mist },
      }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Accueil" }} />
      <Stack.Screen name="temoignage/[slug]" options={{ title: "Témoignage" }} />
      <Stack.Screen name="video/[slug]" options={{ title: "Vidéo" }} />
      <Stack.Screen name="programme/[slug]" options={{ title: "Programme" }} />
      <Stack.Screen name="article/[slug]" options={{ title: "News MSA" }} />
      <Stack.Screen name="programmes" options={{ title: "Programmes" }} />
      <Stack.Screen name="news" options={{ title: "News MSA" }} />
      <Stack.Screen name="bdm" options={{ title: "BTB Mag" }} />
      <Stack.Screen name="livre/[slug]" options={{ title: "Sophos" }} />
      <Stack.Screen name="temps" options={{ title: "Mon temps" }} />
      <Stack.Screen name="supprimer-compte" options={{ title: "Supprimer mon compte" }} />
      <Stack.Screen name="priere/index" options={{ title: "Sujets de prière" }} />
      <Stack.Screen name="priere/[id]" options={{ title: "Sujet de prière" }} />
      <Stack.Screen name="direct" options={{ title: "Culte en direct" }} />
      <Stack.Screen name="lecons/index" options={{ title: "Leçons du culte" }} />
      <Stack.Screen name="lecons/[id]" options={{ title: "Leçons du culte" }} />
      <Stack.Screen name="lecons/classement" options={{ title: "Classement" }} />
      <Stack.Screen name="dons" options={{ title: "Dons et offrandes" }} />
      <Stack.Screen name="radio" options={{ title: "Radio MSA" }} />
      <Stack.Screen name="comprendre/index" options={{ title: "Comprendre la Bible" }} />
      <Stack.Screen name="comprendre/livre/[osis]" options={{ title: "Fiche du livre" }} />
      <Stack.Screen name="comprendre/groupe/[key]" options={{ title: "Groupe de livres" }} />
      <Stack.Screen name="comprendre/charte" options={{ title: "Charte" }} />
      <Stack.Screen name="meditation" options={{ title: "Méditation du jour" }} />
      <Stack.Screen name="recherche" options={{ title: "Recherche" }} />
      <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
      <Stack.Screen name="connexion" options={{ title: "Connexion", presentation: "modal" }} />
      <Stack.Screen name="partager" options={{ title: "Partager mon témoignage" }} />
    </Stack>
    </ReadsProvider>
    </AudioProvider>
    </UsageProvider>
  );
}

export default function RootLayout() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <StatusBar style="light" />
        <Root />
      </AuthProvider>
    </QueryClientProvider>
  );
}
