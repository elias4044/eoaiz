const { SlashCommandBuilder } = require('discord.js');
const { db, setDoc, doc } = require("../firebase");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("build")
        .setDescription("Create a custom command")
        .addStringOption(o => o.setName("name").setDescription("Command name").setRequired(true))
        .addStringOption(o => o.setName("description").setDescription("Description").setRequired(true))
        .addStringOption(o => o.setName("action_type").setDescription("Action type").setRequired(true))
        .addStringOption(o => o.setName("action_data").setDescription("JSON data").setRequired(true)),

    async execute(interaction) {
        const name = interaction.options.getString("name");
        const description = interaction.options.getString("description");
        const actionType = interaction.options.getString("action_type");
        let actionData;

        try {
            actionData = JSON.parse(interaction.options.getString("action_data"));
        } catch {
            return interaction.reply("Invalid JSON in action_data");
        }

        await setDoc(doc(db, "customCommands", name), {
            name,
            description,
            actionType,
            actionData
        });

        await interaction.reply(`Custom command **/${name}** created!`);
    }
};
