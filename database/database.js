import sqlite3 from "sqlite3";
import { open } from "sqlite";

const DB = await open({
    filename: "./database/database.db",
    driver: sqlite3.Database,
});

export async function createDB() {
    await DB.exec(`
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            discord_id TEXT NOT NULL UNIQUE,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            next_coin_award TEXT NOT NULL DEFAULT (datetime('now', '+7 days')),
            coins INTEGER NOT NULL DEFAULT 5 CHECK (coins >= 0),
            credits INTEGER NOT NULL DEFAULT 0 CHECK (credits >= 0)
        );
    `);
}
export async function updateDBUser(name, ID) {
    console.log(`Updating user: ${name} with ID: ${ID}`);

    await DB.run(
        `
        INSERT INTO users (name, discord_id)
        VALUES (?, ?)
        ON CONFLICT(discord_id) DO UPDATE SET name = excluded.name
        WHERE users.name IS NOT excluded.name;
    `,
        [name, ID],
    );
}
export async function getDBValue(ID, value) {
    var get = DB.get(
        `SELECT ${value} FROM users WHERE discord_id = ?`,
        [ID],
        (err, get) => {
            if (err) {
                return console.error(err.message);
            }
        },
    );
    return get;
}

export async function removeCoin(ID, quantity) {
    var currentCoins = await getDBValue(ID, "coins");
    if (!currentCoins) {
        console.error(`User with ID ${ID} not found.`);
        return false;
    }
    if (currentCoins.coins < quantity) {
        console.error(`User with ID ${ID} does not have enough coins.`);
        return false;
    } else {
        await DB.run(
            `UPDATE users SET coins = coins - ? WHERE discord_id = ?`,
            [quantity, ID],
            (err) => {
                if (err) {
                    return console.error(err.message);
                }
            },
        );
        return true;
    }
}

export async function addCoin(ID, quantity) {
    var currentCoins = await getDBValue(ID, "coins");
    if (!currentCoins) {
        console.error(`User with ID ${ID} not found.`);
        return false;
    } else {
        await DB.run(
            `UPDATE users SET coins = coins + ? WHERE discord_id = ?`,
            [quantity, ID],
            (err) => {
                if (err) {
                    return console.error(err.message);
                }
            },
        );
        return true;
    }
}
