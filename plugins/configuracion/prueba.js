export default {
    command: ['Satsuki'],
    noPrefix: true,

    async run(m, { botConfig }) {
        const emoji = botConfig?.emoji || '🍃'
        const name = botConfig?.name || 'SatsukiT'
        const owner = botConfig?.ownerName || 'TewIanIx'

        return m.reply(
            `${emoji} Hola, soy ${name}.\n` +
            `Propietario: ${owner}`
        )
    }
}
