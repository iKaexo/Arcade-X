import { PermissionFlagsBits, ChannelType, InviteTargetType } from "discord.js";
import * as Bot from "../bot.js";

export async function createActivityInvite(voiceChannel) {
    const activityApplicationId = "1573814793037553788";

    const invite = await voiceChannel.createInvite({
        targetType: InviteTargetType.EmbeddedApplication,
        targetApplication: activityApplicationId,
        maxAge: 60 * 60 * 24,
        maxUses: 0,
    });

    return `${invite.url}`;
}

export async function createArcadeXRoom(
    guild,
    allowedUserIds,
    user,
    vcOWN,
    vcTMP,
    vcFUN,
    gameCode,
) {
    const userOverwrites = allowedUserIds.map((userId) => ({
        id: userId,
        allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.Connect,
            PermissionFlagsBits.Speak,
        ],
    }));

    try {
        var userGlobalName = user.displayName || user.username;
        const voiceChannel = await guild.channels.create({
            name: `${userGlobalName}'s-AX-Room-👾`,
            type: ChannelType.GuildVoice,
            parent:
                guild.id === "1531875457811615884"
                    ? "1574686436077211729"
                    : null,
            permissionOverwrites: [
                {
                    id: guild.id,
                    deny: [
                        PermissionFlagsBits.ViewChannel,
                        PermissionFlagsBits.Connect,
                    ],
                },
                ...userOverwrites,
            ],
        });

        vcTMP.add(voiceChannel.id);
        vcOWN.add(user.id);
        vcFUN.set(String(voiceChannel.id), {
            ownerID: String(user.id),
            channelID: String(voiceChannel.id),
            ID: String(user.id),
            IDs: [String(user.id), '', '', ''],
            gamecode: gameCode,
        });

        setTimeout(async () => {
            const channel = Bot.client.channels.cache.get(voiceChannel.id);
            if (!channel) return;

            const userVoiceState = guild.voiceStates.cache.get(user.id);

            if (!userVoiceState || userVoiceState.channelId !== channel.id) {
                vcTMP.delete(channel.id);
                vcOWN.delete(user.id);
                vcFUN.delete(channel.id);
                await channel.delete("User did not join.").catch(console.error);
            }
        }, 60_000);

        return voiceChannel;
    } catch (error) {
        console.error("Error creating private voice channel:", error);
    }
}
