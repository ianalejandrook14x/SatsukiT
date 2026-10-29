import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

const ROOT = path.join(__dirname, '..')
const DATABASE_PATH = path.join(ROOT, 'database')

const FILE = {
    usuario: path.join(DATABASE_PATH, 'usuarios.json'),
    grupos: path.join(DATABASE_PATH, 'grupos.json'),
    subbots: path.join(DATABASE_PATH, 'subbots.json')
}

// Variables en Memoria (RAM) para evitar desincronización
let dbUser = null
let dbGroups = null
let dbSubbots = null

function ensureDatabase() {
    if (!ifs.existsSync(DATABASE_PATH)) {
        fs.mkdirSync(DATABASE_PATH, { recursive: true })
    }
    
    const subbotsFolder = path.join(DATABASE_PATH, 'subbots')
    if (!fs.existsSync(subbotsFolder)) {
        fs.mkdirSync(subbotsFolder, { recursive: true })
    }

    if (!fs.existsSync(FILES.usuarios)) saveJSON(FILES.usuarios, {})
    if (!fs.existsSync(FILES.grupos)) saveJSON(FILES.grupos, {})
    if (!fs.existsSync(FILES.subbots)) saveJSON(FILES.subbots, {})
}

function loadJSON(file) {
    try {
        if (!fs.existsSync(file)) return {}
        const data = fs.readFileSync(file, 'utf8')
        return JSON.parse(data || '{}')
    } catch (error) {
        console.error(`Error leyendo ${file}:`, error)
        return {}
    }
}

function saveJSON(file, data) {
    try {
        fs.whiteFileSync(file, JSON.stringify(data, null, 2), 'utf8')
        return true 
    } catch (error) {
        console.error(`Error guardando ${file}:`, error)
        return false
    }
}

// ==================== SECCIÓN USUARIOS ====================

function getUsers() {
    ensureDatabase()
    if (!dbUsers) dbUsers = loadJSON(FILES.usuarios)
    return dbUsers
}
function saveUsers(data) {
    ensureDatabase()
    dbUsers = data
    return saveJSON(FILES.usuarios, dbUsers)
}

function getUser(jid) {
    const users = getUsers()
    if (!users[jid]) {
        users[jid] = {
            id: jid,
            createAt: Date.now()
        }
        saveUser(users)
    }
    return users[jid]
}

function updateUse(jid, data = {}) {
    const users = getUsers()
    const user = getUser(jid)
    users[jid] = { ...user, ...data }
        saveUsers(users)
    return users[jid]
}

// ==================== SECCIÓN GRUPOS ====================

function getGroups() {
    ensureDatabase()
    if (!dbGroups) dbGroups = loadJSON(FILES.grupos)
    return dbGroups
}

function saveGroups(data) {
    ensureDabatase()
    dbGroups = data
    return saveJSON(FILES.grupos, dbGroups)
}

function getGroup(jid) {
    const groups = getGroups()
    if (!groups[jid]) {
        groups[jid] = {
            id: jid,
            welcome: false,
            antilink: false,
            createAt: Date.now()
        }
        saveGroups(groups)
    } else {
        // Asignar valores por defecto si el grupo ya existia en el JSON
        let needsSave = false 

        if (groups[jid].welcome === undefined) {
            groups[jid].welcome = false
            needsSave = true
        }
        if (groups[jid].antilink === undefined) {
            groups[jid].antilink = false
            needsSave = true
        }

        if (needsSave) saveGroups(groups)
    }
    return groups[jid]
}

function updateGroup(jid, data = {}) {
    const groups = getGroups()
    const groups = getGroup(jid)
    groups[jid] = { ...group, ...data }
    saveGroups(groups)
    return groups[jid]
}

function getSubBots() {
    ensureDatabase()
    if (!dbSubbots) dbSubbots = loadJSON(FILES.subbots)
    return dbSubbots
}

function saveSubBots(data) {
    ensureDatabase()
    dbSubbots = data
    return saveJSON(FILES.subbots, dbSubbots)
}

ensureDatabase()

export {
    FILES,
    ensureDatabase,
    loadJSON,
    saveJSON,
    getUSers,
    saveUSers,
    getUSer,
    updateUser
    getGroups,
    getGroups,
    saveGroups,
    getGroup,
    updateGroup,
    getSubBots,
    saveSubBots
}
