import fs from 'fs'
import path from 'path'
import { pathToFileURL } from 'url'

const PLUGINS_DIR = path.resolve('./plugins')

export function findPluginFile(commandName, dir = PLUGINS_DIR) {
    const files = fs.readdirSync(dir)
