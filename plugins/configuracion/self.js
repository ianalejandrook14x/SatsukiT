import {
    getBotConfig,
    saveBotConfig,
    isMainBotOwner
} from '../../lib/botconfig.js'

export default {
    command: ['self'],
    onlyMainBot: true,

    async run(m, { args, usedPrefix, botConfig }) {
        if (!isMainBotOwner([
            m.sender,
            m.key?.participant,
            m.key?.participantAlt,
            m.participantAlt,
            m.key?.remoteJid
        ])) {
            return
        }

        const current = botConfig || getBotConfig()
        const option = String(args?.[0] || '').toLowerCase()

        const emoji = current.emoji || '🍃'
        const name = current.name || 'SatsukiT'

        if (!option) {
            const status = current.self === 'on'
                ? 'Privado'
                : 'Público'

            return m.reply(
                `${emoji} *${name} — Configuración SELF*\n\n` +
                `Estado actual: ${status}\n\n` +
                ` *Activar modo privado:*\n` +
                `${usedPrefix}self on\n\n` +
                ` *Activar modo público:*\n` +
                `${usedPrefix}self off`
            )
        }

        if (option === 'on') {
            if (current.self === 'on') {
                return m.reply(
                    `${emoji} El modo privado ya está activado.`
                )
            }

            const saved = saveBotConfig({ self: 'on' })

            if (!saved) {
                return m.reply('No se pudo guardar la configuración.')
            }

            return m.reply(
                `${emoji} *SELF ON*\n\n` +
                ` Se establecio el modo privado`
            )
        }

        if (option === 'off') {
            if (current.self === 'off') {
                return m.reply(
                    `${emoji} El modo público ya está activado.`
                )
            }

            const saved = saveBotConfig({ self: 'off' })

            if (!saved) {
                return m.reply('No se pudo guardar la configuración.')
            }

            return m.reply(
                `${emoji} *SELF OFF*\n\n` +
                ` Se establecio modo publico`
            )
        }

        return m.reply(
            `Opción incorrecta\n` +
            `Usa:\n\n` +
            `${usedPrefix}self on\n` +
            `${usedPrefix}self off`
        )
    }
}
