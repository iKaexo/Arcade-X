import { Client, GatewayIntentBits, Events } from "discord.js";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import * as Database from "./database/database.js";

import * as gdbridge from "./modules/gdbridge.js";

//Response modules

import * as CountCoins from "./commands/responses/count-coins.js";
import * as InsertGame from "./commands/responses/insert-game.js";

import express from "express";
import * as Database from "../database/database.js";

//Constants

const app = express();
const appID = "1573814793037553788";

const vcTMP = new Set();
const vcOWN = new Set();
export const vcFUN = new Map();

//Init values

export const client = new Client({
    intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildVoiceStates,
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
            await InsertGame.response(interaction, [vcOWN, vcTMP]);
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
        gdbridge.vcFUN.delete(leftChannel.id);
        vcOWN.delete(userId);

        await leftChannel.delete("User went away.").catch(console.error);
    }
});

client.on(Events.PresenceUpdate, async (oldPresence, newPresence) => {
    if (!newPresence || !newPresence.user || newPresence.user.bot) return;

    const entered = newPresence.activities.some(
        (activity) => activity.id === appID,
    );

    const already = oldPresence?.activities.some(
        (activity) => activity.id === appID,
    );

    if (entered && !already) {
        const channel = client.channels.cache.get(entered.channel.id);
        if (!channel) return;

        if (activity && !bounce) {
            gdbridge.parameters({
                userId: activity.user.id,
                channelId: activity.channel.id,
                parametros: { id: activity.user.id },
            });
        }
    }
});
app.use(express.json());

app.get(["/parameters", "/api/parameters"], (req, res) => {
    const action = req.query.action;
    switch (action) {
        case "get_code":
            const channelID = req.query.channel_id;
            const data = vcFUN.get(channelID);
            console.log(`${data} ${vcFUN}`);
            if (data) {
                return res.json(data);
            }
            return res.status(500).json({ error: "Failed." });
        case "remove_coins":
            const userID = req.query.userID;
            try {
                const success = Database.removeCoin(userID, quantity);
                res.json({ success: success });
            } catch (err) {
                res.status(500).json({ error: "Failed" });
            }
    }
});

export function parameters({ channelID, parameters }) {
    vcFUN.set(channelID, parameters);
}

const PORT = process.env.PORT || 3000;
export const server = app.listen(PORT, "0.0.0.0", () => {
    console.log(`Express server ready on port ${PORT}`);
});
