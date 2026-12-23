import type { ColorValue } from "react-native";
import { Pressable } from "react-native";
import { Tabs, router } from "expo-router";
import Ionicons from "@expo/vector-icons/Ionicons";
import { C } from "@/lib/theme";

type IconName = keyof typeof Ionicons.glyphMap;
function icon(name: IconName, focused: IconName) {
  function TabIcon({ color, focused: f, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={f ? focused : name} size={size} color={color as string} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: C.deep },
        headerTintColor: C.white,
        headerTitleStyle: { fontWeight: "700" },
        tabBarActiveTintColor: C.blue,
        tabBarInactiveTintColor: "#7B8498",
        tabBarLabelStyle: { fontSize: 10, fontWeight: "600" },
        tabBarItemStyle: { paddingHorizontal: 0 },
        sceneStyle: { backgroundColor: C.mist },
        headerRight: () => (
          <Pressable onPress={() => router.push("/recherche")} accessibilityLabel="Rechercher" hitSlop={10} style={{ paddingHorizontal: 16 }}>
            <Ionicons name="search" size={22} color={C.white} />
          </Pressable>
        ),
      }}>
      <Tabs.Screen name="index" options={{ title: "Accueil", headerShown: false, tabBarIcon: icon("home-outline", "home") }} />
      <Tabs.Screen name="temoignages" options={{ title: "Témoignages", tabBarLabel: "Témoins", tabBarIcon: icon("chatbubbles-outline", "chatbubbles") }} />
      <Tabs.Screen name="bible" options={{ title: "Bible", tabBarIcon: icon("book-outline", "book") }} />
      <Tabs.Screen name="sophos" options={{ title: "Bibliothèque Sophos", tabBarLabel: "Sophos", tabBarIcon: icon("library-outline", "library") }} />
      <Tabs.Screen name="videos" options={{ title: "Vidéos", tabBarIcon: icon("play-circle-outline", "play-circle") }} />
      <Tabs.Screen name="plus" options={{ title: "Mon espace", tabBarLabel: "Espace", tabBarIcon: icon("person-circle-outline", "person-circle") }} />
    </Tabs>
  );
}
