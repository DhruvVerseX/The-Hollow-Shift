import {mkdirSync,readdirSync,writeFileSync} from 'node:fs'
mkdirSync('public/audio',{recursive:true})
const tracks={}
for(const file of readdirSync('public/audio')){
  const match=/^([a-z0-9-]+)\.(wav|ogg|mp3)$/i.exec(file)
  if(match)tracks[match[1]]='/audio/'+file
}
writeFileSync('public/audio/index.json',JSON.stringify(tracks))
