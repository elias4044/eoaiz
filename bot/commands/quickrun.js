// bot/commands/quickrun.js
import { SlashCommandBuilder } from "discord.js";
import { getCommands } from "../functions/commands.js";
import { evaluateConditions } from "../conditions/evaluator.js";

export const data = new SlashCommandBuilder()
    .setName("quickrun")
    .setDescription("Runs a custom command.")
    .addStringOption(option =>
        option.setName("command")
            .setDescription("The command to run")
            .setRequired(true)
    );


export async function execute(interaction) {
    const serverId = interaction.guildId;
    const name = interaction.options.getString("command");

    const result = await getCommands(serverId);
    if (!result.success) {
        return interaction.reply("❌ Failed to load commands.");
    }

    const cmd = result.commands.find(c => c.name === name);
    if (!cmd) {
        return interaction.reply(`❌ Command **${name}** not found.`);
    }

    // evaluate
    const evalRes = await evaluateConditions(interaction, cmd.conditions);

    if (!evalRes.success) {
        return interaction.reply(`❌ Condition failed: ${evalRes.reason}`);
    }

    // reward role?
    if (cmd.reward && cmd.reward.role_id) {
        try {
            const role = await interaction.guild.roles.fetch(cmd.reward.role_id);
            
            if (!role) {
                return interaction.reply("⚠️ Reward role doesn't exist!");
            }

            // Check if bot can manage this role
            const botRole = interaction.guild.members.me.roles.highest;
            if (role.position >= botRole.position) {
                return interaction.reply(`⚠️ Reward role is too high. Bot's highest role: <@&${botRole.id}>`);
            }

            await interaction.member.roles.add(cmd.reward.role_id);
        } catch (e) {
            console.error("Role add error:", e);
            return interaction.reply(`⚠️ Conditions passed, but couldn't add role: ${e.message}`);
        }
    }

    return interaction.reply(`Command **${name}** executed successfully!`);
}
