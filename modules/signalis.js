import { WebSocketServer } from "ws";

export function signalis(server) {
    // SIN path: "/ws" -> Acepta el WebSocket venga en "/", "/ws" o "/ws/"
    const wss = new WebSocketServer({ server });
    const clients = new Map();
    let nextID = 2;

    server.on("upgrade", (req) => {
        console.log("[WS Upgrade] Ruta recibida desde proxy:", req.url);
    });

    wss.on("connection", (ws) => {
        let peerID = null;
        console.log("[WS] Cliente conectado al socket");

        ws.on("message", (raw) => {
            try {
                const data = JSON.parse(raw.toString());

                if (data.type === "join" && peerID === null) {
                    peerID = data.host === true ? 1 : nextID++;
                    clients.set(peerID, ws);

                    ws.send(JSON.stringify({ type: "assigned_id", id: peerID }));

                    for (const [otherID, otherWs] of clients.entries()) {
                        if (otherID !== peerID && otherWs.readyState === 1) {
                            otherWs.send(JSON.stringify({ type: "peer_connected", id: peerID }));
                            ws.send(JSON.stringify({ type: "peer_connected", id: otherID }));
                        }
                    }
                    return;
                }

                if (peerID !== null && data.destiny) {
                    const destiny = Number(data.destiny);
                    if (clients.has(destiny)) {
                        data.origin = peerID;
                        clients.get(destiny).send(JSON.stringify(data));
                    }
                }
            } catch (e) {
                console.error("Error RTC:", e);
            }
        });

        ws.on("close", () => {
            if (peerID !== null) {
                clients.delete(peerID);
                for (const otherWs of clients.values()) {
                    if (otherWs.readyState === 1) {
                        otherWs.send(JSON.stringify({ type: "peer_disconnected", id: peerID }));
                    }
                }
            }
        });
    });

    console.log("Signalis server ready");
    return wss;
}
