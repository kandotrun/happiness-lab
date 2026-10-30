const fs=require('node:fs'),path=require('node:path');
const root=__dirname;
let html=fs.readFileSync(path.join(root,'shell.html'),'utf8');
for(const [tag,name] of Object.entries({STYLE:'style.css',ENGINE:'engine.js',SOURCES:'sources.js',APP:'app.js'})){
 const content=fs.readFileSync(path.join(root,name),'utf8');
 html=html.replace('/*'+tag+'*/',()=>content.replace(/<\/script/gi,'<\\/script'));
}
fs.writeFileSync(path.join(root,'index.html'),html);
console.log('Built standalone index.html ('+Buffer.byteLength(html)+' bytes)');
