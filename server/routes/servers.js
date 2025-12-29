import { Router } from "express";
import fetch from "node-fetch";
import { ensureFreshToken } from "../middleware/refreshToken.js";
import { authUser } from "../middleware/authUser.js";

const router = Router();

router.get("/", ensureFreshToken, async (req, res) => {
    if (!req.access_token)
        return res.status(401).send({ error: "Not logged in" });

    // Fetch guilds user is in
    const guildRes = await fetch("https://discord.com/api/v10/users/@me/guilds", {
        headers: {
            Authorization: `Bearer ${req.access_token}`
        }
    });

    const guilds = await guildRes.json();

    // Filter only guilds where user is owner-admin
    const owned = guilds.filter(g => (g.permissions & 0x8) === 0x8);

    res.send({ servers: owned });
});

router.get("/:serverId", ensureFreshToken, async (req, res) => {
    const id = req.params.serverId;

    if (!req.access_token)
        return res.status(401).send({ error: "Not logged in" });

    // Fetch guild list again
    const guildRes = await fetch("https://discord.com/api/v10/users/@me/guilds", {
        headers: {
            Authorization: `Bearer ${req.access_token}`
        }
    });

    const guilds = await guildRes.json();
    console.log(guilds)
    const guild = guilds.find(g => g.id === id);

    if (!guild)
        return res.status(404).send({ error: "Guild not found for user" });

    // Check if user has admin perms
    if ((guild.permissions & 0x8) !== 0x8)
        return res.status(403).send({ error: "You do not own this guild" });

    res.send({ ok: true, server: guild });
});


export default router;
