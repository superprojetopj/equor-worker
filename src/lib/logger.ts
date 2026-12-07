import pino from 'pino'
import { getEnv } from '../config/env.js'

let _root: pino.Logger | null = null
const _children = new Map<string, pino.Logger>()

function getRootLogger(): pino.Logger {
  if (!_root) {
    const { LOG_FILE, ERROR_LOG_FILE, LOG_LEVEL } = getEnv()

    // The root `level` is the only filter for stdout and LOG_FILE; the streams
    // take everything it lets through. ERROR_LOG_FILE keeps warn+ only and is
    // written synchronously, so a failure is on disk even if the process dies
    // right after.
    _root = pino(
      {
        level: LOG_LEVEL,
        timestamp: pino.stdTimeFunctions.isoTime,
        formatters: { level: (label) => ({ level: label }) },
      },
      pino.multistream([
        { level: 'trace', stream: process.stdout },
        { level: 'trace', stream: pino.destination({ dest: LOG_FILE, mkdir: true }) },
        {
          level: 'warn',
          stream: pino.destination({ dest: ERROR_LOG_FILE, mkdir: true, sync: true }),
        },
      ])
    )
  }
  return _root
}

/**
 * Shared logger — Fastify and every module write through it, so everything
 * lands in stdout, LOG_FILE and (warn+) ERROR_LOG_FILE.
 *
 * Pass a name for a module logger (`getLogger('claude')`). Log errors under the
 * `err` key: pino's serializer keeps the stack, the `cause` chain and the
 * error's own fields (API status, request id, response body).
 */
export function getLogger(name?: string): pino.Logger {
  const root = getRootLogger()
  if (!name) {
    return root
  }

  let child = _children.get(name)
  if (!child) {
    child = root.child({ name })
    _children.set(name, child)
  }
  return child
}
