
import * as Database from '../../database/database.js';
import { EmbedBuilder } from 'discord.js';

export async function response(interaction, args) {;
    const row = await Database.getDBValue(interaction.user.id, 'coins');
    const coins = row ? row.coins : 0;

    const embed = new EmbedBuilder()
        .setTitle('Coin Count')
        .setDescription(`You have ${coins} coin(s).`)
        .setColor(0xeba834);

    await interaction.editReply({ embeds: [embed] });
    return;
}