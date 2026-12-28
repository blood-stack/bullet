import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const page = await fetch(process.argv[2] || 'https://bloodstack.dev/bullet/')
assert.equal(page.status,200,page.url)
const head = (await page.text()).split('</head>')[0]
const url = 'https://bloodstack.dev/bullet/social-preview.png'
for (const tag of ['property="og:image"', 'name="twitter:image"']) {
  assert.ok(head.includes(tag+' content="'+url+'"'),tag+' missing or incorrect')
}
const image = await fetch(url)
assert.equal(image.status,200,url)
assert.match(image.headers.get('content-type'),/^image\/png\b/)
assert.ok(Buffer.from(await image.arrayBuffer()).equals(readFileSync(new URL('../assets/social-preview.png',import.meta.url))),'Published artwork differs')
console.log('✅ '+page.url+' links to the verified Bullet PNG')
