import http from 'node:http'
import {readFileSync} from 'node:fs'
import {randomUUID,createHmac,timingSafeEqual} from 'node:crypto'
import {WebSocketServer} from 'ws'
import {ledger,session,sites} from './engine.mjs'
const {PUBLIC_URL='',TWILIO_AUTH_TOKEN,PORT=8080,GEMINI_API_KEY}=process.env
const db=ledger(process.env.DATABASE||'pickups.db'),tickets=new Map()
const page=readFileSync(new URL('board.html',import.meta.url))
const server=http.createServer(async(req,res)=>{
 res.setHeader('Cache-Control','no-store')
 if(req.url==='/'){res.setHeader('Content-Type','text/html; charset=utf-8');return res.end(page)}
 if(req.url==='/board'){res.setHeader('Content-Type','application/json');return res.end(JSON.stringify({sites,rows:db.list()}))}
 if(req.url!='/voice'||req.method!=='POST'){res.writeHead(404);return res.end()}
 if(!TWILIO_AUTH_TOKEN||!GEMINI_API_KEY||!/^https:\/\/[a-z0-9.-]+$/i.test(PUBLIC_URL)){res.writeHead(503);return res.end()}
 let body=''
 for await(const part of req){body+=part;if(body.length>64000)return res.destroy()}
 const params=new URLSearchParams(body)
 params.sort()
 let data=PUBLIC_URL+'/voice'
 for(const [k,v] of params)data+=k+v
 const a=Buffer.from(createHmac('sha1',TWILIO_AUTH_TOKEN).update(data).digest('base64')),b=Buffer.from(req.headers['x-twilio-signature']||'')
 if(a.length!==b.length||!timingSafeEqual(a,b)){res.writeHead(403);return res.end()}
 const path='/relay/'+randomUUID()
 tickets.set(path,params.get('CallSid'))
 setTimeout(()=>tickets.delete(path),45000).unref()
 res.setHeader('Content-Type','text/xml')
 res.end('<Response><Connect><ConversationRelay url="'+PUBLIC_URL.replace('https:','wss:')+path+'" interruptible="speech" welcomeGreeting="Welcome to PlateShift, an AI demo with simulated pantries. What food, how many portions, and how long until pickup closes?"/></Connect><Hangup/></Response>')
})
const wss=new WebSocketServer({noServer:true,maxPayload:32768})
server.on('upgrade',(req,socket,head)=>{
 const sid=tickets.get(req.url)
 if(!sid)return socket.destroy()
 tickets.delete(req.url)
 wss.handleUpgrade(req,socket,head,ws=>{
  const agent=session(db,sid)
  let ready=false,n=0
  const timer=setTimeout(()=>ws.close(),180000)
  ws.on('close',()=>{clearTimeout(timer);agent.interrupt()})
  ws.on('error',()=>ws.terminate())
  ws.on('message',async raw=>{
   try{
    const msg=JSON.parse(raw)
    if(msg.type==='setup'){ready=msg.callSid===sid;if(!ready)ws.close();return}
    if(msg.type==='interrupt')return agent.interrupt()
    if(!ready||msg.type!=='prompt'||!msg.last)return
    if(++n>20)return ws.close()
    const start=Date.now(),token=await agent.turn(msg.voicePrompt)
    if(token&&ws.readyState===1){
     ws.send(JSON.stringify({type:'text',token,last:true}))
     console.log('turn_ms',Date.now()-start)
    }
   }catch{if(ws.readyState===1)ws.send(JSON.stringify({type:'text',token:'I could not verify that. Please repeat.',last:true}))}
  })
 })
})
server.listen(PORT,()=>console.log('PlateShift listening on',PORT))
