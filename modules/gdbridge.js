import express from "express";
import { signalis } from "./signalis.js";

export const app = express();

export const vcFUN = new Map();

app.use(express.json());
app.use(express.static(process.cwd()));
app.use("/api", express.static(process.cwd()));

app.get(["/parameters", "/api/parameters"], (req, res) => {
    const action = req.query.action;

    switch (action) {
        case "get_code":
            const channelID = req.query.channel_id;
            const data = vcFUN.get(channelID);
            if (data) {
                res.json(data);
            } else {
                res.status(404).json({ error: "data not found." });
            }
            break;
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
