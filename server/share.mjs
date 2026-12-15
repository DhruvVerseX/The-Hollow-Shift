// Loopback gateway for a single HTTPS tunnel to the web and Colyseus servers.
import {createServer,request} from 'node:http'

const host='127.0.0.1'
const gateway=createServer((req,res)=>{
  const path=req.url.split('?')[0]
  const game=/^\/matchmake\/[a-zA-Z]+\/[\w-]+$/.test(path)
  const asset=/^\/(?:$|hall\.js$|icon\.svg$|favicon\.ico$|(?:assets|audio|tapes|_next\/static)\/)/.test(path)
  if(path.includes('..')||path.includes('\\')||/%(?:2e|2f|5c)/i.test(path)||
    !(game?['POST','OPTIONS'].includes(req.method):asset&&['HEAD','GET'].includes(req.method))){
    res.writeHead(404).end()
    return
  }
  const headers={}
  for(const key of ['accept','accept-encoding','content-type','content-length','range','if-none-match','if-modified-since']){
    if(req.headers[key])headers[key]=req.headers[key]
  }
  const upstream=request({host,port:game?2567:3000,path:req.url,method:req.method,headers},reply=>{
    res.writeHead(reply.statusCode,reply.headers)
    reply.pipe(res)
  })
  upstream.on('error',()=>{
    if(!res.headersSent)res.writeHead(502)
    res.end()
  })
  res.on('close',()=>upstream.destroy())
  req.pipe(upstream)
})
gateway.on('upgrade',(req,socket,head)=>{
  if(req.headers.upgrade?.toLowerCase()!=='websocket'||!/^\/[\w-]+\/[\w-]+\?/.test(req.url)){
    socket.destroy()
    return
  }
  const headers={connection:'Upgrade',upgrade:'websocket'}
  for(const [name,value] of Object.entries(req.headers)){
    if(name.startsWith('sec-websocket-'))headers[name]=value
  }
  const upstream=request({host,port:2567,path:req.url,headers})
  socket.on('error',()=>socket.destroy())
  upstream.on('error',()=>socket.destroy())
  upstream.on('response',reply=>{reply.resume();socket.destroy()})
  upstream.on('upgrade',(reply,peer,extra)=>{
    peer.on('error',()=>socket.destroy())
    socket.on('close',()=>peer.destroy())
    peer.on('close',()=>socket.destroy())
    socket.write('HTTP/1.1 101 Switching Protocols\r\n')
    for(const [name,value] of Object.entries(reply.headers))socket.write(name+': '+value+'\r\n')
    socket.write('\r\n')
    if(extra.length)socket.write(extra)
    if(head.length)peer.write(head)
    socket.pipe(peer).pipe(socket)
  })
  upstream.end()
})
gateway.listen(3067,host,()=>console.log('Game gateway listening on '+host+':3067'))
