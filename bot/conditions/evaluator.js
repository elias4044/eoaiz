// you need a simple cooldown store (in-memory)
const cooldowns = new Map();

export async function evaluateConditions(interaction, conditions) {
    const member = interaction.member;
    const user = interaction.user;

    // required role
    if (conditions.required_role) {
        if (!member.roles.cache.has(conditions.required_role)) {
            return { success: false, reason: "Missing required role." };
        }
    }

    // min account age
    if (conditions.min_account_age_days) {
        const ms = conditions.min_account_age_days * 24 * 60 * 60 * 1000;
        if (Date.now() - user.createdTimestamp < ms) {
            return { success: false, reason: "Account too new." };
        }
    }

    // server join age
    if (conditions.min_server_age_days) {
        const joined = member.joinedTimestamp;
        const ms = conditions.min_server_age_days * 24 * 60 * 60 * 1000;
        if (Date.now() - joined < ms) {
            return { success: false, reason: "You joined the server too recently." };
        }
    }

    //deny specific role
    if (conditions.deny_if_has_role) {
        if (member.roles.cache.has(conditions.deny_if_has_role)) {
            return { success: false, reason: "You are not allowed (blocked role)." };
        }
    }

    // deny bots
    if (conditions.deny_bots) {
        if (user.bot) {
            return { success: false, reason: "Bots cannot run this command." };
        }
    }

    // require bot
    if (conditions.require_bot) {
        if (!user.bot) {
            return { success: false, reason: "Only bots may run this." };
        }
    }

    // username includes
    if (conditions.username_includes) {
        const target = conditions.username_includes.toLowerCase();
        if (!user.username.toLowerCase().includes(target)) {
            return { success: false, reason: "Username does not meet requirements." };
        }
    }


    // must have nickname
    if (conditions.require_nickname) {
        if (!member.nickname) {
            return { success: false, reason: "You must have a nickname." };
        }
    }

    // must be server booster
    if (conditions.must_be_booster) {
        if (!member.premiumSince) {
            return { success: false, reason: "You must be a server booster." };
        }
    }

    // deny roles above position
    if (conditions.deny_roles_above_position) {
        const highestPosition = member.roles.highest.position;
        if (highestPosition > conditions.deny_roles_above_position) {
            return { success: false, reason: "Your role is too high to use this." };
        }
    }

    // joined before timestamp
    if (conditions.joined_before_timestamp) {
        if (member.joinedTimestamp > conditions.joined_before_timestamp) {
            return { success: false, reason: "You joined too late to use this." };
        }
    }

    // time window (UTC)
    if (conditions.time_window) {
        const now = new Date();
        const minsNow = now.getUTCHours() * 60 + now.getUTCMinutes();

        const [sh, sm] = conditions.time_window.start.split(":").map(Number);
        const [eh, em] = conditions.time_window.end.split(":").map(Number);

        const minsStart = sh * 60 + sm;
        const minsEnd = eh * 60 + em;

        if (minsNow < minsStart || minsNow > minsEnd) {
            return {
                success: false,
                reason: `This command is only available between ${conditions.time_window.start} and ${conditions.time_window.end} UTC.`
            };
        }
    }

    // allowed days
    if (conditions.allowed_days) {
        const day = new Date().getUTCDay(); // 0–6
        const allowed = conditions.allowed_days.map(d => Number(d));

        if (!allowed.includes(day)) {
            return { success: false, reason: "Not allowed today." };
        }

    }

    // per-user cooldown
    if (conditions.user_cooldown_seconds) {
        const key = `${interaction.guildId}:${interaction.user.id}:${interaction.commandName}`;
        const lastUsed = cooldowns.get(key);

        if (lastUsed) {
            const diff = (Date.now() - lastUsed) / 1000;
            if (diff < conditions.user_cooldown_seconds) {
                return {
                    success: false,
                    reason: `Cooldown active. Try again in ${Math.ceil(conditions.user_cooldown_seconds - diff)}s.`
                };
            }
        }

        cooldowns.set(key, Date.now());
    }

    // must have reacted to a specific message
    if (conditions.requires_reaction) {
        const { message_id, emoji } = conditions.requires_reaction;

        try {
            // Try to fetch the message properly
            const msg = await interaction.channel.messages.fetch(message_id, {
                force: true
            });

            // Force-fetch reactions
            await msg.fetch();

            // Find matching reaction (unicode or custom)
            const reaction = msg.reactions.cache.find(r => {
                // unicode comparison
                if (r.emoji.name === emoji) return true;

                // custom emoji id format: <:name:id>
                if (`<:${r.emoji.name}:${r.emoji.id}>` === emoji) return true;

                return false;
            });

            if (!reaction) {
                return {
                    success: false,
                    reason: `Required reaction (${emoji}) not found on message.`
                };
            }

            // Fetch the users who reacted
            const reactedUsers = await reaction.users.fetch();

            if (!reactedUsers.has(interaction.user.id)) {
                return {
                    success: false,
                    reason: `You must react to the required message first.`
                };
            }

        } catch (err) {
            console.error("Reaction check failed:", err);
            return {
                success: false,
                reason: "Could not verify your reaction (wrong channel or missing permissions)."
            };
        }
    }


    return { success: true };
}
