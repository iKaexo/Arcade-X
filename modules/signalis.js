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

        // 1. Enviar el ID asignado al jugador recién conectado
        ws.send(JSON.stringify({ type: "assigned_id", id: peerID }));

        // 2. Avisar mutuamente a los jugadores conectados
        for (const [otherID, otherWs] of clients.entries()) {
            if (otherID !== peerID && otherWs.readyState === 1) {
                otherWs.send(JSON.stringify({ type: "peer_connected", id: peerID }));
                ws.send(JSON.stringify({ type: "peer_connected", id: otherID }));
            }
        }

        // 3. Reenviar ofertas SDP y candidatos ICE al destinatario
        ws.on("message", (raw) => {
            try {
                const data = JSON.parse(raw.toString());
                const destiny = Number(data.destiny);
                if (destiny && clients.has(destiny)) {
                    data.origin = peerID;
                    clients.get(destiny).send(JSON.stringify(data));
                }
            } catch (e) {
                console.error("Error RTC:", e);
            }
        });

        // 4. Limpiar y avisar desconexión
        ws.on("close", () => {
            clients.delete(peerID);
            for (const otherWs of clients.values()) {
                if (otherWs.readyState === 1) {
                    otherWs.send(JSON.stringify({ type: "peer_disconnected", id: peerID }));
                }
            }
        });
    });

    console.log("Signalis server ready on /ws");
    return wss;
}
