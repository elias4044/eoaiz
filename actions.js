module.exports = {
    send_message: async (interaction, data) => {
        await interaction.reply({ content: data.text });
    },

    send_embed: async (interaction, data) => {
        await interaction.reply({
            embeds: [{
                title: data.title,
                description: data.description,
                color: 0x5865f2
            }]
        });
    },

    add_role: async (interaction, data) => {
        const member = interaction.member;
        const role = interaction.guild.roles.cache.get(data.roleId);
        if (role) await member.roles.add(role);
        await interaction.reply(`Role added: ${role.name}`);
    },

    run_sequence: async (interaction, data) => {
        for (const action of data.sequence) {
            const handler = module.exports[action.type];
            if (handler) await handler(interaction, action.data);
        }
    }
};
