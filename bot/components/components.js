// bot/components/components.js
// Clean reusable UI Component Library for Discord.js v14 (ESM)

import {
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    EmbedBuilder,
    StringSelectMenuBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
} from "discord.js";

/* ----------------------------------------------
 * BUTTONS
 * ---------------------------------------------- */

export function button(label, id, style = ButtonStyle.Primary) {
    return new ButtonBuilder()
        .setLabel(label)
        .setCustomId(id)
        .setStyle(style);
}

export function buttonRow(...buttons) {
    return new ActionRowBuilder().addComponents(buttons);
}

export function confirmCancelRow() {
    return new ActionRowBuilder().addComponents(
        new ButtonBuilder()
            .setCustomId("confirm")
            .setLabel("Confirm")
            .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
            .setCustomId("cancel")
            .setLabel("Cancel")
            .setStyle(ButtonStyle.Danger),
    );
}

/* ----------------------------------------------
 * SELECT MENUS
 * ---------------------------------------------- */

export function selectMenu(id, placeholder, options) {
    return new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
            .setCustomId(id)
            .setPlaceholder(placeholder)
            .addOptions(options),
    );
}

/* ----------------------------------------------
 * EMBEDS
 * ---------------------------------------------- */

export function cleanEmbed({ title, description, color = 0x5865f2, fields = [], footer = "" }) {
    const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(title ?? null)
        .setDescription(description ?? null);

    if (fields.length) embed.addFields(fields);
    if (footer) embed.setFooter({ text: footer });

    return embed;
}

export function successEmbed(msg) {
    return new EmbedBuilder()
        .setColor(0x57f287)
        .setDescription(`✅ ${msg}`);
}

export function errorEmbed(msg) {
    return new EmbedBuilder()
        .setColor(0xed4245)
        .setDescription(`❌ ${msg}`);
}

export function warnEmbed(msg) {
    return new EmbedBuilder()
        .setColor(0xfaa61a)
        .setDescription(`⚠️ ${msg}`);
}
