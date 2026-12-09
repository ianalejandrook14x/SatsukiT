import sharp from 'sharp'
import { prepareWAMessageMedia } from '@itsliaaa/baileys'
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
        candidates.push(
            conn?.user?.jid,
            conn?.user?.id
        )
    }

    return candidates.filter(Boolean)
}

export default {
    command: ['self'],
    onlyMainBot: true,

    async run(m, { conn, args, usedPrefix }) {
        try {
            const botConfig = getBotConfig()

            const senderCandidates =
                getSenderCandidates(m, conn)

            const authorized =
                isMainBotOwner(
                    senderCandidates,
                    conn,
                    botConfig
                )

            console.log('[SELF] Verificación:', {
                fromMe: Boolean(m.fromMe || m.key?.fromMe),
                senderCandidates,
                session: conn?.user?.id || conn?.user?.jid,
                authorized
            })

            if (!authorized) return

            const botEmoji =
                typeof botConfig?.emoji === 'string' &&
                botConfig.emoji.trim()
                    ? botConfig.emoji.trim()
                    : '🍃'

            const currentSelf =
                botConfig?.self === 'on'
                    ? 'on'
                    : 'off'

            const option =
                args?.[0]?.toLowerCase()

            if (!option) {
                const selfText =
                    `ᥱᥣ modo sᥱᥣf ᥱs ρᥲrᥲ ᥲᥴtιvᥲr o dᥱsᥲᥴtιvᥲr ᥱᥣ modo ρrιvᥲdo dᥱᥣ bot ρrιᥒᥴιρᥲᥣ, ᥱstᥲbᥣᥱᥴᥱrᥣo ᥴomo ρúbᥣιᥴo o ρrιvᥲdo. ${botEmoji}

ᥱstᥲdo ᥲᥴtυᥲᥣ: *${currentSelf.toUpperCase()}* ${botEmoji}

${usedPrefix}self on
${usedPrefix}self off`
                        .trim()

                const previewUrl =
                    'https://tewianix.org'

                const previewImage =
                    botConfig?.mediaUrl ||
                    'https://files.catbox.moe/xoa05c.png'

                try {
                    const imageResponse =
                        await fetch(previewImage)

                    if (!imageResponse.ok) {
                        throw new Error('No se pudo obtener la imagen')
                    }

                    const originalBuffer =
                        Buffer.from(
                            await imageResponse.arrayBuffer()
                        )

                    const thumbnailBuffer =
                        await sharp(originalBuffer)
                            .resize(1280, 720, {
                                fit: 'cover',
                                position: 'center'
                            })
                            .jpeg({
                                quality: 90
                            })
                            .toBuffer()

                    const { imageMessage } =
                        await prepareWAMessageMedia(
                            {
                                image: thumbnailBuffer
                            },
                            {
                                upload: conn.waUploadToServer,
                                mediaTypeOverride: 'thumbnail-link'
                            }
                        )

                    if (imageMessage) {
                        imageMessage.width = 1280
                        imageMessage.height = 720
                    }

                    const linkPreview = {
                        'canonical-url': previewUrl,
                        'matched-text': previewUrl,
                        title: 'ꜱᴇʟꜰ ᴍᴏᴅᴏ',
                        description: `ᴇꜱᴛᴀᴅᴏ: ${currentSelf.toUpperCase()}`,
                        previewType: 0,
                        jpegThumbnail: thumbnailBuffer,
                        highQualityThumbnail: imageMessage,
                        linkPreviewMetadata: {
                            linkMediaDuration: 0,
                            socialMediaPostType: 4
                        }
                    }

                    return await conn.sendMessage(
                        m.chat,
                        {
                            text: `${previewUrl}\n\n${selfText}`,
                            linkPreview
                        },
                        {
                            quoted: m
                        }
                    )
                } catch (error) {
                    console.error('[SELF] Error en vista previa:', error)
                    return m.reply(selfText)
                }
            }

            if (option === 'on') {
                if (currentSelf === 'on') {
                    return m.reply(
                        '*modo sᥱᥣf yᥲ ᥱstᥲ ᥲᥴtιvᥲdo*'
                    )
                }

                const saved = await saveBotConfig({
                    self: 'on'
                })

                if (!saved) {
                    return m.reply('No se pudo guardar la configuración.')
                }

                return m.reply(
                    `*modo sᥱᥣf ᥲᥴtιvᥲdo*\n\nsᥱ ᥱstᥲbᥣᥱᥴιo ᥱᥣ modo ρrιvᥲdo. ${botEmoji}`
                )
            }

            if (option === 'off') {
                if (currentSelf === 'off') {
                    return m.reply(
                        '*modo sᥱᥣf yᥲ ᥱstᥲ dᥱsᥲᥴtιvᥲdo*'
                    )
                }

                const saved = await saveBotConfig({
                    self: 'off'
                })

                if (!saved) {
                    return m.reply('No se pudo guardar la configuración.')
                }

                return m.reply(
                    `*modo sᥱᥣf dᥱsᥲᥴtιvᥲdo*\n\nᥱᥣ bot sᥱ ᥱstᥲbᥣᥱᥴιo ᥱᥒ modo ρúbᥣιᥴo. ${botEmoji}`
                )
            }

            return m.reply(
                `*oρᥴιoᥒᥱs dιsρoᥒιbᥣᥱs*\n\n${usedPrefix}self on\n${usedPrefix}self off`
            )
        } catch (error) {
            console.error('[SELF] Error ejecutando plugin:', error)
            return m.reply('Ocurrió un error al ejecutar el comando self.')
        }
    }
}
