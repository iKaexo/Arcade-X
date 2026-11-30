import { app } from "./gdbridge.js";
import * as Database from "../database/database.js";

app.get(["/parameters", "/api/parameters"], async (req, res) => {
    const action = req.query.action;
    switch (action) {
        case "remove_coins":
            const userID = req.query.userID;
            try {
                const success = await Database.removeCoin(userID, quantity);
                res.json({ success: success });
            } catch (err) {
                res.status(500).json({ error: "Failed" });
            }
    }
});
