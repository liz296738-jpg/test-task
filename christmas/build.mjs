import {build} from 'esbuild'
import fs from 'node:fs'
const js=(await build({entryPoints:['app.js'],bundle:true,loader:{'.glb':'base64'},write:false,minify:true})).outputFiles[0].text
fs.writeFileSync('dist.html',fs.readFileSync('index.html','utf8').replace('/*bundle*/',()=>js.replaceAll('</script','<\\/script')))
