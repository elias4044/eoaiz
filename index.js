// ---------------------------------------------
// Load environment variables
// ---------------------------------------------
import 'dotenv/config';

// Libraries
import express from "express";
import router from "./server/main.js";

// Discord bot imports
import { Client, GatewayIntentBits, Collection } from "discord.js";

// Custom command core
import { registerCommands } from "./bot/commandRegistrar.js";
import { loadCoreCommands, setupCoreInteractionHandling } from "./bot/commandHandler.js";

// Custom dynamic command system
import { loadCustomCommands, handleCustomCommand } from "./bot/customCommandLoader.js";

// Variables
const port = 3000;

// -----------------------------
// Discord Bot Initialization
// -----------------------------
const client = new Client({
    intents: [GatewayIntentBits.Guilds]
});

// Storage for dynamic commands
client.customCommands = new Collection();

// ENV vars
const clientId = process.env.BOT_CLIENT_ID;
const guildId = process.env.BUILDATHON_GUILD_ID;
const token = process.env.BOT_TOKEN;

// ---------------------------------------------
// Bot Ready Event
// ---------------------------------------------
client.once("ready", () => {
    console.log(`Bot logged in as ${client.user.tag}`);
});

// --------------------------------------------------
// Load Core + Custom Commands and Setup Interactions
// --------------------------------------------------
await loadCoreCommands(client);       // your normal bot commands
await loadCustomCommands(client);     // NEW: dynamic commands from DB

setupCoreInteractionHandling(client); // normal command handler

// 🔥 Add dynamic command handling
client.on("interactionCreate", async interaction => {
    if (!interaction.isChatInputCommand()) return;

    // check if normal command exists
    if (client.commands?.has(interaction.commandName)) return;

    // else check dynamic custom commands
    return handleCustomCommand(interaction);
});

await registerCommands(clientId, guildId, token); // Registers ALL commands

client.login(token);

// -----------------------------
// Backend Express Server
// -----------------------------
const app = express();
app.use(express.json());
app.use("/", router);

app.listen(port, () => {
    console.log(`Discord Buildathon listening on port ${port}`);
});
