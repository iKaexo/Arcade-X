import { register } from '../base/registerer.js';

const options = [
    {
        type: 'user',
        value: (option) =>
            option
                .setName('recipient')
                .setDescription('The user you will donate to.')
                .setRequired(true),
    },
    {
        type: 'integer',
        value: (option) =>
            option
                .setName('amount')
                .setDescription('Ammount of coins to donate.')
                .setRequired(true),
    },
];

register('donate-coins', 'How considerated!', options)