import express from "express";
import { signalis } from "./signalis.js";
import * as Database from "../database/database.js";

export const app = express();
export const vcFUN = new Map();

app.use(express.json());

app.get(["/parameters", "/api/parameters"], (req, res) => {
    const action = req.query.action;
    switch (action) {
        case "get_code":
            const channelID = req.query.channel_id;
            const data = vcFUN.get(channelID);
            if (data) {
                return res.json(data);
            }
            return res.status(404).json({ error: "data not found." });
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

signalis(server);
