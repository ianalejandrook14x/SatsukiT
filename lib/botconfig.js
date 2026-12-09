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
    ownerNumber: '',
    mediaUrl: 'https://files.catbox.moe/xoa05c.png',
    mediaType: 'image',
    prefixes: ['#'],
    emoji: '🍃',
    self: 'off'
}

function ensureDatabase() {
    const directory = path.dirname(DB_PATH)

    if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true })
    }

    if (!fs.existsSync(DB_PATH)) {
        const now = new Date().toISOString()

        fs.writeFileSync(
            DB_PATH,
            JSON.stringify({
                ...DEFAULT_CONFIG,
                createdAt: now,
                updatedAt: now
            }, null, 2),
            'utf8'
        )
    }
}

export function decodeIdentifier(value) {
    if (!value) return ''

    return String(value)
        .split('@')[0]
        .split(':')[0]
        .replace(/[^0-9]/g, '')
}

function normalizeSelf(value) {
    return String(value || 'off').trim().toLowerCase() === 'on'
        ? 'on'
        : 'off'
}

function normalizePrefixes(value, legacyPrefix) {
    let prefixes = value

    if (!Array.isArray(prefixes)) {
        prefixes = typeof legacyPrefix === 'string' && legacyPrefix
            ? [legacyPrefix]
            : DEFAULT_CONFIG.prefixes
    }

    return [...new Set(
        prefixes
            .filter(prefix => typeof prefix === 'string')
            .map(prefix => prefix.trim())
            .filter(Boolean)
    )]
}

function normalizeConfig(data = {}) {
    const now = new Date().toISOString()
    const { prefix, ...rest } = data

    return {
        ...DEFAULT_CONFIG,
        ...rest,

        name: typeof data.name === 'string' && data.name.trim()
            ? data.name
            : DEFAULT_CONFIG.name,

        ownerName: typeof data.ownerName === 'string' && data.ownerName.trim()
            ? data.ownerName
            : DEFAULT_CONFIG.ownerName,

        ownerNumber: data.ownerNumber
            ? String(data.ownerNumber)
            : DEFAULT_CONFIG.ownerNumber,

        mediaUrl: typeof data.mediaUrl === 'string' && data.mediaUrl.trim()
            ? data.mediaUrl
            : DEFAULT_CONFIG.mediaUrl,

        mediaType: typeof data.mediaType === 'string' && data.mediaType.trim()
            ? data.mediaType
            : DEFAULT_CONFIG.mediaType,

        prefixes: normalizePrefixes(data.prefixes, prefix),

        emoji: typeof data.emoji === 'string' && data.emoji.trim()
            ? data.emoji
            : DEFAULT_CONFIG.emoji,

        self: normalizeSelf(data.self),

        createdAt: data.createdAt || now,
        updatedAt: data.updatedAt || now
    }
}

function readDatabase() {
    try {
        ensureDatabase()

        const raw = fs.readFileSync(DB_PATH, 'utf8')

        if (!raw.trim()) return {}

        const data = JSON.parse(raw)

        if (!data || typeof data !== 'object' || Array.isArray(data)) {
            return {}
        }

        return data
    } catch (error) {
        console.error('[BOT CONFIG] Error leyendo configuración:', error)
        return {}
    }
}

function writeDatabase(data) {
    try {
        ensureDatabase()

        fs.writeFileSync(
            DB_PATH,
            JSON.stringify(data, null, 2),
            'utf8'
        )

        return true
    } catch (error) {
        console.error('[BOT CONFIG] Error guardando configuración:', error)
        return false
    }
}

export function getBotConfig() {
    const database = readDatabase()
    const normalized = normalizeConfig(database)

    if (JSON.stringify(database) !== JSON.stringify(normalized)) {
        writeDatabase(normalized)
    }

    return { ...normalized }
}

export function saveBotConfig(newConfig = {}) {
    try {
        const current = getBotConfig()

        const updated = normalizeConfig({
            ...current,
            ...newConfig,
            createdAt: current.createdAt,
            updatedAt: new Date().toISOString()
        })

        return writeDatabase(updated)
    } catch (error) {
        console.error('[BOT CONFIG] Error guardando configuración:', error)
        return false
    }
}

export function isMainBotOwner(sender, conn = null, botConfig = null) {
    const candidates = Array.isArray(sender)
        ? sender
        : [sender]

    const senderNumbers = candidates
        .map(decodeIdentifier)
        .filter(Boolean)

    const sessionIdentifiers = [
        conn?.sessionOwner,
        conn?.subbotOwner,
        conn?.user?.jid,
        conn?.user?.id,
        botConfig?.ownerNumber
    ]

    const authorizedNumbers = [
        ...(
            Array.isArray(config.owners)
                ? config.owners.map(owner =>
                    Array.isArray(owner) ? owner[0] : owner
                )
                : []
        ),
        ...sessionIdentifiers
    ]
        .map(decodeIdentifier)
        .filter(Boolean)

    return senderNumbers.some(number =>
        authorizedNumbers.includes(number)
    )
}

export default {
    getBotConfig,
    saveBotConfig,
    decodeIdentifier,
    isMainBotOwner
}
