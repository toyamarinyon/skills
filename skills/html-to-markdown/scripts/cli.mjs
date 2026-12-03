#!/usr/bin/env node
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { prepare, render } from './core.mjs';
const [cmd,...args]=process.argv.slice(2);
const read=async p=>readFile(p,'utf8');
const json=async p=>JSON.parse(await read(p));
const save=async(p,v)=>writeFile(p,JSON.stringify(v,null,2)+'\n');
async function output(input,decisions,dir){await mkdir(dir,{recursive:true});const out=render(input,decisions);await Promise.all([writeFile(join(dir,'result.md'),out.markdown),writeFile(join(dir,'clean.html'),out.clean),save(join(dir,'report.json'),out.report),save(join(dir,'debug-data.json'),{input,...out})]); console.log(`Saved results to ${resolve(dir)}`);}
try{
 if(cmd==='prepare'&&args.length===2){const input=await read(args[0]); await mkdir(args[1],{recursive:true}); const prep=prepare(input); await save(join(args[1],'blocks.json'),prep); await writeFile(join(args[1],'input.html'),input);console.log(`${prep.blocks.length} blocks saved to ${resolve(args[1])}`);}
 else if(cmd==='render'&&args.length===3) await output(await read(args[0]),await json(args[1]),args[2]);
 else if(cmd==='replay'&&args.length===2){const f=await json(args[0]); await output(f.input,f.decisions,args[1]);}
 else if(cmd==='compare'&&args.length===2){const f=await json(args[0]);const actual=await json(args[1]);const expected=new Map(f.decisions.decisions.map(d=>[d.id,d]));const got=new Map(actual.decisions.map(d=>[d.id,d]));const ids=new Set([...expected.keys(),...got.keys()]);const differences=[...ids].filter(id=>!expected.has(id)||!got.has(id)||expected.get(id).action!==got.get(id).action||expected.get(id).role!==got.get(id).role).map(id=>({id,expected:expected.get(id),actual:got.get(id)}));console.log(JSON.stringify({compared:ids.size,differences},null,2));if(differences.length)process.exitCode=1;}
 else if(cmd==='serve'&&args.length===1){
  const data=await json(join(args[0],'debug-data.json')); const page=await read(join(dirname(fileURLToPath(import.meta.url)),'viewer.html'));
  const server=createServer(async(req,res)=>{try{
   res.setHeader('X-Content-Type-Options','nosniff');
   if(req.method==='GET'&&req.url==='/'){res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'});return res.end(page);}
   if(req.method==='GET'&&req.url==='/data'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store'});return res.end(JSON.stringify(data));}
   if(req.method==='POST'&&req.url==='/render'){
    if(req.headers.origin!==`http://127.0.0.1:${server.address().port}`){res.writeHead(403);return res.end('Forbidden');}
    let body=''; for await(const chunk of req){body+=chunk;if(body.length>5_000_000)throw Error('Request too large');}
    const decisions=JSON.parse(body); const result=render(data.input,decisions); res.writeHead(200,{'Content-Type':'application/json'});return res.end(JSON.stringify(result));
   } res.writeHead(404);res.end('Not found');
  }catch(e){res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.message}));}});
  server.listen(0,'127.0.0.1',()=>console.log(`Debug viewer: http://127.0.0.1:${server.address().port}/`));
 }else {console.error('Usage: prepare INPUT WORKDIR | render INPUT DECISIONS WORKDIR | serve WORKDIR | replay FIXTURE OUTPUT_DIR | compare FIXTURE DECISIONS');process.exitCode=2;}
}catch(e){console.error(e.message);process.exitCode=1;}
