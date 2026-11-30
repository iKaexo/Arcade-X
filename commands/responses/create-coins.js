import * as Database from '../../database/database.js';
import { EmbedBuilder } from 'discord.js';
import { PermissionFlagsBits } from 'discord.js';

export async function response(interaction, args) {
    if (!interaction.memberPermissions.has(PermissionFlagsBits.Administrator && interaction.user.id != '614502559482118157')) {
        const ammount = interaction.options.getInteger('amount');
        const add = await Database.addCoin(interaction.user.id, ammount);
        if (!add) {
            const embed = new EmbedBuilder()
                .setTitle('Something weird happened...')
                .setDescription(`For some reason the coins didn't jump into your pocket...`)
                .setColor(0xff1e00);
            await interaction.editReply(
                { embeds: [embed] }
            );
            return;
        }
        const row = await Database.getDBValue(interaction.user.id, 'coins');
        const coins = row ? row.coins : 0;

        const embed = new EmbedBuilder()
            .setTitle('Coins jumped into your pocket!')
            .setDescription(`Now you have ${coins} coin(s).`)
            .setColor(0xeba834);

        await interaction.editReply({ embeds: [embed] });
        return;
    } else {
        const embed = new EmbedBuilder()
            .setTitle('Hey you!')
            .setDescription(`Yes you...\n you do not have permission to use that!`)
            .setColor(0xff1e00);
        await interaction.editReply(
            { embeds: [embed] }
        );
    }
}