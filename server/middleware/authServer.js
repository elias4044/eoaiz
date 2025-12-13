import fetch from "node-fetch";

export default async function authServer(req, res, next) {
    const id = req.params.serverId;
    
    // Fetch guild list
    const guildRes = await fetch("https://discord.com/api/v10/users/@me/guilds", {
        headers: {
            Authorization: `Bearer ${req.access_token}`
        }
    });

    if (guildRes.status === 429)
        return res.status(429).send({ error: "Rate limited, retry after " + (await guildRes.json()).retry_after + " seconds" });


    const guilds = await guildRes.json();
    const guild = guilds.find(g => g.id === id);

    if (!guild)
        return res.status(404).send({ error: "Guild not found for user" });

    // Check if user has admin perms
    if ((guild.permissions & 0x8) !== 0x8)
        return res.status(403).send({ error: "You do not own this guild" });

    next();
}