const { REST, Routes } = require('discord.js');
const { db, getDocs, collection } = require("./firebase");
const actions = require("./actions");

async function loadCustomCommands(client) {
    const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

    const commandsCollection = await getDocs(collection(db, "customCommands"));
    const customCommands = [];

    commandsCollection.forEach(doc => {
        const data = doc.data();
        customCommands.push({
            name: data.name,
            description: data.description,
            options: []
        });

        client.customCommands.set(data.name, data);
    });

    // Register
    await rest.put(
        Routes.applicationCommands(process.env.CLIENT_ID),
        { body: customCommands }
    );

    console.log(`[✓] Custom Commands Loaded`);
}

async function handleCustomCommand(interaction) {
    const data = interaction.client.customCommands.get(interaction.commandName);
    if (!data) return;

    const action = actions[data.actionType];
    if (!action) return interaction.reply("Unknown action.");

    return action(interaction, data.actionData);
}

module.exports = { loadCustomCommands, handleCustomCommand };
