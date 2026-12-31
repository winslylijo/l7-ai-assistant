import test from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';
import { createApi, validateChat } from '../server/api.mjs';

async function request(config,body,fetcher){
 const req=Readable.from([Buffer.from(JSON.stringify(body))]);
 Object.assign(req,{url:'/api/chat',method:'POST',headers:{'content-type':'application/json'}});
 let status,data;
 const res={writeHead(code){status=code},end(text){data=JSON.parse(text)}};
 await createApi(config,fetcher)(req,res,()=>{throw new Error('Unexpected next')});
 return {status,data};
}
const prompt={mode:'business',messages:[{role:'user',content:'Plan a business'}]};
test('validation rejects malformed messages and accepts valid input',()=>{
 assert.equal(validateChat(prompt).mode,'business');
 assert.throws(()=>validateChat({messages:[{role:'system',content:'invalid'}]}));
 assert.throws(()=>validateChat({messages:[]}));
});
test('demo mode is explicit and returns a business sample',async()=>{
 const {status,data}=await request({AI_PROVIDER:'demo'},prompt);
 assert.equal(status,200);assert.equal(data.provider,'demo');assert.match(data.reply,/scripted example/);
});
test('invalid request returns 400',async()=>{
 assert.equal((await request({}, {messages:[]})).status,400);
});
test('missing Gemini key is handled without leaking credentials',async()=>{
 const {status,data}=await request({AI_PROVIDER:'gemini'},prompt);
 assert.equal(status,502);assert.match(data.error,/GEMINI_API_KEY/);
});
test('Gemini adapter sends server-only key and maps response (mock)',async()=>{
 const mock=async(url,options)=>{
  assert.match(url,/generateContent$/);
  assert.equal(options.headers['x-goog-api-key'],'test-key');
  assert.equal(JSON.parse(options.body).contents[0].role,'user');
  return new Response(JSON.stringify({candidates:[{content:{parts:[{text:'Generated reply'}]}}]}),{status:200});
 };
 const {data,status}=await request({AI_PROVIDER:'gemini',GEMINI_API_KEY:'test-key',GEMINI_MODEL:'test-model'},prompt,mock);
 assert.equal(status,200);assert.equal(data.reply,'Generated reply');assert.equal(data.provider,'gemini');
 assert.ok(!JSON.stringify(data).includes('test-key'));
});
test('Ollama adapter maps local model response (mock)',async()=>{
 const mock=async(url,options)=>{
  assert.equal(url,'http://127.0.0.1:11434/api/chat');
  const body=JSON.parse(options.body);
  assert.equal(body.stream,false);assert.equal(body.model,'test-model');assert.equal(body.messages[0].role,'system');
  return new Response(JSON.stringify({message:{content:'Local reply'}}),{status:200});
 };
 const {data,status}=await request({AI_PROVIDER:'ollama',OLLAMA_MODEL:'test-model'},prompt,mock);
 assert.equal(status,200);assert.equal(data.reply,'Local reply');
});
