import { REST, Routes, SlashCommandBuilder } from 'discord.js';
export function register(name, description, options) {
    var command = new SlashCommandBuilder().setName(name).setDescription(description);

    for (var option of options) {
        switch (option.type) {
            case 'string':
                command.addStringOption(option.value);
                break;
            case 'integer':
                command.addIntegerOption(option.value);
                break;
            case 'boolean':
                command.addBooleanOption(option.value);
                break;
            case 'user':
                command.addUserOption(option.value);
                break;
            case 'channel':
                command.addChannelOption(option.value);
                break;
            case 'role':
                command.addRoleOption(option.value);
                break;
            case 'mentionable':
                command.addMentionableOption(option.value);
                break;
            default:
                break;
        };
    }

    var rest = new REST().setToken('MTU3MzgxNDc5MzAzNzU1Mzc4OA.G8Il9i.CcjNANIoKJGNYyaP1BJUxt9Hv-yLALSoVflyiE');

    try {

        console.log(`Registering ${command.name} as a slash command...`)

        rest.post(Routes.applicationCommands('1573814793037553788'),{ body: command });

        console.log(`Registered ${command.name} successfuly.`);
        
    } catch (error) {
        console.error(error);
    }
}
