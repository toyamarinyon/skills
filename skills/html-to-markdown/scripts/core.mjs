import * as cheerio from 'cheerio';
import TurndownService from 'turndown';
import gfmPlugin from 'turndown-plugin-gfm';
import { createHash } from 'node:crypto';

const DROP = 'script,style,noscript,iframe,object,embed,template,svg,canvas';
const BLOCK = 'h1,h2,h3,h4,h5,h6,p,li,blockquote,pre,figcaption,td,th,button,[data-block="true"]';
const roles = new Set(['original','heading','paragraph','quote','list','code','navigation','control','other']);
function setup(input) {
 const $ = cheerio.load(input, {}, false);
 const all = $('*').toArray();
 for (const el of all) {
  let path=[]; let cur=el;
  while(cur?.type==='tag') { const sib=(cur.parent?.children||[]).filter(x=>x.type==='tag'); path.unshift(sib.indexOf(cur)); cur=cur.parent; }
  $(el).attr('data-htm-id','b-'+path.join('-'));
 }
 return $;
}
function cleanText(s) { return s.replace(/\s+/gu,' ').trim(); }
function blocks($) {
 let candidates=$(BLOCK).toArray().filter(el=>!$(el).parents(DROP).length && !$(el).parents(BLOCK).length);
 // Add top-level leaves that are otherwise not covered, including images and unstructured text containers.
 const content=$('[data-testid="twitterArticleRichTextView"] [data-contents]').first();
 if(content.length) {
  candidates=content.children().toArray().filter(el=>el.type==='tag');
  const title=$('[data-testid="twitter-article-title"]').first()[0];
  const cover=$('article img').first()[0];
  if(title) candidates.unshift(title);
  if(cover && !candidates.some(el=>el===cover || $(el).find(cover).length)) candidates.unshift(cover);
 } else {
  const roots=$('body').length ? $('body').children().toArray() : $.root().children().toArray();
  const visit=(el)=>{
   if(el.type!=='tag'||$(el).is(DROP))return;
   if($(el).is(BLOCK) || el.name==='img' || (el.name==='figure' && !$(el).find(BLOCK).length)) { if(!candidates.includes(el)) candidates.push(el); return; }
   const kids=$(el).children().toArray();
   if(!kids.length || !$(el).find(BLOCK+',img').length) { if(cleanText($(el).text())) candidates.push(el); return; }
   for(const k of kids) visit(k);
  };
  candidates=[]; for(const root of roots) visit(root);
 }
 return candidates.map(el=>({id:$(el).attr('data-htm-id'),tag:el.name,text:cleanText($(el).text()),html:$.html(el).slice(0,4000)}));
}
export function prepare(input){ const $=setup(input); return {version:1, sourceHash:createHash('sha256').update(input).digest('hex'), blocks:blocks($)}; }
function normalized(s){return cleanText(s).replace(/\u00a0/g,' ');}
function validate(prep, data) {
 if(!data || !Array.isArray(data.decisions)) throw Error('decisions must be an array');
 const ids=new Set(prep.blocks.map(x=>x.id)); const seen=new Set();
 for(const d of data.decisions){
  if(!ids.has(d.id)) throw Error(`Unknown block ID: ${d.id}`);
  if(seen.has(d.id)) throw Error(`Duplicate block ID: ${d.id}`); seen.add(d.id);
  if(!['keep','exclude'].includes(d.action)||!roles.has(d.role)||typeof d.reason!=='string'||!['high','medium','low'].includes(d.confidence)) throw Error(`Invalid decision for ${d.id}`);
 }
 if(seen.size!==ids.size) throw Error(`Missing decisions for ${[...ids].filter(x=>!seen.has(x)).join(', ')}`);
}
export function render(input, decisions){
 const prep=prepare(input); validate(prep,decisions); const $=setup(input); const map=new Map(decisions.decisions.map(d=>[d.id,d]));
 const preview=makePreview(input,prep.blocks);
 const originalCoverId=$('article img').first().attr('data-htm-id');
 const excluded=[];
 for(const b of prep.blocks){ const d=map.get(b.id); const el=$(`[data-htm-id="${b.id}"]`); if(d.action==='exclude'){ excluded.push({id:b.id,text:b.text,reason:d.reason}); el.remove(); } }
 $(DROP).remove();
 // Convert X's inferred title and editor paragraphs, preserving inline children.
 const title=$('[data-testid="twitter-article-title"]'); if(title.length) title.replaceWith(`<h1>${title.html()}</h1>`);
 $('[data-block="true"]').each((_,el)=>{const e=$(el); if(el.name==='div' && !e.find('h1,h2,h3,h4,h5,h6,p,ul,ol,blockquote,pre,table').length){e.replaceWith(`<p>${e.html()}</p>`);} });
 for(const b of prep.blocks){ const d=map.get(b.id); if(d.action!=='keep')continue; const el=$(`[data-htm-id="${b.id}"]`); if(!el.length||!['div','span'].includes(el[0].name))continue; const target={heading:'h2',paragraph:'p',quote:'blockquote'}[d.role]; if(target)el.replaceWith(`<${target}>${el.html()}</${target}>`); }
 $('[style]').each((_,el)=>{ const e=$(el); if(el.name!=='span') return; const s=e.attr('style')||''; if(/font-weight\s*:\s*(bold|[7-9]00)/i.test(s)) e.replaceWith(`<strong>${e.html()}</strong>`); else if(/font-style\s*:\s*italic/i.test(s))e.replaceWith(`<em>${e.html()}</em>`); });
 // For X, restrict output to article title, cover and content, avoiding surrounding UI.
 const x=$('[data-testid="twitterArticleRichTextView"] [data-contents]').first();
 let body;
 if(x.length){const article=$('article').first(); const cover=originalCoverId ? article.find(`[data-htm-id="${originalCoverId}"]`).first() : $(); const titleHtml=$('h1').first().toString(); body=(cover.length?$.html(cover):'')+titleHtml+x.html(); } else body=$('body').length?$('body').html():$.root().html();
 const c=cheerio.load(body||'',{},false);
 c('*').each((_,el)=>{for(const name of Object.keys(el.attribs||{})){const allowed=el.name==='a'&&['href','title'].includes(name)||el.name==='img'&&['src','alt','title'].includes(name)||['td','th'].includes(el.name)&&['colspan','rowspan','scope'].includes(name)||el.name==='ol'&&['start','reversed'].includes(name)||el.name==='li'&&name==='value'; if(!allowed)c(el).removeAttr(name);}});
 // Collapse presentation-only wrappers, including those nested in paragraphs.
 c('div,span').each((_,el)=>c(el).replaceWith(c(el).contents()));
 const clean=c.root().html()||'';
 const turndown=new TurndownService({headingStyle:'atx',codeBlockStyle:'fenced',bulletListMarker:'-'}); turndown.use(gfmPlugin.gfm);
 // Complex tables cannot be faithfully represented by GFM.
 turndown.addRule('complex-table',{filter:node=>node.nodeName==='TABLE' && !!node.querySelector('[rowspan],[colspan]'),replacement:(_,node)=>'\n\n'+node.outerHTML+'\n\n'});
 const markdown=turndown.turndown(clean).trim()+'\n';
 const resources=c('a[href],img[src]').toArray().map(el=>({type:el.name,url:c(el).attr(el.name==='a'?'href':'src')}));
 const missingResources=resources.filter(r=>!markdown.includes(r.url));
 const textNodes=[]; function collect(n){if(n.type==='text' && normalized(n.data))textNodes.push(normalized(n.data)); for(const child of n.children||[])collect(child);} c.root().contents().each((_,n)=>collect(n));
 // Heuristic audit: Markdown syntax can interrupt a text span; report only, never assert exact semantic equivalence.
 const plain=normalized(markdown.replace(/!?(\[[^\]]*\])\([^)]*\)/g,'$1').replace(/[*_`~\\#>\[\]|]/g,''));
 const possibleMissingText=textNodes.filter(t=>!plain.includes(t)).slice(0,100);
 const scopeWarnings=x.length?['X article extraction selects the title, first image and rich-text content; surrounding interface is outside the classified scope and omitted. Inspect the preview.']:[];
 const normalizeForCheck=s=>normalized(s).replace(/[*_`~\\#>\[\]|]/g,'');
 const possibleMissingBlocks=prep.blocks.filter(b=>map.get(b.id).action==='keep' && b.text && !plain.includes(normalizeForCheck(b.text))).map(b=>({id:b.id,text:b.text}));
 const report={sourceHash:prep.sourceHash,excluded,possibleMissingBlocks,resourceCount:resources.length,missingResources,possibleMissingText,warnings:[...scopeWarnings,'Text matching is heuristic; inspect the source and output for fidelity.','Scripts, styles, embedded active content, and event attributes are omitted.']};
 return {markdown,clean,report,preview,blocks:prep.blocks,decisions};
}
function makePreview(input,bs){
 const $=setup(input); $(DROP+',link,meta,base').remove();
 $('*').each((_,el)=>{const e=$(el); const id=e.attr('data-htm-id'); for(const k of Object.keys(el.attribs||{}))e.removeAttr(k); if(id)e.attr('data-block-id',id); if(el.name==='img')e.attr('alt','[Image: loading disabled]'); if(el.name==='a')e.attr('role','link');});
 return $.root().html()||'';
}
