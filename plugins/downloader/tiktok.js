import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

const exec = promisify(execFile)
const YTDLP = '/root/.local/bin/yt-dlp'

async function runYtDlp(args) {
    try {
        const { stdout } = await exec(YTDLP, args, {
            maxBuffer: 30 * 1024 * 1024,
            timeout: 300000,
            windowsHide: true
        })

        return stdout
    } catch (error) {
        const detail = error.stderr?.toString().trim()
        throw new Error(
            detail || error.message || 'Error ejecutando yt-dlp'
        )
    }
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

export default {
    command: ['tiktok', 'tt', 'Tiktok', 'tik'],
    noPrefix: true,

    async run(m, { conn, args }) {
        if (!args || args.length === 0) {
            return m.reply(
                '*Downloader | Tiktok*\n\n' +
                '*Uso:*\n' +
                '*#tiktok https://vt.tiktok.com/xxxxx*\n' +
                '*#tiktok https://vt.tiktok.com/xxxxx --hd* | Calidad HD'
            )
        }

        const hd = args.some(a => a.toLowerCase() === '--hd')

        const url = args
            .filter(a => a.toLowerCase() !== '--hd')
            .join(' ')
            .trim()

        if (!url) {
            return m.reply(
                '*Uso correcto:*\n\n' +
                '> *#tiktok https://vt.tiktok.com/xxxxx --hd*'
            )
        }

        let parsed

        try {
            parsed = new URL(url)
        } catch {
            return m.reply('Ingresa un enlace válido de TikTok.')
        }

        const hostname = parsed.hostname.toLowerCase()

        if (
            hostname !== 'tiktok.com' &&
            !hostname.endsWith('.tiktok.com')
        ) {
            return m.reply('Ingresa un enlace válido de TikTok.')
        }

        let tempDir

        try {
            if (typeof m.react === 'function') {
                await m.react('🕗')
            }

            tempDir = await fs.mkdtemp(
                path.join(os.tmpdir(), 'satsuki-tiktok-')
            )

            // Obtener metadatos
            const metadataOutput = await runYtDlp([
                '--ignore-config',
                '--no-warnings',
                '--no-playlist',
                '--skip-download',
                '--dump-single-json',
                url
            ])

            const data = JSON.parse(metadataOutput)

            if (!data || !data.id) {
                throw new Error('No se pudo obtener información del video.')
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
                throw new Error('No se pudo generar el archivo MP4.')
            }

            const videoPath = path.join(tempDir, videoFile)
            const stats = await fs.stat(videoPath)

            if (!stats.size) {
                throw new Error('El video descargado está vacío.')
            }

            // Información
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

            const caption = ` ✦ ━━━━━━━━━ ᴛɪᴋᴛᴏᴋ ━━━━━━━━━ ✦

✦ ━━ ᴛɪᴛᴜʟᴏ: ${title}
✦ ━━ ᴄʀᴇᴀᴅᴏʀ: ${author}
✦ ━━ ᴜꜱᴇʀɴᴀᴍᴇ: ${username}
✦ ━━ ɪᴅ: ${id}
✦ ━━ ᴅᴜʀᴀᴄɪóɴ: ${duration}
✦ ━━ ᴘᴇꜱᴏ: ${size} MB
✦ ━━ ᴄᴀʟɪᴅᴀᴅ: ${hd ? 'HD' : 'Normal'}
✦ ━━ ᴠɪꜱᴛᴀꜱ: ${views}
✦ ━━ ʟɪᴋᴇꜱ: ${likes}
✦ ━━ ᴄᴏᴍᴇɴᴛᴀʀɪᴏꜱ: ${comments}
✦ ━━ ᴄᴏᴍᴘᴀʀᴛɪᴅᴏꜱ: ${shares}

✦ ━━━━━━━━━ ᴀᴜᴅɪᴏ ━━━━━━━━━ ✦

✦ ━━ ᴍᴜꜱɪᴄᴀ: ${music}
✦ ━━ ᴀᴜᴛᴏʀ: ${musicAuthor}`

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
