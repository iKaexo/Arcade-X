import { app } from "./gdbridge.js";
import * as Database from "../database/database.js";

app.get(["/parameters", "/api/parameters"], async (req, res) => {
    const action = req.query.action;
    switch (action) {
});
