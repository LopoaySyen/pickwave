import { spawn, spawnSync } from "node:child_process"
import { existsSync } from "node:fs"
import { setTimeout as delay } from "node:timers/promises"
import "./sites-env.mjs"

const port = process.env.PORT || "5173"
const url = "http://127.0.0.1:" + port + "/"
const config = "dist/server/wrangler.json"
const worker = "./node_modules/wrangler/bin/wrangler.js"
const state = ".wrangler/state"
const setupOnly = process.argv.includes("--setup")

function run(args, read = false) {
  const result = spawnSync(process.execPath, args, {
    encoding: "utf8",
    stdio: read ? ["ignore", "pipe", "inherit"] : "inherit",
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
  return result.stdout
}

async function running() {
  try {
    const res = await fetch(url + "api/club", { signal: AbortSignal.timeout(1200) })
    return res.ok && Array.isArray((await res.json()).data?.shows)
  } catch {
    return false
  }
}

function showPage() {
  console.log("\nPickwave is ready  " + url + "\n")
}

if (!setupOnly && (await running())) {
  showPage()
  process.exit(0)
}
if (!existsSync(config)) run(["node_modules/vinext/dist/cli.js", "build"])
const sql = [worker, "d1", "execute", "DB", "--local", "--config", config, "--persist-to", state]
const tables = JSON.parse(
  run(
    [
      ...sql,
      "--command",
      "SELECT name FROM pragma_table_info('programs') UNION ALL SELECT name FROM pragma_table_info('recommendations') WHERE name IN ('share_scope','publish_note') UNION ALL SELECT name FROM pragma_table_info('members') WHERE name='is_admin'",
      "--json",
    ],
    true,
  ),
)
if (!tables[0].results.length) {
  console.log("Creating the local Pickwave database…")
  run([...sql, "--file", "drizzle/0000_flippant_demogoblin.sql"], true)
}
if (!tables[0].results.some((column) => column.name === "platform")) {
  console.log("Adding video metadata…")
  run([...sql, "--file", "drizzle/0001_creator_videos.sql"], true)
}
if (!tables[0].results.some((column) => column.name === "share_scope")) {
  console.log("Adding sharing settings and preserving existing picks…")
  run([...sql, "--file", "drizzle/0002_recommendation_scope.sql"], true)
}
if (!tables[0].results.some((column) => column.name === "publish_note")) {
  console.log("Adding anonymous notes and preserving note visibility…")
  run([...sql, "--file", "drizzle/0003_anonymous_notes.sql"], true)
}
if (!tables[0].results.some((column) => column.name === "is_admin")) {
  console.log("Adding group roles and invite settings…")
  run([...sql, "--file", "drizzle/0004_group_management.sql"], true)
}
if (!setupOnly) {
  console.log("Starting Pickwave. Press Ctrl+C to stop.")
  const server = spawn(
    process.execPath,
    [
      worker,
      "dev",
      "--config",
      config,
      "--local",
      "--persist-to",
      state,
      "--ip",
      "127.0.0.1",
      "--port",
      port,
      "--inspector-port",
      "0",
      "--log-level",
      "warn",
      "--show-interactive-dev-session",
      "false",
    ],
    { stdio: "inherit" },
  )
  server.on("exit", (code) => process.exit(code ?? 0))
  for (let i = 0; i < 80; i++) {
    await delay(400)
    if (await running()) {
      showPage()
      break
    }
  }
}
