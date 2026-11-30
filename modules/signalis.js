import { WebSocketServer } from "ws";

export function signalis(server) {
    const wss = new WebSocketServer({ server, path: "/ws" });
    const clients = new Map();
    let nextID = 2;

    wss.on("connection", (ws) => {
        let peerID = null;

        ws.on("message", (raw) => {
            try {
                const data = JSON.parse(raw.toString());

                // 1. Primer mensaje: registro del jugador (Host o Cliente)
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

                // 2. Reenvío de SDP e ICE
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

    console.log("Signalis server ready on /ws");
    return wss;
}
