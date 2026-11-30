import { Client, GatewayIntentBits, Events } from "discord.js";
import fs from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as Database from "./database/database.js";
import * as Signalis from "./modules/signalis.js";

//Response modules

import * as CountCoins from "./commands/responses/count-coins.js";
import * as InsertGame from "./commands/responses/insert-game.js";
import * as CreateCoins from "./commands/responses/create-coins.js";
import * as DonateCoins from "./commands/responses/donate-coins.js";

import express from "express";

//Constants

const app = express();
const server = createServer(app)
const appID = "1573814793037553788";

const vcTMP = new Set();
const vcOWN = new Set();
const vcFUN = new Map();

//Init values

export const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
        GatewayIntentBits.GuildPresences,
    ],
});

Database.createDB();

//Register commands

var files = await getFiles("./commands/registerers/");

for (var command of files) {
    var commandPath = path.join("./commands/registerers", command);
    const commandUrl = pathToFileURL(commandPath).href;
    var commandModule = await import(commandUrl);
    if (commandModule.register) {
        commandModule.register();
    }
}

//Login

client.login(process.env.TOKEN);

//Client functions

client.once(Events.ClientReady, (readyClient) => {
    console.log(`Logged in as ${readyClient.user.tag}`);
});

client.on("error", (err) => {
    console.error("Discord Client Error:", err.message);
});

process.on("unhandledRejection", (reason) => {
    console.error("Unhandled Rejection:", reason);
});

client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    try {
        await interaction.deferReply();

        Database.updateDBUser(interaction.user.displayName, interaction.user.id);

        const { commandName } = interaction;
        switch (commandName) {
            case "count-coins":
                await CountCoins.response(interaction, []);
                return 0;
            case "insert-game":
                await InsertGame.response(interaction, [vcOWN, vcTMP, vcFUN]);
                return 0;
            case "create-coins":
                await CreateCoins.response(interaction, []);
                return 0;
            case "donate-coins": 
                await DonateCoins.response(interaction, []);
                return 0;
        }
    } catch (error) {
        console.error("Unexpexcted:", error.message);
    }
});

async function getFiles(dirPath) {
    try {
        var entries = await fs.readdir(dirPath, { withFileTypes: true });

        var files = entries
            .filter((entry) => entry.isFile())
            .map((entry) => entry.name);

        console.log(files);

        return files;
    } catch (err) {
        console.error("Error reading directory:", err);
    }
}

client.on(Events.VoiceStateUpdate, async (oldState, newState) => {
    if (oldState.channelId === newState.channelId) return;

    const userId = String(newState.id || oldState.id);
    const isBot = newState.member?.user?.bot || oldState.member?.user?.bot;
    if (isBot) return;

    // 1. Cuando alguien SALE del canal temporal
    if (oldState.channelId && vcTMP.has(oldState.channelId)) {
        const leftChannel = oldState.channel;

        if (vcOWN.has(userId)) {
            vcTMP.delete(oldState.channelId);
            vcFUN.delete(oldState.channelId);
            vcOWN.delete(userId);

            if (leftChannel) {
                await leftChannel.delete("User went away.").catch(console.error);
            }
            return;
        }

        const vcData = vcFUN.get(String(oldState.channelId));
        if (vcData && Array.isArray(vcData.IDs)) {
            const slotIndex = vcData.IDs.indexOf(userId); // Antes decía .ID
            if (slotIndex !== -1) {
                vcData.IDs[slotIndex] = "";
                vcFUN.set(String(oldState.channelId), vcData);
                console.log(`User ${userId} left slot ${slotIndex}:`, vcData.IDs);
            }
        }
    }

    // 2. Cuando alguien ENTRA al canal temporal
    if (newState.channelId && vcTMP.has(newState.channelId)) {
        const vcData = vcFUN.get(String(newState.channelId));
        if (vcData && Array.isArray(vcData.IDs)) {
            if (!vcData.IDs.includes(userId)) { // Antes decía .ID
                const emptySlot = vcData.IDs.indexOf(""); // Antes decía .ID
                if (emptySlot !== -1) {
                    vcData.IDs[emptySlot] = userId;
                    // Se eliminó la línea errónea: vcFUN.vcFUNNY.ID = userId
                    vcFUN.set(String(newState.channelId), vcData);
                    console.log(`User ${userId} joined slot ${emptySlot}:`, vcData.IDs);
                }
            }
        }
    }
});



client.on(Events.PresenceUpdate, async (oldPresence, newPresence) => {
    if (!newPresence || !newPresence.user || newPresence.user.bot) return;

    const activity = newPresence.activities.find(
        (act) => act.applicationId === appID || act.id === appID,
    );

    const already = oldPresence?.activities.some(
        (act) => act.applicationId === appID || act.id === appID,
    );

    if (activity && !already) {
        const channelId =
            activity.channelId || newPresence.member?.voice?.channelId;
        if (!channelId) return;
    }
});

app.use(express.json());

app.use((req, res, next) => {
    res.set("Cache-Control", "no-store, no-cache, must-revalidate");
    next();
});

app.get(["/parameters", "/api/parameters"], async (req, res) => {
    const action = req.query.action;
    switch (action) {
        case "get_code": {
            const channelID = String(req.query.channel_id);
            const data = vcFUN.get(channelID);
            if (data) {
                return res.json(data);
            }
            return res.status(404).json({ error: "Channel data not found" });
        }
        case "remove_coins": {
            const userID = String(req.query.user_id);
            const quantity = Number(req.query.quantity);
            if (!userID || Number.isNaN(quantity)) {
                return res.status(400).json({ error: "Invalid parameters" });
            }
            try {
                const successDB = await Database.removeCoin(userID, quantity);
                return res.json({ success: successDB });
            } catch (err) {
                console.error("Error en remove_coins:", err);
                return res.status(500).json({ error: "Database error" });
            }
        }
        default:
            return res.status(400).json({ error: `${action} Not found` });
    }
});

app.post("/api/token", async (req, res) => {
    try {
        const { code } = req.body;
        if (!code) {
            return res.status(400).json({ error: "Falta el code" });
        }

        const response = await fetch("https://workers.dev", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "User-Agent": "ArcadeX-Bot/1.0",
            },
            body: JSON.stringify({ code }),
        });

        const rawText = await response.text();
        let data;
        try {
            data = JSON.parse(rawText);
        } catch {
            console.error("Respuesta HTML recibida. Status:", response.status, "Texto:", rawText.slice(0, 200));
            return res.status(502).json({ error: "HTML recibido", status: response.status });
        }

        if (!response.ok) {
            console.error("Error desde Worker:", data);
            return res.status(400).json(data);
        }

        res.json({ access_token: data.access_token });
    } catch (error) {
        console.error("Error en /api/token:", error);
        res.status(500).json({ error: error.message });
    }
});

Signalis.signalis(server);

const PORT = process.env.PORT || 3000;
server.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server ready on port ${PORT}`);
});


