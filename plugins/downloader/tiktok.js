import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import sharp from 'sharp'
import { prepareWAMessageMedia } from '@itsliaaa/baileys'
import { getBotConfig } from '../../lib/botconfig.js'

const exec = promisify(execFile)
const YTDLP = '/root/.local/bin/yt-dlp';
const GALLERY_DL = '/root/.local/bin/gallery-dl';

async function runCommand(binary, args, timeout = 300000) {
    try {
        const { stdout } = await exec(binary, args, {
            maxBuffer: 50 * 1024 * 1024,
            timeout,
            windowsHide: true
        })

        return stdout
    } catch (error) {
        throw new Error(
            error.stderr?.toString().trim() ||
            error.message ||
            `Error ejecutando ${binary}`
        )
    }
}

async function runYtDlp(args) {
    return runCommand(YTDLP, args)
}

async function runGalleryDl(args) {
    return runCommand(GALLERY_DL, args, 600000)
}

function formatNumber(value) {
    if (value === undefined || value === null) return 'Desconocido'
    return Number(value).toLocaleString('es-ES')
}

function formatDuration(seconds) {
    if (!seconds) return 'Desconocida'

    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)

    return h > 0
        ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
        : `${m}:${String(s).padStart(2, '0')}`
}

function getPrefix(config, m) {
    if (m.prefix) return m.prefix

    const prefixes = Array.isArray(config.prefixes)
        ? config.prefixes
        : ['#']

    return prefixes[0] || '#'
}

async function sendUsage(m, conn, config, prefix, customText) {
    const emoji = config.emoji || '🍃'
    const previewUrl = 'https://tiktok.com'
    const previewImage = config.mediaUrl

    const text = `━━━━━━ ᴛɪᴋᴛᴏᴋ ━━━━━━

*Descarga imagenes y videos de*
> *${previewUrl}*

*Existe una opción para calidad HD para los vídeos.* ${emoji}

${customText}`

    try {
        if (!previewImage) {
            throw new Error('No se encontró imagen en la configuración.')
        }

        const response = await fetch(previewImage)

        if (!response.ok) {
            throw new Error('No se pudo obtener la imagen de vista previa.')
        }

        const imageBuffer = Buffer.from(await response.arrayBuffer())

        const thumbnailBuffer = await sharp(imageBuffer)
            .resize(1280, 720, {
                fit: 'cover',
                position: 'center'
            })
            .jpeg({ quality: 90 })
            .toBuffer()

        const media = await prepareWAMessageMedia(
            { image: thumbnailBuffer },
            {
                upload: conn.waUploadToServer,
                mediaTypeOverride: 'thumbnail-link'
            }
        )

        const imageMessage = media.imageMessage

        imageMessage.width = 1280
        imageMessage.height = 720

        const linkPreview = {
            'canonical-url': previewUrl,
            'matched-text': previewUrl,
            title: config.name || 'SatsukiT',
            description: 'ᴅᴏᴡɴʟᴏᴀᴅᴇʀ | ᴛɪᴋᴛᴏᴋ',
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
                text,
                linkPreview
            },
            { quoted: m }
        )
    } catch (error) {
        console.error('[SAT PREVIEW]', error)

        return conn.sendMessage(
            m.chat,
            { text },
            { quoted: m }
        )
    }
}

async function getFilesRecursive(directory) {
    const result = []
    const entries = await fs.readdir(directory, {
        withFileTypes: true
    })

    for (const entry of entries) {
        const fullPath = path.join(directory, entry.name)

        if (entry.isDirectory()) {
            result.push(...await getFilesRecursive(fullPath))
        } else if (entry.isFile()) {
            result.push(fullPath)
        }
    }

    return result
}

async function downloadTikTokPhotos(url, tempDir) {
    await runGalleryDl([
        '--no-mtime',
        '-D', tempDir,
        url
    ])

    const files = await getFilesRecursive(tempDir)

    const imageExtensions = [
        '.jpg',
        '.jpeg',
        '.png',
        '.webp',
        '.avif'
    ]

    const images = files.filter(file =>
        imageExtensions.includes(path.extname(file).toLowerCase())
    )

    return images.sort((a, b) =>
        a.localeCompare(b, undefined, {
            numeric: true,
            sensitivity: 'base'
        })
    )
}

async function sendPhotoAlbum(conn, chat, images, quoted, caption) {
    const albumLimit = 10

    for (let i = 0; i < images.length; i += albumLimit) {
        const group = images.slice(i, i + albumLimit)

        const album = await Promise.all(
            group.map(async (file, index) => {
                const buffer = await fs.readFile(file)

                return {
                    image: buffer,
                    ...(i === 0 && index === 0
                        ? { caption }
                        : {})
                }
            })
        )

        await conn.sendMessage(
            chat,
            { album },
            { quoted }
        )
    }
}

function hasVideoFormat(data) {
    return Array.isArray(data?.formats) &&
        data.formats.some(format =>
            format.vcodec &&
            format.vcodec !== 'none' &&
            Number(format.width) > 0 &&
            Number(format.height) > 0
        )
}

export default {
    command: ['tiktok', 'tt', 'tik'],
    noPrefix: false,

    async run(m, { conn, args }) {
        const config = getBotConfig()
        const emoji = config.emoji || '🍃'
        const prefix = getPrefix(config, m)

        if (!args || args.length === 0) {
            return sendUsage(
                m,
                conn,
                config,
                prefix,
                `${emoji} *${prefix}tiktok https://tiktok.com/xxxx*
${emoji} *${prefix}tiktok https://tiktok.com/xxxx --hd*`
            )
        }

        const hd = args.some(a => a.toLowerCase() === '--hd')

        const url = args
            .filter(a => a.toLowerCase() !== '--hd')
            .join(' ')
            .trim()

        if (!url) {
            return sendUsage(
                m,
                conn,
                config,
                prefix,
                `*Uso correcto:*

${emoji} *${prefix}tiktok https://tiktok.com/xxxx --hd*`
            )
        }

        let parsed

        try {
            parsed = new URL(url)
        } catch {
            return m.reply('*Ingresa un enlace válido de TikTok.*')
        }

        const hostname = parsed.hostname.toLowerCase()

        if (
            hostname !== 'tiktok.com' &&
            !hostname.endsWith('.tiktok.com')
        ) {
            return m.reply('*Ingresa un enlace válido de TikTok.*')
        }

        let tempDir

        try {
            if (typeof m.react === 'function') {
                await m.react('🕗')
            }

            tempDir = await fs.mkdtemp(
                path.join(os.tmpdir(), 'satsuki-tiktok-')
            )

            let data = null
            let metadataError = null

            try {
                const metadataOutput = await runYtDlp([
                    '--ignore-config',
                    '--no-warnings',
                    '--no-playlist',
                    '--skip-download',
                    '--dump-single-json',
                    url
                ])

                data = JSON.parse(metadataOutput)
            } catch (error) {
                metadataError = error
            }

            if (!data || !hasVideoFormat(data)) {
                let images = []

                try {
                    images = await downloadTikTokPhotos(url, tempDir)
                } catch (error) {
                    console.error('[SAT PHOTOS]', error)
                }

                if (images.length > 0) {
                    const caption = `${emoji} ━━━━ ᴛɪᴋᴛᴏᴋ ━━━━ ${emoji}

${emoji} ━━ ᴛɪᴘᴏ: ɪᴍᴀɢᴇɴ
${emoji} ━━ ɪᴍáɢᴇɴᴇꜱ: ${images.length}`

                    await sendPhotoAlbum(
                        conn,
                        m.chat,
                        images,
                        m,
                        caption
                    )

                    if (typeof m.react === 'function') {
                        await m.react('✅')
                    }

                    return
                }

                if (metadataError) {
                    throw new Error(
                        `*No se pudo obtener el contenido de TikTok.* ${metadataError.message}`
                    )
                }

                throw new Error(
                    '*No se encontraron imágenes ni un formato de vídeo descargable en esta publicación*'
                )
            }

            const format = hd
                ? 'bv*+ba/b'
                : 'b/bv*+ba'

            await runYtDlp([
                '--ignore-config',
                '--no-warnings',
                '--no-playlist',
                '-f', format,
                '-S', 'res,fps,vcodec,acodec',
                '--merge-output-format', 'mp4',
                '--remux-video', 'mp4',
                '-o', path.join(tempDir, '%(id)s.%(ext)s'),
                url
            ])

            const files = await fs.readdir(tempDir)

            const videoFile = files.find(file =>
                file.toLowerCase().endsWith('.mp4')
            )

            if (!videoFile) {
                throw new Error('*No se pudo generar el archivo MP4*')
            }

            const videoPath = path.join(tempDir, videoFile)
            const stats = await fs.stat(videoPath)

            if (!stats.size) {
                throw new Error('*El vídeo descargado está vacío*')
            }

            const title = data.title || 'Sin título'
            const author = data.uploader || data.channel || 'Desconocido'
            const username = data.uploader_id || data.channel_id || 'Desconocido'
            const id = data.id || 'Desconocido'
            const duration = formatDuration(data.duration)
            const views = formatNumber(data.view_count)
            const likes = formatNumber(data.like_count)
            const comments = formatNumber(data.comment_count)
            const shares = formatNumber(data.repost_count)
            const music = data.track || 'Sin información'
            const musicAuthor = data.artist || 'Desconocido'
            const size = (stats.size / (1024 * 1024)).toFixed(2)

            const caption = `${emoji} ━━━━━━ ᴛɪᴋᴛᴏᴋ ━━━━━━

${emoji} ━━ ᴛɪᴛᴜʟᴏ: ${title}
${emoji} ━━ ᴄʀᴇᴀᴅᴏʀ: ${author}
${emoji} ━━ ᴜꜱᴇʀɴᴀᴍᴇ: ${username}
${emoji} ━━ ɪᴅ: ${id}
${emoji} ━━ ᴅᴜʀᴀᴄɪóɴ: ${duration}
${emoji} ━━ ᴘᴇꜱᴏ: ${size} MB
${emoji} ━━ ᴄᴀʟɪᴅᴀᴅ: ${hd ? 'HD' : 'Normal'}
${emoji} ━━ ᴠɪꜱᴛᴀꜱ: ${views}
${emoji} ━━ ʟɪᴋᴇꜱ: ${likes}
${emoji} ━━ ᴄᴏᴍᴇɴᴛᴀʀɪᴏꜱ: ${comments}
${emoji} ━━ ᴄᴏᴍᴘᴀʀᴛɪᴅᴏꜱ: ${shares}

${emoji} ━━━━━━ ᴀᴜᴅɪᴏ ━━━━━━

${emoji} ━━ ᴍᴜꜱɪᴄᴀ: ${music}
${emoji} ━━ ᴀᴜᴛᴏʀ: ${musicAuthor}`

            const videoBuffer = await fs.readFile(videoPath)

            await conn.sendMessage(
                m.chat,
                {
                    video: videoBuffer,
                    mimetype: 'video/mp4',
                    fileName: hd ? 'tiktok-hd.mp4' : 'tiktok.mp4',
                    caption,
                    ptv: false
                },
                { quoted: m }
            )

            if (typeof m.react === 'function') {
                await m.react('✅')
            }

        } catch (error) {
            console.error('[SATSUKI TIKTOK]', error)

            if (typeof m.react === 'function') {
                await m.react('❌')
            }

            return m.reply(
                `*Ocurrió un error al descargar TikTok*\n\n${error?.message || 'Error desconocido'}`
            )

        } finally {
            if (tempDir) {
                await fs.rm(tempDir, {
                    recursive: true,
                    force: true
                }).catch(() => {})
            }
        }
    }
}
