import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'
import config from '../config.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const DB_PATH = path.join(__dirname, '../database/bot_config.json')

const DEFAULT_CONFIG = {
    name: config.botName || 'SatsukiT',
    ownerName: config.ownerName || 'TewIanIx',
    mediaUrl: 'https://files.catbox.moe/xoa05c.png',
    mediaType: 'image',
    emoji: '🍃',
    self: 'off'
}

function ensureDatabase() {
    const directory = path.dirname(DB_PATH)

    if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true })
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

        const data = JSON.parse(fs.readFileSync(DB_PATH, 'utf8'))

        return {
            ...DEFAULT_CONFIG,
            ...data,
            self: data.self === 'on' ? 'on' : 'off'
        }
    } catch (error) {
        console.error('[BOT CONFIG] Error leyendo configuración:', error)
        return { ...DEFAULT_CONFIG }
    }
}

export function saveBotConfig(newConfig = {}) {
    try {
        ensureDatabase()

        const current = getBotConfig()

        const updated = {
            ...current,
            ...newConfig,
            self: (newConfig.self ?? current.self) === 'on' ? 'on' : 'off',
            updatedAt: new Date().toISOString()
        }

        fs.writeFileSync(
            DB_PATH,
            JSON.stringify(updated, null, 2)
        )

        return true
    } catch (error) {
        console.error('[BOT CONFIG] Error guardando configuración:', error)
        return false
    }
}

export function decodeIdentifier(value) {
    if (!value) return ''

    return String(value)
        .split('@')[0]
        .split(':')[0]
        .replace(/[^0-9]/g, '')
}

export function isMainBotOwner(sender) {
    const candidates = Array.isArray(sender) ? sender : [sender]

    const senderNumbers = candidates
        .map(decodeIdentifier)
        .filter(Boolean)

    const owners = Array.isArray(config.owners)
        ? config.owners
        : []

    return owners.some(owner => {
        const value = Array.isArray(owner) ? owner[0] : owner
        const ownerNumber = decodeIdentifier(value)

        return ownerNumber && senderNumbers.includes(ownerNumber)
    })
}

export default {
    getBotConfig,
    saveBotConfig,
    decodeIdentifier,
    isMainBotOwner
}
