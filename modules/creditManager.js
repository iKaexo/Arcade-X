import { app } from './gdbridge.js';
import * as Database from '../database/database.js';

app.post(['/removecoin', '/godot/removecoin'], async (req, res) => {
    const { userID, quantity } = req.body;
    try {
        const success = await Database.removeCoin(userID, quantity);
        res.json({ success: success });
    } catch (err) {
        res.status(500).json({ error: 'Failed' });
    }
});