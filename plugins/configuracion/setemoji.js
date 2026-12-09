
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
        'setemoji',
        'setemote',
        'emoji'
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

        if (!String(text).trim()) {
            return m.reply(
                `${emoji} ᴇᴍᴏᴊɪ ᴀᴄᴛᴜᴀʟ: ${emoji}`
            )
        }

        const newEmoji = String(text).trim()

        if (newEmoji.length > 10) {
            return m.reply(
                `${emoji} *ᴜsᴀ ᴜɴ ᴇᴍᴏᴊɪ ᴠᴀ́ʟɪᴅᴏ.*`
            )
        }

        const saved = await saveBotConfig({
            emoji: newEmoji
        })

        if (!saved) {
            return m.reply(
                `${emoji} *ɴᴏ ꜱᴇ ᴘᴜᴅᴏ ɢᴜᴀʀᴅᴀʀ ᴇʟ ᴇᴍᴏᴊɪ.*`
            )
        }

        return m.reply(
            `${emoji} ᴇᴍᴏᴊɪ ᴄᴀᴍʙɪᴀᴅᴏ ᴀ: ${newEmoji}`
        )
    }
}
