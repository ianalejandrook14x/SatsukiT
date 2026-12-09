import {
    downloadContentFromMessage
} from '@itsliaaa/baileys'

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

function getQuotedImage(m) {
    const quoted = m?.quoted
    if (!quoted) return null

    const message = quoted?.message || quoted

    return message?.imageMessage || null
}

function getMimeType(media) {
    return media?.mimetype || media?.mimeType || 'image/jpeg'
}

function getExtension(mimetype) {
    const type = String(mimetype).toLowerCase().split(';')[0].trim()

    if (type === 'image/png') return 'png'
    if (type === 'image/webp') return 'webp'
    if (type === 'image/gif') return 'gif'
    if (type === 'image/bmp') return 'bmp'

    return 'jpg'
}

async function downloadWhatsAppImage(imageMessage) {
    const stream = await downloadContentFromMessage(imageMessage, 'image')
    const chunks = []

    for await (const chunk of stream) {
        chunks.push(Buffer.from(chunk))
    }

    return Buffer.concat(chunks)
}

async function downloadImageFromUrl(url) {
    let parsedUrl

    try {
        parsedUrl = new URL(url)
    } catch {
        throw new Error('La URL proporcionada no es válida.')
    }

    if (!['http:', 'https:'].includes(parsedUrl.protocol)) {
        throw new Error('La URL debe utilizar HTTP o HTTPS.')
    }

    const response = await fetch(parsedUrl.toString())

    if (!response.ok) {
        throw new Error(`No se pudo descargar la imagen. HTTP ${response.status}.`)
    }

    const contentType = String(
        response.headers.get('content-type') || ''
    ).toLowerCase().split(';')[0].trim()

    if (!contentType.startsWith('image/')) {
        throw new Error('La URL proporcionada no contiene una imagen.')
    }

    const buffer = Buffer.from(await response.arrayBuffer())

    if (!buffer.length) {
        throw new Error('La imagen descargada está vacía.')
    }

    return {
        buffer,
        mimetype: contentType
    }
}

async function uploadToCatbox(buffer, mimetype) {
    const extension = getExtension(mimetype)
    const form = new FormData()

    form.append('reqtype', 'fileupload')

    form.append(
        'fileToUpload',
        new Blob([buffer], {
            type: mimetype || 'image/jpeg'
        }),
        `banner.${extension}`
    )

    const response = await fetch(
        'https://catbox.moe/user/api.php',
        {
            method: 'POST',
            body: form
        }
    )

    const result = String(await response.text()).trim()

    if (!response.ok) {
        throw new Error(`Catbox HTTP ${response.status}: ${result}`)
    }

    if (!/^https?:\/\/files\.catbox\.moe\//i.test(result)) {
        throw new Error(`Respuesta inválida de Catbox: ${result}`)
    }

    return result
}

export default {
    command: [
        'setbanner',
        'setimage',
        'banner'
    ],

    onlyMainBot: true,

    async run(m, { conn, args }) {
        const botConfig = getBotConfig()

        const authorized = isMainBotOwner(
            getSenderCandidates(m, conn),
            conn,
            botConfig
        )

        if (!authorized) return

        const url = Array.isArray(args)
            ? args.join(' ').trim()
            : ''

        const quotedImage = getQuotedImage(m)

        if (!url && !quotedImage) {
            return m.reply(
                '*Responde a una imagen o proporciona una URL de imagen.*'
            )
        }

        try {
            let imageBuffer
            let mimetype

            if (quotedImage) {
                imageBuffer = await downloadWhatsAppImage(quotedImage)
                mimetype = getMimeType(quotedImage)
            } else {
                const downloaded = await downloadImageFromUrl(url)

                imageBuffer = downloaded.buffer
                mimetype = downloaded.mimetype
            }

            if (!imageBuffer?.length) {
                throw new Error('No se pudo obtener la imagen.')
            }

            const catboxUrl = await uploadToCatbox(
                imageBuffer,
                mimetype
            )

            const saved = await saveBotConfig({
                mediaUrl: catboxUrl,
                mediaType: 'image'
            })

            if (!saved) {
                return m.reply('*No se pudo guardar la nueva imagen.*')
            }

            return m.reply(
                '*La imagen del bot principal fue actualizada correctamente.*'
            )
        } catch (error) {
            console.error('[SETBANNER] Error:', error)

            return m.reply(
                '*No se pudo actualizar la imagen.*'
            )
        }
    }
}
