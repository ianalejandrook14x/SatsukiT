
import {
    getBotConfig,
    saveBotConfig,
    isMainBotOwner
} from '../lib/botconfig.js'

function getSenderCandidates(m, conn) {
    const candidates = [
        m?.sender,
        m?.key?.participant,
        m?.key?.participantAlt,
        m?.participantAlt
    ]

    if (m?.fromMe || m?.key?.fromMe) {
        candidates.push(conn?.user?.jid, conn?.user?.id)
    }

    return candidates.filter(Boolean)
}

export default {
    command: [
        'setprefix',
        'setprefijo',
        'prefijo',
        'prefix'
    ],

    onlyMainBot: true,

    async run(m, { conn, text = '' }) {
        const botConfig = getBotConfig()

        if (!isMainBotOwner(
            getSenderCandidates(m, conn),
            conn,
            botConfig
        )) return

        const emoji = String(botConfig?.emoji || '🍃')

        const currentPrefixes = Array.isArray(botConfig?.prefixes)
            ? botConfig.prefixes
            : []

        if (!String(text).trim()) {
            const current = currentPrefixes.length
                ? currentPrefixes.join(' | ')
                : 'SIN PREFIJO'

            return m.reply(
                `${emoji} ᴘʀᴇꜰɪᴊᴏ ᴀᴄᴛᴜᴀʟ: *${current}*`
            )
        }

        const newPrefix = String(text).trim()

        if (newPrefix.toLowerCase() === 'default') {
            const saved = await saveBotConfig({
                prefixes: ['#']
            })

            if (!saved) {
                return m.reply(
                    `${emoji} *ɴᴏ ꜱᴇ ᴘᴜᴅᴏ ɢᴜᴀʀᴅᴀʀ ᴇʟ ᴘʀᴇꜰɪᴊᴏ.*`
                )
            }

            return m.reply(
                `${emoji} ᴘʀᴇꜰɪᴊᴏ ʀᴇꜱᴛᴀᴜʀᴀᴅᴏ ᴀ: *#*`
            )
        }

        if (newPrefix.toLowerCase() === 'no') {
            const saved = await saveBotConfig({
                prefixes: []
            })

            if (!saved) {
                return m.reply(
                    `${emoji} *ɴᴏ ꜱᴇ ᴘᴜᴅᴏ ɢᴜᴀʀᴅᴀʀ ᴇʟ ᴘʀᴇꜰɪᴊᴏ.*`
                )
            }

            return m.reply(
                `${emoji} ᴘʀᴇꜰɪᴊᴏ ᴅᴇꜱᴀᴄᴛɪᴠᴀᴅᴏ.\n\nᴘᴀʀᴀ ʀᴇꜱᴛᴀʙʟᴇᴄᴇʀʟᴏ, ᴇᴅɪᴛᴀ ʙᴏᴛ_ᴄᴏɴꜰɪɢ.ᴊꜱ ʏ ᴄᴏʟᴏᴄᴀ *"prefixes": ["#"]*.`
            )
        }

        if (newPrefix.length > 3) {
            return m.reply(
                `${emoji} *ᴇʟ ᴘʀᴇꜰɪᴊᴏ ɴᴏ ᴘᴜᴇᴅᴇ ᴛᴇɴᴇʀ ᴍᴀ́s ᴅᴇ 3 ᴄᴀʀᴀᴄᴛᴇʀᴇs.*`
            )
        }

        if (/\s/.test(newPrefix)) {
            return m.reply(
                `${emoji} *ᴇʟ ᴘʀᴇꜰɪᴊᴏ ɴᴏ ᴘᴜᴇᴅᴇ ᴄᴏɴᴛᴇɴᴇʀ ᴇꜱᴘᴀᴄɪᴏꜱ.*`
            )
        }

        const saved = await saveBotConfig({
            prefixes: [newPrefix]
        })

        if (!saved) {
            return m.reply(
                `${emoji} *ɴᴏ ꜱᴇ ᴘᴜᴅᴏ ɢᴜᴀʀᴅᴀʀ ᴇʟ ᴘʀᴇꜰɪᴊᴏ.*`
            )
        }

        return m.reply(
            `${emoji} ᴘʀᴇꜰɪᴊᴏ ᴄᴀᴍʙɪᴀᴅᴏ ᴀ: *${newPrefix}*`
        )
    }
}
