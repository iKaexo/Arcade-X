import { register } from '../base/registerer.js';

var options = [{
    type: 'integer',
    value: (option) =>
        option
            .setName('amount')
            .setDescription('For yourself!')
            .setRequired(true),
}]

register('create-coins', 'Create coins for yourself', options)