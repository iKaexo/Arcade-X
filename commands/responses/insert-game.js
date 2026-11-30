import * as ArcadeXRoom from "../../modules/privateVC.js";
import { MessageFlags, ActionRowBuilder, ButtonBuilder } from "discord.js";

export async function response(interaction, args) {
    // 0 == vcTmpOwners
    if (!args[0].has(interaction.user.id)) {
        const gameCode = interaction.options.getString("game-code");
        const guestA = interaction.options.getUser("guest-a");
        const guestB = interaction.options.getUser("guest-b");
        const guestC = interaction.options.getUser("guest-c");
        var gameName = "";
        switch (gameCode) {
            case "MTJAX":
                gameName = "Mechanic Trouble";
                break;
            default:
                gameName = "Invalid";
                break;
        }
        if (gameName === "Invalid") {
            await interaction.editReply({
                content: "Invalid game code.",
                flags: MessageFlags.Ephemeral,
            });
            return 0;
        } else {
            var voiceChannel = await ArcadeXRoom.createArcadeXRoom(
                interaction.guild,
                [
                    interaction.user.id,
                    guestA?.id,
                    guestB?.id,
                    guestC?.id,
                ].filter(Boolean),
                interaction.user,
                args[0],
                args[1],
                args[2],
                gameCode,
            );
            const inviteUrl = new ActionRowBuilder().addComponents(
                new ButtonBuilder()
                    .setLabel("🎮 Pick the controller! 🎮")
                    .setStyle(12)
            );
            let messageContent = `Game: ${gameName}\nArcade invitation: ${inviteUrl}`;
            messageContent += `\nHost: <@${interaction.user.id}>`;
            if (guestA) messageContent += `\nGuest: <@${guestA.id}>`;
            if (guestB) messageContent += `\nGuest: <@${guestB.id}>`;
            if (guestC) messageContent += `\nGuest: <@${guestC.id}>`;
            await interaction.editReply({ content: messageContent });
            return 0;
        }
    } else {
        await interaction.editReply({
            content: "You already have a room!",
            flags: MessageFlags.Ephemeral,
        });
        return 0;
    }
}
