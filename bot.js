import { Client, GatewayIntentBits, Events } from "discord.js";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as Database from "./database/database.js";

//Response modules

import * as CountCoins from "./commands/responses/count-coins.js";
import * as InsertGame from "./commands/responses/insert-game.js";

import express from "express";

//Constants

const app = express();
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

client.on(Events.InteractionCreate, async (interaction) => {
    if (!interaction.isChatInputCommand()) return;

    const displayName =
        interaction.user.globalName ?? interaction.user.username;

    Database.updateDBUser(interaction.user.displayName, interaction.user.id);

    await interaction.deferReply();

    const { commandName } = interaction;
    switch (commandName) {
        case "count-coins":
            await CountCoins.response(interaction, []);
            return 0;
        case "insert-game":
            await InsertGame.response(interaction, [vcOWN, vcTMP, vcFUN]);
            return 0;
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

    const leftChannel = oldState.channel;
    const userId = oldState.id;

    if (leftChannel && vcTMP.has(leftChannel.id) && vcOWN.has(userId)) {
        vcTMP.delete(leftChannel.id);
        vcFUN.delete(leftChannel.id);
        vcOWN.delete(userId);

        await leftChannel.delete("User went away.").catch(console.error);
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

app.get(["/parameters", "/api/parameters"], (req, res) => {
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
                const success = Database.removeCoin(userID, quantity);
                return res.json({ success });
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

        // Usamos ://discord.com para esquivar el bloqueo de IP compartida de Render
        const response = await fetch("https://://discord.com", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded",
                "User-Agent": "DiscordBot (https://arcade-lab.site, 1.0.0)",
            },
            body: new URLSearchParams({
                client_id: appID,
                client_secret: process.env.DISCORD_CLIENT_SECRET,
                grant_type: "authorization_code",
                code: code,
                redirect_uri: "https://discordsays.com",
            }),
        });

        const rawText = await response.text();
        let data;
        try {
            data = JSON.parse(rawText);
        } catch {
            console.error("HTML devuelto por Discord:", response.status, rawText.slice(0, 300));
            return res.status(502).json({ error: "Bloqueo de Cloudflare en Render", status: response.status });
        }

        if (!response.ok) {
            console.error("Error OAuth2 de Discord:", data);
            return res.status(400).json(data);
        }

        res.json({ access_token: data.access_token });
    } catch (error) {
        console.error("Error en /api/token:", error);
        res.status(500).json({ error: "Error interno del servidor" });
    }
});

const PORT = process.env.PORT || 3000;
export const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server ready on port ${PORT}`);
});
