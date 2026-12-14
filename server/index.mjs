import {Server} from '@colyseus/core'
import {WebSocketTransport} from '@colyseus/ws-transport'
import {createServer} from 'node:http'
import {pathToFileURL} from 'node:url'
import {MillRoom} from './room.mjs'

export async function serve(port,host='127.0.0.1',rules={}){
  const http=createServer((req,res)=>{
    if(req.url==='/health')res.writeHead(200).end('ok')
    else res.writeHead(404).end()
  })
  const transport=new WebSocketTransport({server:http,maxPayload:8192,pingInterval:3000,pingMaxRetries:2})
  const server=new Server({transport,greet:false,gracefullyShutdown:false})
  const settings={...rules}
  if(process.env.GHOSTS)settings.ghosts=process.env.GHOSTS.split(',').map(x=>x.trim())
  class ConfiguredRoom extends MillRoom {static rules=settings}
  class SoloRoom extends MillRoom {static rules={...settings,capacity:1,minimum:1,solo:true}}
  server.define('solo',SoloRoom)
  server.define('mill',ConfiguredRoom)
  await server.listen(port,host)
  return {server,port:http.address().port}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const host=process.env.GAME_HOST||'0.0.0.0'
  const {port,server}=await serve(Number(process.env.PORT||2567),host)
  console.log('Greywater Mill listening on '+host+':'+port)
  for(const sig of ['SIGINT','SIGTERM'])process.once(sig,()=>server.gracefullyShutdown())
}
