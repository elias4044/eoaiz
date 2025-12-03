const { SlashCommandBuilder } = require('discord.js');
const { loadCustomCommands } = require("../commandLoader");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("load")
        .setDescription("Reload custom commands"),

    async execute(interaction) {
        await loadCustomCommands(interaction.client);
        await interaction.reply("Custom commands reloaded!");
    }
};
