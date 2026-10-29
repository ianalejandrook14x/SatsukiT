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

// Varuables en Memoria (RAM) para evitar desincronización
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
