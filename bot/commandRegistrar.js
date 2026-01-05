import { REST, Routes } from "discord.js";
import fs from "fs";
import path from "path";
import { pathToFileURL } from "node:url"; 

export async function registerCommands(clientId, guildId, token) {
    const commandsPath = path.join(process.cwd(), "bot", "commands");
    const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith(".js"));

    const commands = [];

    for (const file of commandFiles) {
        const filePath = path.join(commandsPath, file);
        const fileUrl = pathToFileURL(filePath).href;
        const command = await import(fileUrl);

        if (!command.data) continue;
        commands.push(command.data.toJSON());
    }

    const rest = new REST({ version: "10" }).setToken(token);

    try {
        console.log("Registering commands...");

        if (process.env.NODE_ENV === "production") {
            await rest.put(
                Routes.applicationCommands(clientId),
                { body: commands }
            );
            console.log("Registered GLOBAL commands");
        } else {
            await rest.put(
                Routes.applicationGuildCommands(clientId, guildId),
                { body: commands }
            );
            console.log("Registered GUILD commands");
        }

    } catch (err) {
        console.error("Failed to register commands:", err);
    }
}
