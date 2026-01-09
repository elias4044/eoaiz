// example.
import { SlashCommandBuilder } from "discord.js";
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } from "discord.js";;


export const data = new SlashCommandBuilder()
    .setName("manage")
    .setDescription("Manage all commands.");

const button = new ButtonBuilder()
    .setLabel('Visit the Dashboard')
    .setURL('https://eoaiz.elias4044.com/dashboard')
    .setStyle(ButtonStyle.Link);
const row = new ActionRowBuilder().addComponents(button);


export async function execute(interaction) {
    // check admin perms
    if (!interaction.member.permissions.has("Administrator")) {
        return interaction.reply({
            content: "❌ You must be an **administrator** to use this command.",
            flags: MessageFlags.Ephemeral
        });
    }

    return interaction.reply({ content: "Manage all commands through the dashboard:", components: [row], flags: MessageFlags.Ephemeral });
}
