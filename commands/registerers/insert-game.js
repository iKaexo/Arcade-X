import { register } from '../base/registerer.js';

const options = [
    {
        type: 'string',
        value: (option) =>
            option
                .setName('game-code')
                .setDescription('For game codes do /game-list.')
                .setRequired(true),
    },
    {
        type: 'user',
        value: (option) =>
            option
                .setName('guest-a')
                .setDescription('This user will have the permit to join.'),
    },
    {
        type: 'user',
        value: (option) =>
            option
                .setName('guest-b')
                .setDescription('This user will have the permit to join.'),
    },
    {
        type: 'user',
        value: (option) =>
            option
                .setName('guest-c')
                .setDescription('This user will have the permit to join.'),
    },
];

register('insert-game', 'Inserts a game to a new arcade room', options)