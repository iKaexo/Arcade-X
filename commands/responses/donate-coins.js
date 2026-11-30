
import * as Database from '../../database/database.js';
import { EmbedBuilder } from 'discord.js';

export async function response(interaction, args) {
    ;

    const donateAmount = interaction.options.getInteger('amount');
    const recipient = interaction.options.getUser('recipient');

    if (donateAmount <= 0) {
        const embed = new EmbedBuilder()
            .setTitle('You are... greedy...')
            .setDescription(`Did you knew that?`)
            .setColor(0xff1e00);
    }
    if (recipient.id === interaction.user.id) {
        const embed = new EmbedBuilder()
            .setTitle('You are... stupid...')
            .setDescription(`You can't donate to yourself!`)
            .setColor(0xff1e00);
    }
    const removed = await Database.removeCoin(interaction.user.id, donateAmount);
    if (!removed) {
        const embed = new EmbedBuilder()
            .setTitle('You are... innumerate...')
            .setDescription(`You don't have enough coins to do that!`)
            .setColor(0xff1e00);
        await interaction.editReply({ embeds: [embed] });
        return;
    } else {
        await Database.addCoin(recipient.id, donateAmount);
    }
    const myRow = await Database.getDBValue(interaction.user.id, 'coins');
    const theyRow = await Database.getDBValue(interaction.user.id, 'coins');
    const myCoins = myRow ? myRow.coins : 0;
    const theyCoins = theyRow ? theyRow.coins : 0;

    const embed = new EmbedBuilder()
        .setTitle('Coin Count')
        .setDescription(`Now you have ${myCoins} coin(s).\n AND!\n ${recipient.displayName} now has ${theyCoins} coin(s)`)
        .setColor(0xeba834);

    await interaction.editReply({ embeds: [embed] });
    return;
}