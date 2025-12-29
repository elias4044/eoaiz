// /bot/commandHandler.js
import fs from "fs";
import path from "path";
import { pathToFileURL } from "node:url";
import {
    EmbedBuilder,
    StringSelectMenuBuilder,
    ActionRowBuilder,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags
} from "discord.js";
import { createCommand, getCommands } from "./functions/commands.js";
import { evaluateConditions } from "./conditions/evaluator.js";
import {
    cleanEmbed,
    successEmbed,
    errorEmbed,
    selectMenu,
    button,
    buttonRow,
    confirmCancelRow,
    warnEmbed
} from "./components/components.js";

export async function loadCommands(client) {
    client.commands = new Map();

    const commandsPath = path.join(process.cwd(), "bot", "commands");
    const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith(".js"));

    for (const file of commandFiles) {
        // 1. Create the absolute file path
        const filePath = path.join(commandsPath, file); 

        // 2. Convert the file path to a valid file:// URL
        const fileUrl = pathToFileURL(filePath).href; 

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


export async function intereactionCreateHandler(interaction, drafts) {
    // ---------------------------------------------------
    // Step 1: Modal submit → initialize draft
    // ---------------------------------------------------
    if (interaction.isModalSubmit() && interaction.customId === "createCommandModal") {
        const name = interaction.fields.getTextInputValue("cmdName");
        const description = interaction.fields.getTextInputValue("cmdDescription") || "No description";

        drafts.set(interaction.user.id, {
            serverId: interaction.guildId,
            name,
            description,
            conditions: {},
            reward: null
        });

        return showCommandBuilder(interaction, drafts.get(interaction.user.id));
    }

    // ---------------------------------------------------
    // Step 1.5: Handle quickrun command selection
    // ---------------------------------------------------
    if (interaction.isStringSelectMenu() && interaction.customId.startsWith("quickrun_select_")) {
        const commandName = interaction.values[0];

        // Defer the reply for potential long-running operations
        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        const serverId = interaction.guildId;
        const result = await getCommands(serverId);

        if (!result.success) {
            return interaction.editReply({ embeds: [errorEmbed("Failed to load commands.")] });
        }

        const cmd = result.commands.find(c => c.name === commandName);
        if (!cmd) {
            return interaction.editReply({ embeds: [errorEmbed(`Command **${commandName}** not found.`)] });
        }

        // Evaluate conditions
        const evalRes = await evaluateConditions(interaction, cmd.conditions);

        if (!evalRes.success) {
            return interaction.editReply({ embeds: [warnEmbed(`Condition failed: ${evalRes.reason}`)] });
        }

        // Handle reward role if applicable
        if (cmd.reward && cmd.reward.role_id) {
            try {
                const role = await interaction.guild.roles.fetch(cmd.reward.role_id);

                if (!role) {
                    return interaction.editReply({ embeds: [warnEmbed("Reward role doesn't exist!")] });
                }

                // Check if bot can manage this role
                const botRole = interaction.guild.members.me.roles.highest;
                if (role.position >= botRole.position) {
                    return interaction.editReply({ embeds: [warnEmbed(`Reward role is too high. Bot's highest role: <@&${botRole.id}>`)] });
                }

                await interaction.member.roles.add(cmd.reward.role_id);
            } catch (e) {
                console.error("Role add error:", e);
                return interaction.editReply({ embeds: [warnEmbed(`Conditions passed, but couldn't add role: ${e.message}`)] });
            }
        }

        return interaction.editReply({ embeds: [successEmbed(`🟢 Command **${commandName}** executed successfully!`)] });
    }

    // ---------------------------------------------------
    // Step 2: Handle condition/reward menu choices
    // ---------------------------------------------------
    if (interaction.isStringSelectMenu() && interaction.customId === "builderMenu") {
        const choice = interaction.values[0];
        const draft = drafts.get(interaction.user.id);

        if (!draft)
            return interaction.reply({ embeds: [errorEmbed("Draft expired.")], flags: MessageFlags.Ephemeral });

        // Reward selection
        if (choice === "add_reward") {
            const modal = new ModalBuilder()
                .setCustomId("rewardModal")
                .setTitle("Set Reward Role");

            const roleInput = new TextInputBuilder()
                .setCustomId("roleId")
                .setLabel("Role ID")
                .setPlaceholder("Paste the role ID here")
                .setRequired(true)
                .setStyle(TextInputStyle.Short);

            modal.addComponents(new ActionRowBuilder().addComponents(roleInput));
            return interaction.showModal(modal);
        }

        // View/Edit conditions
        if (choice === "manage_conditions") {
            return showConditionManager(interaction, draft);
        }

        // Finish and create
        if (choice === "finish") {
            return finishCommandCreation(interaction, draft, drafts);
        }

        // Add new condition
        return showConditionModal(interaction, choice);
    }

    // ---------------------------------------------------
    // Step 3: Handle reward setup modal
    // ---------------------------------------------------
    if (interaction.isModalSubmit() && interaction.customId === "rewardModal") {
        const draft = drafts.get(interaction.user.id);
        if (!draft)
            return interaction.reply({ embeds: [errorEmbed("Draft expired.")], flags: MessageFlags.Ephemeral });

        const roleId = interaction.fields.getTextInputValue("roleId");
        draft.reward = { role_id: roleId };

        await interaction.reply({ embeds: [successEmbed(`Reward role set to <@&${roleId}>`)], flags: MessageFlags.Ephemeral });
        return showCommandBuilder(interaction, draft);
    }

    // ---------------------------------------------------
    // Step 4: Manage conditions (view, edit, remove)
    // ---------------------------------------------------
    if (interaction.isStringSelectMenu() && interaction.customId === "conditionActions") {
        const [action, condName] = interaction.values[0].split(":");
        const draft = drafts.get(interaction.user.id);

        if (!draft)
            return interaction.reply({ embeds: [errorEmbed("Draft expired.")], flags: MessageFlags.Ephemeral });

        if (action === "remove") {
            delete draft.conditions[condName];
            await interaction.reply({ embeds: [successEmbed(`Removed condition: **${condName}**`)], flags: MessageFlags.Ephemeral });
            return showConditionManager(interaction, draft);
        }

        if (action === "edit") {
            return showConditionModal(interaction, condName);
        }

        return interaction.reply({ embeds: [errorEmbed("Invalid action.")], flags: MessageFlags.Ephemeral });
    }

    // ---------------------------------------------------
    // Step 5: Process condition values from modals
    // ---------------------------------------------------
    if (interaction.isModalSubmit() && interaction.customId.startsWith("condModal_")) {
        const cond = interaction.customId.replace("condModal_", "");
        const value = interaction.fields.getTextInputValue("value");
        const draft = drafts.get(interaction.user.id);

        if (!draft)
            return interaction.reply({ embeds: [errorEmbed("Draft expired.")], flags: MessageFlags.Ephemeral });

        parseCondition(draft, cond, value);

        await interaction.reply({ embeds: [successEmbed(`✔️ Condition **${cond}** updated.`)], flags: MessageFlags.Ephemeral });
        return showCommandBuilder(interaction, draft);
    }

    // ---------------------------------------------------
    // Step 6: Button actions (edit/remove reward)
    // ---------------------------------------------------
    if (interaction.isButton()) {
        const draft = drafts.get(interaction.user.id);
        if (!draft) return;

        if (interaction.customId === "removeReward") {
            draft.reward = null;
            await interaction.reply({ embeds: [successEmbed("Reward removed.")], flags: MessageFlags.Ephemeral });
            return showCommandBuilder(interaction, draft);
        }

        if (interaction.customId === "editReward") {
            const modal = new ModalBuilder()
                .setCustomId("rewardModal")
                .setTitle("Edit Reward Role");

            const roleInput = new TextInputBuilder()
                .setCustomId("roleId")
                .setLabel("Role ID")
                .setValue(draft.reward?.role_id || "")
                .setRequired(true)
                .setStyle(TextInputStyle.Short);

            modal.addComponents(new ActionRowBuilder().addComponents(roleInput));
            return interaction.showModal(modal);
        }
    }
}

// ---------------------------------------------------
// Helper: Show main command builder UI
// ---------------------------------------------------
async function showCommandBuilder(interaction, draft) {
    const condCount = Object.keys(draft.conditions).length;
    const hasReward = draft.reward ? "✅" : "❌";

    const embed = cleanEmbed({
        title: `Building Command: ${draft.name}`,
        description: draft.description,
        fields: [
            {
                name: "📋 Conditions",
                value: condCount > 0 ? `${condCount} condition(s) set` : "No conditions yet",
                inline: true
            },
            {
                name: "🎁 Reward",
                value: `${hasReward} ${draft.reward ? `<@&${draft.reward.role_id}>` : "Not set"}`,
                inline: true
            }
        ],
        color: 0x5865f2
    });

    const menu = new StringSelectMenuBuilder()
        .setCustomId("builderMenu")
        .setPlaceholder("What would you like to do?")
        .addOptions([
            { label: "➕ Add Condition", value: "required_role", description: "Required Role" },
            { label: "➕ Add Condition", value: "deny_if_has_role", description: "Deny Role" },
            { label: "➕ Add Condition", value: "min_account_age_days", description: "Account Age" },
            { label: "➕ Add Condition", value: "min_server_age_days", description: "Server Join Age" },
            { label: "➕ Add Condition", value: "user_cooldown_seconds", description: "Cooldown" },
            { label: "➕ Add Condition", value: "requires_reaction", description: "Reaction Check" },
            { label: "➕ Add Condition", value: "time_window", description: "Time Window" },
            { label: "➕ Add Condition", value: "allowed_days", description: "Weekday Restriction" },
            { label: "➕ Add Condition", value: "deny_bots", description: "Deny Bots" },
            { label: "➕ Add Condition", value: "require_bot", description: "Require Bot" },
            { label: "➕ Add Condition", value: "username_includes", description: "Username Contains" },
            { label: "➕ Add Condition", value: "require_nickname", description: "Must Have Nickname" },
            { label: "➕ Add Condition", value: "must_be_booster", description: "Must Be Booster" },
            { label: "➕ Add Condition", value: "deny_roles_above_position", description: "Deny High Roles" },
            { label: "➕ Add Condition", value: "joined_before_timestamp", description: "Join Date Limit" },
            { label: "🎁 Set Reward", value: "add_reward", description: "Award a role on success" },
            { label: "⚙️ Manage Conditions", value: "manage_conditions", description: "Edit/Remove conditions" },
            { label: "✅ Finish & Create", value: "finish", description: "Create the command" }
        ]);

    const row = new ActionRowBuilder().addComponents(menu);

    if (interaction.replied || interaction.deferred) {
        return interaction.editReply({ embeds: [embed], components: [row], flags: MessageFlags.Ephemeral });
    }

    return interaction.reply({ embeds: [embed], components: [row], flags: MessageFlags.Ephemeral });
}

// ---------------------------------------------------
// Helper: Show condition manager (view, edit, remove)
// ---------------------------------------------------
async function showConditionManager(interaction, draft) {
    const conditions = Object.keys(draft.conditions);

    if (conditions.length === 0) {
        const embed = cleanEmbed({
            title: "No Conditions",
            description: "Add some conditions to get started!",
            color: 0xfaa61a
        });
        await interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
        return showCommandBuilder(interaction, draft);
    }

    const embed = cleanEmbed({
        title: "Manage Conditions",
        description: "Select a condition to edit or remove",
        fields: [
            {
                name: "Current Conditions",
                value: conditions.map(c => `• **${c}**`).join("\n")
            }
        ],
        color: 0x5865f2
    });

    const menu = new StringSelectMenuBuilder()
        .setCustomId("conditionActions")
        .setPlaceholder("Select action")
        .addOptions(
            conditions.flatMap(c => [
                { label: `✏️ Edit ${c}`, value: `edit:${c}` },
                { label: `🗑️ Remove ${c}`, value: `remove:${c}` }
            ])
        );

    const row = new ActionRowBuilder().addComponents(menu);

    await interaction.reply({ embeds: [embed], components: [row], flags: MessageFlags.Ephemeral });
}

// ---------------------------------------------------
// Helper: Show condition input modal
// ---------------------------------------------------
function showConditionModal(interaction, conditionType) {
    const modal = new ModalBuilder()
        .setCustomId(`condModal_${conditionType}`)
        .setTitle(`Configure ${conditionType}`);

    let input = new TextInputBuilder()
        .setCustomId("value")
        .setLabel("Enter value")
        .setRequired(true)
        .setStyle(TextInputStyle.Short);

    // Custom labels for specific condition types
    const labels = {
        required_role: "Role ID for requirement",
        deny_if_has_role: "Role ID to deny",
        min_account_age_days: "Minimum days (e.g., 30)",
        min_server_age_days: "Minimum days (e.g., 7)",
        user_cooldown_seconds: "Cooldown in seconds (e.g., 60)",
        requires_reaction: "Format: messageId,emoji (e.g. 1234567890,👍)",
        time_window: "Format: HH:MM,HH:MM (e.g. 09:00,17:00)",
        allowed_days: "Days (0=Sun, 6=Sat): 0,1,2,3,4,5,6",
        deny_bots: "Enter 'true' to deny bots",
        require_bot: "Enter 'true' to require bot",
        username_includes: "Username must contain (e.g., admin)",
        require_nickname: "Enter 'true' to require nickname",
        must_be_booster: "Enter 'true' to require server booster",
        deny_roles_above_position: "Max role position (numeric)",
        joined_before_timestamp: "Unix timestamp (milliseconds)"
    };

    input.setLabel(labels[conditionType] || "Enter value");

    // Use paragraph style for complex conditions
    if (["time_window", "requires_reaction", "allowed_days"].includes(conditionType)) {
        input.setStyle(TextInputStyle.Paragraph);
    }

    modal.addComponents(new ActionRowBuilder().addComponents(input));
    return interaction.showModal(modal);
}

// ---------------------------------------------------
// Helper: Parse condition values
// ---------------------------------------------------
function parseCondition(draft, cond, value) {
    switch (cond) {
        // Role-based conditions
        case "required_role":
        case "deny_if_has_role":
            draft.conditions[cond] = value;
            break;

        // Numeric conditions
        case "min_account_age_days":
        case "min_server_age_days":
        case "user_cooldown_seconds":
        case "deny_roles_above_position":
        case "joined_before_timestamp":
            draft.conditions[cond] = Number(value);
            break;

        // Boolean conditions
        case "deny_bots":
        case "require_bot":
        case "require_nickname":
        case "must_be_booster":
            draft.conditions[cond] = value.toLowerCase() === "true";
            break;

        // String conditions
        case "username_includes":
            draft.conditions[cond] = value;
            break;

        // Complex conditions
        case "requires_reaction": {
            const [msgId, emoji] = value.split(",");
            draft.conditions.requires_reaction = {
                message_id: msgId.trim(),
                emoji: emoji.trim()
            };
            break;
        }

        case "time_window": {
            const [start, end] = value.split(",");
            draft.conditions.time_window = {
                start: start.trim(),
                end: end.trim()
            };
            break;
        }

        case "allowed_days":
            draft.conditions.allowed_days = value.split(",").map(d => d.trim());
            break;
    }
}

// ---------------------------------------------------
// Helper: Finish and create the command
// ---------------------------------------------------
async function finishCommandCreation(interaction, draft, drafts) {
    const commandData = {
        ...draft,
        conditions: draft.conditions,
        ...(draft.reward && { reward: draft.reward })
    };

    const createRes = await createCommand(
        draft.serverId,
        draft.name,
        draft.description,
        commandData.conditions,
        commandData.reward
    );

    drafts.delete(interaction.user.id);

    if (!createRes.success) {
        const embed = errorEmbed(`Failed: ${createRes.error}`);
        return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
    }

    const successMsg = draft.reward
        ? `Created command \`${draft.name}\` with reward <@&${draft.reward.role_id}>`
        : `Created command \`${draft.name}\``;

    const embed = successEmbed(successMsg);
    return interaction.reply({ embeds: [embed], flags: MessageFlags.Ephemeral });
}
