const fs=require('fs'),d=__dirname;const rd=f=>fs.readFileSync(d+'/'+f,'utf8');
const js=['src/debug.js','src/engine.js','models/_lib.js','models/_sculpt.js','models/m1.js','models/m2.js','models/m3.js','models/m4.js','models/h1.js','models/h2.js','models/h3.js','src/nav.js','src/audio.js','src/game.js','src/powers.js','src/occlude.js'].map(rd);
/* the engine and models get their own tag: the page reads it back to start the background model builder */
const tag=(a,b,id)=>'<script'+(id?' id="'+id+'"':'')+">\n'use strict';\n"+js.slice(a,b).join('\n;\n')+'\n</script>\n';
const first=1,last=js.length-5;
const page=rd('src/index.html')+tag(0,first)+tag(first,last,'models')+tag(last);
fs.mkdirSync(d+'/dist',{recursive:true});fs.writeFileSync(d+'/dist/elemental-rift.html',page);
fs.writeFileSync(d+'/dist/index.html','<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"></head><body>\n'+page+'</body></html>');
console.log('bytes',page.length);
