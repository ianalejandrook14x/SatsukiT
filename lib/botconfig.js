
import fs from 'fs'
import path from 'path'
import config from '../config.js'

const DB_PATH = './database/bot_config.json'

const DEFAULT_CONFIG = {
    name: 'SatsukiT',
    ownerName: 'TewIanIx',
    mediaUrl: 'https://files.catbox.moe/rdn7sk.jpg',
    mediaType: 'image',
    prefix: '#',
    emoji: '🍃',
    self: 'off'
}

function ensureDatabase() {
    const dir = path.dirname(DB_PATH)

    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
    }

    if (!fs.existsSync(DB_PATH)) {
        fs.writeFileSync(
            DB_PATH,
            JSON.stringify(DEFAULT_CONFIG, null, 2)
        )
    }
}

export function getBotConfig() {
    try {
        ensureDatabase()

        const data = JSON.parse(
            fs.readFileSync(DB_PATH, 'utf8')
        )

        return {
            ...DEFAULT_CONFIG,
            ...data,
            self: data.self === 'on' ? 'on' : 'off'
        }
    } catch (error) {
        console.error('[BOT CONFIG] Error:', error)
        return { ...DEFAULT_CONFIG }
    }
}

export function saveBotConfig(newConfig = {}) {
    try {
        const current = getBotConfig()

        const updated = {
            ...current,
            ...newConfig,
            self: (newConfig.self ?? current.self) === 'on'
                ? 'on'
                : 'off',
            updatedAt: new Date().toISOString()
        }

        fs.writeFileSync(
            DB_PATH,
            JSON.stringify(updated, null, 2)
        )

        return true
    } catch (error) {
        console.error('[BOT CONFIG] Error guardando:', error)
        return false
    }
}

export function decodeIdentifier(target) {
    if (!target) return ''

    return String(target)
        .split('@')[0]
        .split(':')[0]
        .replace(/[^0-9]/g, '')
}

export function isMainBotOwner(sender) {
    const number = decodeIdentifier(sender)
    if (!number) return false

    const owners = Array.isArray(config?.owners)
        ? config.owners
        : []

    return owners.some(owner => {
        const value = Array.isArray(owner)
            ? owner[0]
            : owner

        return decodeIdentifier(value) === number
    })
}

export default {
    getBotConfig,
    saveBotConfig,
    isMainBotOwner,
    decodeIdentifier
}
