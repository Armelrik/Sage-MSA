// Pour exécuter les scripts derrière un proxy HTTPS (CI, conteneurs) :
// le WebSocket du pilote Neon passe par HTTPS_PROXY s'il est défini.
import { neonConfig } from "@neondatabase/serverless";
import WebSocket from "ws";
import { HttpsProxyAgent } from "https-proxy-agent";

const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
if (proxy) {
  const agent = new HttpsProxyAgent(proxy);
  neonConfig.webSocketConstructor = class extends WebSocket {
    constructor(url: string | URL, protocols?: string | string[]) {
      super(url, protocols, { agent });
    }
  } as unknown as typeof WebSocket;
}

// fetch() (undici) n'utilise pas HTTPS_PROXY par défaut.
import { ProxyAgent, setGlobalDispatcher } from "undici";
if (proxy) setGlobalDispatcher(new ProxyAgent(proxy));
