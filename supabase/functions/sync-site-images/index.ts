// Copies assets/site-images from this public repository, at one fixed commit,
// into the `site-images` bucket and the `site_images` table. It takes no
// input, so calling it can only ever put the same pictures back.
import { createClient } from 'npm:@supabase/supabase-js@2'

const COMMIT = '959fd42d1e77d828e6cf0ef582df9299eea6d04d'
const SOURCE = `https://raw.githubusercontent.com/maggimagesh/angaadi-api/${COMMIT}/assets/site-images/`

type Entry = { set: string; name: string; file: string; mimetype: string; width: number; height: number; bytes: number; alt: string }

const read = async (path: string) => {
  const res = await fetch(SOURCE + path)
  if (!res.ok) throw new Error(`${path}: ${res.status}`)
  return res
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return Response.json({ error: 'Use POST' }, { status: 405 })
  try {
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
    const manifest: Entry[] = await (await read('manifest.json')).json()
    const queue = [...manifest]
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        for (let e = queue.shift(); e; e = queue.shift()) {
          const body = new Uint8Array(await (await read(e.file)).arrayBuffer())
          if (body.length !== e.bytes) throw new Error(`${e.file}: wrong size`)
          const { error } = await db.storage
            .from('site-images')
            .upload(e.file, body, { contentType: e.mimetype, cacheControl: '86400', upsert: true })
          if (error) throw new Error(`${e.file}: ${error.message}`)
        }
      }),
    )
    const rows = manifest.map(({ file, ...row }) => ({ ...row, path: file, updated_at: new Date().toISOString() }))
    const { error } = await db.from('site_images').upsert(rows, { onConflict: 'set,name' })
    if (error) throw new Error(error.message)
    return Response.json({ uploaded: rows.length })
  } catch (error) {
    console.error(error)
    return Response.json({ error: 'Sync failed, see the function log' }, { status: 500 })
  }
})
