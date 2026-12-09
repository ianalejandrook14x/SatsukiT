import fs from 'fs'
import path from 'path'
import { pathToFileURL } from 'url'
import sharp from 'sharp'
import { prepareWAMessageMedia } from '@itsliaaa/baileys'
import { getBotConfig } from '../../lib/botconfig.js'

function getCategoryIcon(category) {
    const icons = {
        general: ''
    }

    return (
        icons[String(category).toLowerCase()] ||
        '〆'
    )
}

function getAllPluginFiles(directory) {
    let files = []

    if (!fs.existsSync(directory)) {
        return files
    }

    for (const item of fs.readdirSync(directory)) {
        const fullPath = path.join(directory, item)
        const stats = fs.statSync(fullPath)

        if (stats.isDirectory()) {
            files = files.concat(getAllPluginFiles(fullPath))
        } else if (item.endsWith('.js')) {
            files.push(fullPath)
        }
    }

    return files
}

export default {
    command: [
        'menu',
        'menú',
        'help',
        'inicio',
        'ayuda'
    ],

    async run(m, { conn }) {
        const nombre = m.pushName || 'Usuario'
        const botConfig = getBotConfig()

        const botName = botConfig?.name || 'SatsukiT'
        const ownerName = botConfig?.ownerName || 'tᥱwιᥲᥒιx'
        const mediaUrl = botConfig?.mediaUrl || 'https://files.catbox.moe/fhnqaa.jpg'

        const botEmoji =
            typeof botConfig?.emoji === 'string' && botConfig.emoji.trim()
                ? botConfig.emoji.trim()
                : '🍃'

        const botPrefixes = Array.isArray(botConfig?.prefixes)
            ? botConfig.prefixes.filter(
                prefix => typeof prefix === 'string' && prefix.length > 0
            )
            : []

        const botPrefix = botPrefixes[0] || ''

        const prefixDisplay = botPrefixes.length > 0
            ? botPrefixes.join(' | ')
            : 'sιᥒ ρrᥱfιx'

        const previewTitle = botName
        const previewBody = `for ${ownerName}`
        const previewUrl = 'https://tewianix.org'

        const excludedCommands = [
            'imagen',
            'imagenes',
            'imágenes',
            'image',
            'images',
            'img',
            'buscarimagen',
            'buscarimagenes',
            'buscarimágenes',
            'googleimagen',
            'googleimagenes',
            'googleimages',
            'pinterest',
            'pin',
            'pixiv',
            'unsplash',
            'wallpaper'
        ]

        const pluginsDir = path.join(
            process.cwd(),
            'plugins'
        )

        const categories = {}
        const pluginFiles = getAllPluginFiles(pluginsDir)

        for (const filePath of pluginFiles) {
            try {
                const relativePath = path.relative(
                    pluginsDir,
                    filePath
                )

                const folder = relativePath.includes(path.sep)
                    ? relativePath.split(path.sep)[0]
                    : 'general'

                const pluginModule = await import(
                    `${pathToFileURL(filePath).href}?menu=${Date.now()}`
                )

                const plugin =
                    pluginModule.default ||
                    pluginModule

                if (!plugin || !plugin.command) {
                    continue
                }

                const mainCmd = Array.isArray(plugin.command)
                    ? plugin.command[0]
                    : plugin.command

                if (!mainCmd) {
                    continue
                }

                const commandName = String(mainCmd).toLowerCase()

                const isExcluded = excludedCommands.some(
                    excluded =>
                        commandName === excluded ||
                        commandName.includes(excluded)
                )

                if (isExcluded) {
                    continue
                }

                if (!categories[folder]) {
                    categories[folder] = []
                }

                if (!categories[folder].includes(mainCmd)) {
                    categories[folder].push(mainCmd)
                }

            } catch (e) {
                console.error(
                    `Error al cargar el plugin ${filePath} para el menú:`,
                    e
                )
            }
        }

        let menuText =
            `hoᥣᥲ, *\`${nombre}\`* ${botEmoji}\n\n` +
            `ᥱstᥱ ᥱs ᥱᥣ mᥱᥒυ dᥱᥣ bot ρrιᥒᥴιρᥲᥣ.\n` +
            `dᥱsᥴᥲrgᥲs, bυsᥴᥲdor, jυᥱgos.\n\n` +
            `ᥒotᥲ: sι oᥣvιdᥲstᥱ ᥱᥣ ρrᥱfιjo ᥱjᥱᥴυtᥲ *[ stᥲt }*\n\n` +
            `ɴᴏᴍʙʀᴇ: *${botName}*\n` +
            `ᴘʀᴇꜰɪᴊᴏ: ${prefixDisplay}\n` +
            `ᴇᴍᴏᴊɪ: ${botEmoji}\n\n`

        for (const [category, commands] of Object.entries(categories)) {
            if (commands.length === 0) {
                continue
            }

            const icon = getCategoryIcon(category)
            const catName = category.toUpperCase()

            menuText +=
                `> ${icon} | *${catName}* \`೯\`\n\n`

            for (const cmd of commands) {
                menuText +=
                    `> *\`${botPrefix}${cmd}\`*\n`
            }

            menuText +=
                `\n*ʚꕁꕁꕁ━━ ❀ ━━ꕁꕁꕁɞ*\n\n`
        }

        let linkPreview

        try {
            const imageResponse = await fetch(mediaUrl)

            if (!imageResponse.ok) {
                throw new Error(`HTTP ${imageResponse.status}`)
            }

            const originalBuffer = Buffer.from(
                await imageResponse.arrayBuffer()
            )

            const thumbnailBuffer = await sharp(originalBuffer)
                .resize(
                    1280,
                    720,
                    {
                        fit: 'cover',
                        position: 'center'
                    }
                )
                .jpeg({
                    quality: 90
                })
                .toBuffer()

            const { imageMessage } = await prepareWAMessageMedia(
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

            linkPreview = {
                'canonical-url': previewUrl,
                'matched-text': previewUrl,
                title: previewTitle,
                description: previewBody,
                previewType: 0,
                jpegThumbnail: thumbnailBuffer,
                highQualityThumbnail: imageMessage,
                linkPreviewMetadata: {
                    linkMediaDuration: 0,
                    socialMediaPostType: 4
                }
            }

        } catch (e) {
            console.error(
                'Error al generar la vista previa:',
                e
            )
        }

        await conn.sendMessage(
            m.chat,
            {
                text: `${previewUrl}\n\n${menuText}`,
                linkPreview
            },
            {
                quoted: m
            }
        )
    }
}
