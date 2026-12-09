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
        'setname',
        'setnamebot',
        'setbotname',
        'jadi-name'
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
        const newName = String(text || '').trim()

        if (!newName) {
            return m.reply(
                `${emoji} *ɪɴɢʀᴇꜱᴀ ᴇʟ ɴᴏᴍʙʀᴇ ᴘᴀʀᴀ ᴇʟ ʙᴏᴛ.*`
            )
        }

        if (newName.length > 20) {
            return m.reply(
                `${emoji} *ᴇʟ ɴᴏᴍʙʀᴇ ɴᴏ ᴘᴜᴇᴅᴇ ᴛᴇɴᴇʀ ᴍᴀ́s ᴅᴇ 20 ᴄᴀʀᴀᴄᴛᴇʀᴇs.*`
            )
        }

        const saved = await saveBotConfig({
            name: newName
        })

        if (!saved) {
            return m.reply(
                `${emoji} *ɴᴏ ꜱᴇ ᴘᴜᴅᴏ ɢᴜᴀʀᴅᴀʀ ᴇʟ ɴᴏᴍʙʀᴇ.*`
            )
        }

        return m.reply(
            `${emoji} ɴᴏᴍʙʀᴇ ᴄᴀᴍʙɪᴀᴅᴏ ᴀ: *${newName}*`
        )
    }
}
