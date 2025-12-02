import { REST, Routes } from "discord.js";
import fs from "fs";
import path from "path";
import { pathToFileURL } from "node:url"; 

export async function registerCommands(clientId, guildId, token) {
    const commandsPath = path.join(process.cwd(), "bot", "commands");
    const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith(".js"));

    const commands = [];

    for (const file of commandFiles) {
        // 1. Create the absolute file path
        const filePath = path.join(commandsPath, file); 

        // 2. Convert the file path to a valid file:// URL
        const fileUrl = pathToFileURL(filePath).href; 

        // 3. Import using the URL
        const command = await import(fileUrl);

        // And thats magic baby WOOH
        
        if (!command.data) {
            console.warn(`Skipping ${file}, no "data" export.`);
            continue;
        }
        commands.push(command.data.toJSON());
    }

    const rest = new REST({ version: "10" }).setToken(token);

    try {
        console.log("Registering commands...");

        // Guild only for faster updates
        await rest.put(
            Routes.applicationGuildCommands(clientId, guildId, guildId),
            { body: commands }
        );

        console.log("Commands registered!");
    } catch (err) {
        console.error("Failed to register commands:", err);
    }
}