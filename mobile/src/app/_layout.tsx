import { useEffect } from "react";
import { Platform } from "react-native";
import { Stack, router } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import * as Notifications from "expo-notifications";
import { StatusBar } from "expo-status-bar";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AuthProvider, useAuth } from "@/lib/auth";
import { UsageProvider } from "@/lib/usage";
import { configureNotifications } from "@/lib/push";
import { appRoute } from "@/lib/format";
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

function Root() {
  const { ready } = useAuth();
  useNotificationRouting();
  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {});
  }, [ready]);
  if (!ready) return null;
  return (
    <UsageProvider>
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
      <Stack.Screen name="bdm" options={{ title: "BDM Magazine" }} />
      <Stack.Screen name="livre/[slug]" options={{ title: "Sophos" }} />
      <Stack.Screen name="temps" options={{ title: "Mon temps" }} />
      <Stack.Screen name="supprimer-compte" options={{ title: "Supprimer mon compte" }} />
      <Stack.Screen name="meditation" options={{ title: "Méditation du jour" }} />
      <Stack.Screen name="recherche" options={{ title: "Recherche" }} />
      <Stack.Screen name="notifications" options={{ title: "Notifications" }} />
      <Stack.Screen name="connexion" options={{ title: "Connexion", presentation: "modal" }} />
      <Stack.Screen name="partager" options={{ title: "Partager mon témoignage" }} />
    </Stack>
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
