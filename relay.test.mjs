import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createHmac} from 'node:crypto'
import {once} from 'node:events'
import {WebSocketServer} from 'ws'
import {EventEmitter} from 'node:events'
test('signed webhook through simulated relay to board', {timeout:8000},async()=>{
 Object.assign(process.env,{PORT:'18492',PUBLIC_URL:'https://demo.example',TWILIO_AUTH_TOKEN:'fake',GEMINI_API_KEY:'fake',DATABASE:':memory:'})

 global.fetch=async()=>Response.json({candidates:[{content:{parts:[{text:'{"count":26,"item":"bread","minutes":30}'}]}}]})
 const http=(await import('node:http')).default
 const original=http.createServer
 let server
 http.createServer=(...args)=>server=original(...args)
 await import('./server.mjs')
 server.unref()
 async function request(url,s){
 const req=Object.assign((async function*(){yield 'CallSid=CA123'})(),{url,method:s?'POST':'GET',headers:{'x-twilio-signature':s}})
 return new Promise(resolve=>server.emit('request',req,{status:200,setHeader(){},writeHead(n){this.status=n},end(data){resolve({status:this.status,text:()=>data,json:()=>JSON.parse(data)})}}))
 }
 const post=s=>request('/voice',s)
 assert.equal((await post('incorrect')).status,403)
 const xml=await (await post(createHmac('sha1','fake').update('https://demo.example/voiceCallSidCA123').digest('base64'))).text()
 const ws=Object.assign(new EventEmitter(),{readyState:1,send(data){this.emit('response',data)},close(){this.emit('close')}})
 WebSocketServer.prototype.handleUpgrade=(req,s,h,callback)=>callback(ws)
 server.emit('upgrade',{url:xml.match(/demo.example(\/relay\/[^"]+)/)[1]}, {},null)
 ws.emit('message',JSON.stringify({type:'setup',callSid:'CA123'}))
 for(const voicePrompt of ['26 rolls in 30 minutes','confirm']){
 const pending=once(ws,'response')
 ws.emit('message',JSON.stringify({type:'prompt',last:true,voicePrompt}))
 const [msg]=await pending
 assert.match(JSON.parse(msg).token,voicePrompt==='confirm'?/Pickup code/:/Harbor can take 14/)
 }
 ws.close()
 assert.equal((await (await request('/board')).json()).rows[0].count,26)
})
