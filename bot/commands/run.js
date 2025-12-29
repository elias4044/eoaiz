// bot/commands/run.js
import { SlashCommandBuilder, StringSelectMenuBuilder, ActionRowBuilder, MessageFlags } from "discord.js";
import { getCommands } from "../functions/commands.js";
import { evaluateConditions } from "../conditions/evaluator.js";
import { cleanEmbed, successEmbed, errorEmbed, warnEmbed } from "../components/components.js";

export const data = new SlashCommandBuilder()
    .setName("run")
    .setDescription("Run a custom command using a dropdown menu.");

export async function execute(interaction) {
    const serverId = interaction.guildId;

    // Load commands
    const result = await getCommands(serverId);
    if (!result.success || !result.commands || result.commands.length === 0) {
        return interaction.reply({
            embeds: [errorEmbed("No custom commands found on this server. Create one with `/create`!")],
            flags: MessageFlags.Ephemeral
        });
    }

    const commands = result.commands;

    // Create dropdown options - limit to 25 (Discord limit)
    const options = commands.slice(0, 25).map(cmd => ({
        label: cmd.name,
        description: cmd.description ? cmd.description.substring(0, 100) : "No description",
        value: cmd.name
    }));

    // Create the select menu
    const selectMenu = new StringSelectMenuBuilder()
        .setCustomId(`quickrun_select_${interaction.user.id}`)
        .setPlaceholder("🔍 Select a command to run...")
        .addOptions(options);

    const actionRow = new ActionRowBuilder().addComponents(selectMenu);

    // Create an embed with command info
    const embed = cleanEmbed({
        title: "Command Runner",
        description: `Choose a command from the dropdown below to execute it.`,
        color: 0x5865f2,
        fields: [
            {
                name: "Available Commands",
                value: `${commands.length} command${commands.length !== 1 ? "s" : ""} available`,
                inline: true
            }
        ],
        footer: `Click the dropdown to get started!`
    });

    return interaction.reply({
        embeds: [embed],
        components: [actionRow],
        flags: MessageFlags.Ephemeral
    });
}
