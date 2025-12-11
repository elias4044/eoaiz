import {
    SlashCommandBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ActionRowBuilder,
    MessageFlags
} from "discord.js";

// ISSUE: IF NO REACTION IS PROVIDED, IT CRASHES.

// ---------------------------------------------------
// /create-command
// ---------------------------------------------------
export const data = new SlashCommandBuilder()
    .setName("create-command")
    .setDescription("Create a new dynamic command using an interactive UI.");

export async function execute(interaction) {
    // check admin perms
    if (!interaction.member.permissions.has("Administrator")) {
        return interaction.reply({
            content: "❌ You must be an **administrator** to use this command.",
            flags: MessageFlags.Ephemeral
        });
    }

    // Show modal for name + description
    const modal = new ModalBuilder()
        .setCustomId("createCommandModal")
        .setTitle("Create Command");

    const nameInput = new TextInputBuilder()
        .setCustomId("cmdName")
        .setLabel("Command Name")
        .setRequired(true)
        .setStyle(TextInputStyle.Short);

    const descInput = new TextInputBuilder()
        .setCustomId("cmdDescription")
        .setLabel("Description")
        .setRequired(false)
        .setStyle(TextInputStyle.Paragraph);

    modal.addComponents(
        new ActionRowBuilder().addComponents(nameInput),
        new ActionRowBuilder().addComponents(descInput),
    );

    await interaction.showModal(modal);
}
