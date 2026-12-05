// The library's logging. Every message is prefixed with LIB_ID; a host can route them through its
// own logger (HOST.logger, see config.mjs), as ddb-importer does so they follow its log level.

import { HOST, LIB_ID } from "./config.mjs";

const LEVELS = ["debug", "info", "warn", "error"];

/**
 * One level's writer: the host's logger when it has that level, else the console. A host logger
 * that throws (one not set up yet at init) falls back to the console, so logging never breaks
 * the code that logs.
 */
const writer = (level) => (message, ...data) => {
  const line = `${LIB_ID} | ${message}`;
  if (HOST.logger?.[level]) {
    try {
      HOST.logger[level](line, ...data);
      return;
    } catch {
      // the console below
    }
  }
  console[level](line, ...data);
};

/** log.debug / info / warn / error (message, ...data). */
export const log = Object.fromEntries(LEVELS.map((level) => [level, writer(level)]));
