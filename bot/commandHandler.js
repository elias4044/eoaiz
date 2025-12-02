// /bot/commandHandler.js
import fs from "fs";
import path from "path";
import { pathToFileURL } from "node:url"; 

export async function loadCommands(client) {
    client.commands = new Map();

    const commandsPath = path.join(process.cwd(), "bot", "commands");
    const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith(".js"));

    for (const file of commandFiles) {
        // 1. Create the absolute file path
        const filePath = path.join(commandsPath, file); 

        // 2. Convert the file path to a valid file:// URL
        const fileUrl = pathToFileURL(filePath).href; 
        console.log(fileUrl);

        // 3. Import using the URL
        const command = await import(fileUrl); 
        
        // And thats magic baby WOOH

        if (!command.data || !command.execute) {
            console.warn(`Command ${file} missing data or execute`);
            continue;
        }

        client.commands.set(command.data.name, command);
    }

    console.log(`Loaded ${client.commands.size} commands.`);
}
export function setupInteractionHandling(client) {
    client.on("interactionCreate", async interaction => {
        if (!interaction.isChatInputCommand()) return;

        const cmd = client.commands.get(interaction.commandName);
        if (!cmd) {
            await interaction.reply("Unknown command.");
            return;
        }

        try {
            await cmd.execute(interaction);
        } catch (err) {
            console.error(err);
            if (interaction.replied || interaction.deferred) {
                await interaction.editReply("Something went wrong.");
            } else {
                await interaction.reply("Something went wrong.");
            }
        }
    });
}
