// Heres where all the main shit happends, discord and backend runs from here. Use the correct files for the correct job please :)

// Load environment variables
import 'dotenv/config';

// Libraries
import express from "express";
import cookieParser from "cookie-parser";
import router from "./server/main.js";

// Discord bot imports
import { Client, GatewayIntentBits } from "discord.js";
import { registerCommands } from "./bot/commandRegistrar.js";
import { loadCommands, setupInteractionHandling, intereactionCreateHandler } from "./bot/commandHandler.js";

// Variables
const port = 3000;

// Config
const enableBot = false
const enableWebServer = true

// -----------------
// Discord Bot Setup
// -----------------
if (enableBot) {

    const client = new Client({
        intents: [GatewayIntentBits.Guilds]
    });

    const clientId = process.env.BOT_CLIENT_ID;
    const guildId = process.env.BUILDATHON_GUILD_ID;
    const token = process.env.BOT_TOKEN;

    client.once("clientReady", () => {
        console.log(`Bot logged in as ${client.user.tag}`);
    });

    await loadCommands(client);
    setupInteractionHandling(client);
    await registerCommands(clientId, guildId, token);

    // global temporary store of draft commands
    const drafts = new Map();

    client.on("interactionCreate", async interaction => {
        await intereactionCreateHandler(interaction, drafts);
    });

    client.login(token);

}

// -----------------
// Backend Setup
// -----------------
if (enableWebServer) {

    const app = express();
    app.use(express.json());
    app.use(cookieParser());
    app.use("/", router);

    app.listen(port, () => {
        console.log(`Discord Buildathon listening on port ${port}`);
    });

}