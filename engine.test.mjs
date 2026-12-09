import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ledger,session} from './engine.mjs'
const food={count:38,item:'bread',minutes:30}
const parse=async t=>t==='change'?{count:26}:food
test('window and partial allocation',()=>{
 const db=ledger()
 assert.equal(db.quote(food).left,6)
 assert.equal(db.quote({...food,minutes:9}).left,38)
})
test('correction and duplicate confirmation',async()=>{
 const db=ledger(),a=session(db,'a',parse)
 assert.match(await a.turn('confirm'),/first/)
 await a.turn('offer')
 assert.match(await a.turn('change'),/Harbor can take 14/)
 assert.equal(db.list().length,0)
 assert.equal(await a.turn('confirm'),await a.turn('yes'))
 assert.equal(db.list().length,1)
 assert.equal(db.list()[0].count,26)
})
test('concurrent callers require new consent',async()=>{
 const db=ledger(),a=session(db,'a',parse),b=session(db,'b',parse)
 await a.turn('offer');await a.turn('change');await b.turn('offer');await a.turn('yes')
 assert.match(await b.turn('confirm'),/Capacity changed/)
 assert.equal(db.list().length,1)
 await b.turn('confirm')
 assert.equal(db.quote(food).left,38)
})
test('interrupted model cannot reserve',async()=>{
 const db=ledger(),a=session(db,'a',parse)
 const pending=a.turn('offer');a.interrupt()
 assert.equal(await pending,null)
 assert.match(await a.turn('confirm'),/first/)
})
test('cancel and failure clear consent',async()=>{
 const a=session(ledger(),'a',async t=>{if(t==='fail')throw Error();return food})
 for(const word of ['cancel','fail']){
 await a.turn('offer');await a.turn(word);assert.match(await a.turn('yes'),/first/)
 }
})
