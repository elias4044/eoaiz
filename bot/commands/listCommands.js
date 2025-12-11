import { SlashCommandBuilder, EmbedBuilder, MessageFlags } from "discord.js";
import { getCommands } from "../functions/commands.js";

export const data = new SlashCommandBuilder()
    .setName("list")
    .setDescription("Show all custom commands that can be run with /run.");

export async function execute(interaction) {
    const result = await getCommands(interaction.guildId);
    const cmds = result.commands;

    if (!cmds || cmds.length === 0) {
        return interaction.reply({
            content: ":( No custom commands found on this server.",
            flags: MessageFlags.Ephemeral
        });
    }

    const embed = new EmbedBuilder()
        .setTitle("Custom Server Commands")
        .setColor("#5865F2")
        .setDescription("Here's everything you can run with `/run <command>`:")
        .setFooter({ text: `Total: ${cmds.length}` });

    embed.addFields(
        cmds.map(c => ({
            name: `🔹 ${c.name}`,
            value:
                `**Description:** ${c.description || "No description"}\n` +
                `**Conditions:** ${Object.keys(c.conditions || {}).length} applied`,
            inline: false
        }))
    );

    return interaction.reply({ embeds: [embed] });
}
