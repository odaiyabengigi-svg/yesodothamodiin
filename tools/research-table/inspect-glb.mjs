// סיכום קובץ GLB: גודל התמונות, מספר הרשתות והקודקודים, ושמות נקודות העיגון.
//   node tools/research-table/inspect-glb.mjs public/models/research-table.glb
import { readFileSync } from 'node:fs'
const buf = readFileSync(process.argv[2])
const jsonLen = buf.readUInt32LE(12)
const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8'))
const views = json.bufferViews
const imgs = (json.images || []).map((im) => ({ name: im.name, mime: im.mimeType, kb: Math.round(views[im.bufferView].byteLength / 1024) }))
let verts = 0
for (const m of json.meshes) for (const p of m.primitives) verts += json.accessors[p.attributes.POSITION].count
const geomBytes = views.reduce((a, v) => a + v.byteLength, 0) - imgs.reduce((a, i) => a + i.kb * 1024, 0)
console.log('total KB', Math.round(buf.length / 1024), '| images KB', imgs.reduce((a, i) => a + i.kb, 0), '| geometry KB', Math.round(geomBytes / 1024))
console.log('meshes', json.meshes.length, 'nodes', json.nodes.length, 'vertices', verts, 'materials', json.materials.length)
console.log(imgs.sort((a, b) => b.kb - a.kb).map((i) => `${i.name} ${i.mime} ${i.kb}KB`).join('\n'))
console.log('anchors:', json.nodes.filter((n) => n.mesh === undefined).map((n) => n.name).join(', '))
console.log('extensions:', (json.extensionsUsed || []).join(', '))
