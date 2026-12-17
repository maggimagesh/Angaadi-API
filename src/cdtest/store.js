/*
 * State store for /cdtest: Postgres schema `cdtest` in the Angaadi Supabase
 * database (tables page_state, counter, request_log). It goes through the
 * API's existing Prisma client and DATABASE_URL, so every instance shares the
 * same state and it survives restarts. No extra database setting is needed.
 * Queries are tagged templates, so every value is sent as a parameter.
 */
import prisma from '@/lib/prisma'

export async function getVersion(page) {
  const rows = await prisma.$queryRaw`select version from cdtest.page_state where page = ${page}`
  return rows.length ? rows[0].version : 'v1'
}

export async function getAllVersions() {
  const rows = await prisma.$queryRaw`select page, version from cdtest.page_state`
  return Object.fromEntries(rows.map((r) => [r.page, r.version]))
}

export async function setVersion(page, version) {
  await prisma.$executeRaw`
    insert into cdtest.page_state (page, version, updated_at)
    values (${page}, ${version}, now())
    on conflict (page) do update set version = excluded.version, updated_at = now()`
}

export async function resetAll() {
  await prisma.$transaction([
    prisma.$executeRaw`delete from cdtest.page_state`,
    prisma.$executeRaw`
      insert into cdtest.counter (name, value) values ('tick', 0)
      on conflict (name) do update set value = 0`,
  ])
}

export async function incrementTick() {
  const rows = await prisma.$queryRaw`
    insert into cdtest.counter (name, value) values ('tick', 1)
    on conflict (name) do update set value = cdtest.counter.value + 1
    returning value`
  return Number(rows[0].value)
}

export async function readTick() {
  const rows = await prisma.$queryRaw`select value from cdtest.counter where name = 'tick'`
  return rows.length ? Number(rows[0].value) : 0
}

const KEEP_LOG_ROWS = 50000

export async function logRequest(entry) {
  const rows = await prisma.$queryRaw`
    insert into cdtest.request_log (page, version, status, method, client_ip, user_agent)
    values (${entry.page}, ${entry.version}, ${entry.status}, ${entry.method}, ${entry.clientIp}, ${entry.userAgent})
    returning id`
  const id = Number(rows[0].id)
  // Keep the log bounded: every 500th insert drops rows older than the newest 50,000.
  if (id % 500 === 0) {
    await prisma.$executeRaw`delete from cdtest.request_log where id <= ${id - KEEP_LOG_ROWS}`
  }
}

export async function readLog(page, limit) {
  const rows = page
    ? await prisma.$queryRaw`
        select ts, page, version, status, method, client_ip, user_agent
        from cdtest.request_log where page = ${page} order by id desc limit ${limit}`
    : await prisma.$queryRaw`
        select ts, page, version, status, method, client_ip, user_agent
        from cdtest.request_log order by id desc limit ${limit}`
  return rows.map((r) => ({
    timestamp: new Date(r.ts).toISOString(),
    page: r.page,
    version: r.version,
    status: r.status,
    method: r.method,
    client_ip: r.client_ip,
    user_agent: r.user_agent,
  }))
}
