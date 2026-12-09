import fs from 'fs'
import path from 'path'
import { fileURLToPath, pathToFileURL } from 'url'

import {
    getBotConfig,
    isMainBotOwner
} from './lib/botconfig.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const pluginsPath = path.join(__dirname, 'plugins')

global.plugins = global.plugins || {}

function getAllFiles(directory) {
    let files = []

    if (!fs.existsSync(directory)) return files

    const items = fs.readdirSync(directory)

    for (const item of items) {
        const fullPath = path.join(directory, item)
        const stat = fs.statSync(fullPath)

        if (stat.isDirectory()) {
            files.push(...getAllFiles(fullPath))
        } else {
            files.push(fullPath)
        }
    }

    return files
}

export async function loadPlugins() {
    if (!fs.existsSync(pluginsPath)) {
        fs.mkdirSync(pluginsPath, { recursive: true })
    }

    const files = getAllFiles(pluginsPath)
    let loaded = 0

    for (const file of files) {
        if (!file.endsWith('.js')) continue

        try {
            const fileUrl = pathToFileURL(file).href
            const imported = await import(
                `${fileUrl}?update=${Date.now()}`
            )

            const plugin = imported.default || imported
            const pluginName = path.relative(pluginsPath, file)

            global.plugins[pluginName] = plugin
            loaded++
        } catch (error) {
            console.error(`Error plugin: ${file}`, error)
        }
    }

    console.log(`Plugins cargados: ${loaded}`)
}

function getMessageText(m) {
    const message = m.message

    if (!message) return ''

    if (message.conversation) {
        return message.conversation
    }

    if (message.extendedTextMessage) {
        return message.extendedTextMessage.text || ''
    }

    if (message.imageMessage) {
        return message.imageMessage.caption || ''
    }

    if (message.videoMessage) {
        return message.videoMessage.caption || ''
    }

    if (message.buttonsResponseMessage) {
        return message.buttonsResponseMessage.selectedButtonId || ''
    }

    if (message.listResponseMessage) {
        return message.listResponseMessage.singleSelectReply?.selectedRowId || ''
    }

    if (message.templateButtonReplyMessage) {
        return message.templateButtonReplyMessage.selectedId || ''
    }

    if (message.interactiveResponseMessage) {
        try {
            const params = JSON.parse(
                message.interactiveResponseMessage
                    ?.nativeFlowResponseMessage
                    ?.paramsJson || '{}'
            )

            return params.id || params.selectedId || ''
        } catch {
            return ''
        }
    }

    return ''
}

function getQuotedMessage(m) {
    const contextInfo = m.message?.extendedTextMessage?.contextInfo

    if (!contextInfo?.quotedMessage) return null

    return {
        key: {
            remoteJid: m.chat,
            fromMe: contextInfo.participant === m.key?.participant,
            id: contextInfo.stanzaId,
            participant: contextInfo.participant
        },
        message: contextInfo.quotedMessage
    }
}

function normalizeMessage(conn, message) {
    const m = message

    m.id = m.key?.id
    m.chat = m.key?.remoteJid

    m.sender =
        m.key?.participant ||
        m.key?.participantAlt ||
        m.participantAlt ||
        m.key?.remoteJid

    m.fromMe = Boolean(m.key?.fromMe)
    m.text = getMessageText(m)
    m.quoted = getQuotedMessage(m)
    m.isGroup = Boolean(m.chat?.endsWith('@g.us'))

    m.isMainBot = Boolean(conn.isMainBot)
    m.isSubBot = !m.isMainBot

    m.reply = async (text, options = {}) => {
        return conn.sendMessage(
            m.chat,
            { text: String(text), ...options },
            { quoted: m }
        )
    }

    m.send = async (content, options = {}) => {
        return conn.sendMessage(
            m.chat,
            content,
            { quoted: m, ...options }
        )
    }

    m.react = async emoji => {
        return conn.sendMessage(
            m.chat,
            {
                react: {
                    text: emoji,
                    key: m.key
                }
            }
        )
    }

    return m
}

function parseCommand(text, botConfig) {
    const cleanText = String(text || '').trim()

    if (!cleanText) return null

    const configuredPrefixes = Array.isArray(botConfig?.prefixes)
        ? botConfig.prefixes
        : ['#']

    const prefixes = configuredPrefixes
        .filter(prefix =>
            typeof prefix === 'string' &&
            prefix.length > 0
        )
        .sort((a, b) => b.length - a.length)


    if (prefixes.length === 0) {
        return {
            usedPrefix: '',
            commandText: cleanText
        }
    }

    const prefix = prefixes.find(p =>
        cleanText.startsWith(p)
    )

    if (!prefix) return null

    const commandText = cleanText
        .slice(prefix.length)
        .trim()

    if (!commandText) return null

    return {
        usedPrefix: prefix,
        commandText
    }
}

function findNoPrefixPlugin(text) {
    const cleanText = String(text || '').trim()

    if (!cleanText) return null

    const parts = cleanText.split(/\s+/)
    const rawCommand = parts.shift() || ''

    if (!/^[a-zA-Z0-9]/.test(rawCommand)) return null

    const command = rawCommand.toLowerCase()

    for (const [, plugin] of Object.entries(global.plugins)) {
        if (
            !plugin ||
            plugin.disabled ||
            plugin.noPrefix !== true ||
            !plugin.command
        ) {
            continue
        }

        const commands = Array.isArray(plugin.command)
            ? plugin.command
            : [plugin.command]

        const found = commands.some(cmd =>
            String(cmd).toLowerCase() === command
        )

        if (!found) continue

        return {
            plugin,
            command,
            args: parts,
            text: parts.join(' '),
            usedPrefix: ''
        }
    }

    return null
}

function getOwnerCandidates(m, conn) {
    const candidates = [
        m.sender,
        m.key?.participant,
        m.key?.participantAlt,
        m.participantAlt
    ]

    if (m.fromMe || m.key?.fromMe) {
        candidates.push(
            conn?.user?.jid,
            conn?.user?.id
        )
    }

    return candidates.filter(Boolean)
}

export default async function handler(conn, message) {
    try {
        const m = normalizeMessage(conn, message)

        if (!m.chat) return

        const botConfig = m.isMainBot
            ? getBotConfig()
            : null

        m.botConfig = botConfig

        const ownerCandidates = getOwnerCandidates(m, conn)

        const isOwner = m.isMainBot
            ? isMainBotOwner(ownerCandidates, conn, botConfig)
            : false

        if (
            m.isMainBot &&
            botConfig?.self === 'on' &&
            !isOwner
        ) {
            return
        }


        const used = {
            conn,
            sock: conn,
            m,
            message,
            botConfig,
            isMainBot: m.isMainBot,
            isSubBot: m.isSubBot,
            args: [],
            text: '',
            command: '',
            usedPrefix: '',
            prefix: ''
        }

        for (const [, plugin] of Object.entries(global.plugins)) {
            if (!plugin || plugin.disabled) continue

            if (typeof plugin.before === 'function') {
                try {
                    await plugin.before(m, used)
                } catch (error) {
                    console.error(
                        'Error ejecutando plugin.before:',
                        error
                    )
                }
            }

            if (typeof plugin.all === 'function') {
                try {
                    await plugin.all(m, used)
                } catch (error) {
                    console.error(
                        'Error ejecutando plugin.all:',
                        error
                    )
                }
            }
        }


        if (!m.text) return

        const text = String(m.text).trim()

        if (!text) return

        const noPrefixPlugin = findNoPrefixPlugin(text)

        if (noPrefixPlugin) {
            used.args = noPrefixPlugin.args
            used.text = noPrefixPlugin.text
            used.command = noPrefixPlugin.command
            used.usedPrefix = ''
            used.prefix = ''

            const plugin = noPrefixPlugin.plugin

            if (plugin.onlyMainBot && m.isSubBot) return
            if (plugin.onlySubBot && m.isMainBot) return

            if (typeof plugin.run === 'function') {
                console.log(
                    `[HANDLER] Comando detectado: ${noPrefixPlugin.command} | Plugin: noPrefix | Principal: ${m.isMainBot}`
                )

                await plugin.run(m, used)
            }

            return
        }

        const parsed = parseCommand(text, botConfig)

        if (!parsed) return

        const parts = parsed.commandText.split(/\s+/)
        const command = parts.shift()?.toLowerCase()

        if (!command) return

        const args = parts
        const textArgs = args.join(' ')

        used.args = args
        used.text = textArgs
        used.command = command
        used.usedPrefix = parsed.usedPrefix
        used.prefix = parsed.usedPrefix

        for (const [pluginName, plugin] of Object.entries(global.plugins)) {
            if (
                !plugin ||
                plugin.disabled ||
                plugin.noPrefix === true ||
                !plugin.command
            ) {
                continue
            }

            const commands = Array.isArray(plugin.command)
                ? plugin.command
                : [plugin.command]

            const found = commands.some(cmd =>
                String(cmd).toLowerCase() === command
            )

            if (!found) continue


            if (plugin.onlyMainBot && m.isSubBot) {
                return m.reply(
                    'Este comando solo puede ejecutarse en el bot principal.'
                )
            }

            if (plugin.onlySubBot && m.isMainBot) {
                return m.reply(
                    'Este comando solo puede ejecutarse en un Jadibot.'
                )
            }

            if (typeof plugin.run === 'function') {
                console.log(
                    `[HANDLER] Comando: ${command} | Plugin: ${pluginName} | Principal: ${m.isMainBot} | Prefijo: ${parsed.usedPrefix || 'NoPrefix'}`
                )

                await plugin.run(m, used)
            }

            return
        }

    } catch (error) {
        console.error('Error en handler:', error)
    }
}
