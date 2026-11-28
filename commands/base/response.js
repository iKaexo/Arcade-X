
export class BotResponse {
    async response(interaction, args) {
        interaction.editReply({ content: args[0] });
    }
}