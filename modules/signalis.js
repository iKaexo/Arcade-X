import { WebSocketServer } from "ws";

export function signalis(server) {
    const wss = new WebSocketServer({ server, path: "/ws" });
    const clients = new Map();
    let nextID = 2;

    wss.on("connection", (ws, req) => {
        const url = new URL(req.url, `http://${req.headers.host}`);
        const host = url.searchParams.get("host") === "true";

        const peerID = host ? 1 : nextID++;
        clients.set(peerID, ws);

        ws.send(JSON.stringify({ type: "assigned_id", id: peerID }));

        for (const [otherIDs, otherWs] of clients.entries()) {
            if (otherIDs !== peerID && otroWs.readyState === 1) {
                otherWs.send(JSON.stringify({ tipo: "peer_connected", id: peerId }));
                ws.send(JSON.stringify({ tipo: "peer_connected", id: otroId }));
            }
        }

        ws.on("message", (raw) => {
            try {
                const data = JSON.parse(raw.toString());
                if (data.destiny && clientes.has(data.destiny)) {
                    data.origin = peerID;
                    clientes.get(data.destiny).send(JSON.stringify(data));
                }
            } catch (e) {
                console.error("error RTC:", e);
            }
        });

        ws.on("close", () => {
            clients.delete(peerID);
            for (const otherWs of clients.values()) {
                if (otherWs.readyState === 1) {
                    otherWs.send(JSON.stringify({ type: "peer_disconnected", id: peerID }));
                }
            }
        });
    });

    console.log("Signalis server ready /ws");
    return wss;
}
