import {readFileSync,writeFileSync,existsSync} from 'node:fs'
// The local server has a fixed asset allowlist. Bundle the Home cut-out without modifying it.
const source=existsSync('assets/athlete.png')?'assets/athlete.png':'assets/athlete-preview.png'
const html='public/index.html'
const image=readFileSync(source)
if(image.toString('ascii',1,4)!=='PNG')throw Error('Expected a PNG')
const page=readFileSync(html,'utf8')
const tag=/<template id="athleteData">[^<]*<\/template>/
if(!tag.test(page))throw Error('Missing Home image slot')
writeFileSync(html,page.replace(tag,'<template id="athleteData">'+image.toString('base64')+'</template>'))
console.log('Bundled '+source)
