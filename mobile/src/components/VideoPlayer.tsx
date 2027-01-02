import { Linking, Platform, StyleSheet, View } from "react-native";
import { WebView } from "react-native-webview";
import { API_URL } from "@/lib/api";
import { C, R } from "@/lib/theme";
import { Button } from "./ui";

// Lecteur YouTube intégré. Le lecteur est chargé dans une page HTML dont l'origine
// est le site Sage MSA : YouTube exige une origine pour les vidéos intégrées.
export function VideoPlayer({ embedUrl, watchUrl, facebook = false }: { embedUrl: string | null; watchUrl: string; facebook?: boolean }) {
  if (!embedUrl) {
    return <Button title="Regarder la vidéo" icon="logo-facebook" onPress={() => Linking.openURL(watchUrl)} />;
  }
  const html = `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;background:#000;height:100%}iframe{border:0;width:100%;height:100%}</style></head>
<body><iframe src="${embedUrl}" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></body></html>`;
  return (
    <View>
      <View style={st.frame}>
        {Platform.OS === "web" ? (
          <iframe src={embedUrl} style={{ border: 0, width: "100%", height: "100%" }} allow="autoplay; encrypted-media; fullscreen" allowFullScreen title="Vidéo" />
        ) : (
          <WebView source={{ html, baseUrl: API_URL }} allowsInlineMediaPlayback allowsFullscreenVideo mediaPlaybackRequiresUserAction={false}
            javaScriptEnabled style={{ backgroundColor: "#000" }} originWhitelist={["*"]}
            onShouldStartLoadWithRequest={(r) => {
              // Les liens sortants (logo YouTube…) s'ouvrent dans l'application YouTube ou le navigateur.
              if (r.url.startsWith("about:") || r.url.includes("youtube-nocookie.com/embed") || r.url.startsWith(API_URL)) return true;
              if (r.navigationType === "click") { Linking.openURL(r.url); return false; }
              return true;
            }} />
        )}
      </View>
      <Button title={facebook ? "Ouvrir dans Facebook" : "Ouvrir dans YouTube"} variant="ghost" icon={facebook ? "logo-facebook" : "logo-youtube"} onPress={() => Linking.openURL(watchUrl)} style={{ marginTop: 10 }} />
    </View>
  );
}

const st = StyleSheet.create({
  frame: { width: "100%", aspectRatio: 16 / 9, borderRadius: R.md, overflow: "hidden", backgroundColor: C.deep },
});
