import test from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, existsSync } from "node:fs";
import { resolve, dirname, relative } from "node:path";
const root = process.cwd();
function files(dir) {
  return readdirSync(dir, {withFileTypes:true}).flatMap(e => e.isDirectory() ? files(resolve(dir,e.name)) : [resolve(dir,e.name)]);
}
test("relative JS imports and reexports resolve; no cycles", () => {
  const modules = files(resolve(root,"js")).filter(p=>p.endsWith(".js"));
  const edges = new Map(modules.map(p=>[p,[...readFileSync(p,"utf8").matchAll(/(?:from\s*|import\s*)["'](\.[^"']+)["']/g)].map(m=>resolve(dirname(p),m[1]))]));
  for(const [p,deps] of edges) for(const d of deps) assert.ok(existsSync(d),relative(root,p)+" -> "+d);
  const done=new Set(),active=new Set();
  function visit(p) {
    assert.ok(!active.has(p),"Import cycle: "+relative(root,p));
    if(done.has(p)) return;
    active.add(p); for(const d of edges.get(p)||[]) visit(d); active.delete(p); done.add(p);
  }
  for(const p of modules) visit(p);
});
test("feature lane ownership files and entry point exist",()=>{
  for(const l of ["map","player","weapons","vehicles","npcs","police","effects","physics","missions","economy","environment","audio","persistence","ui"]) assert.ok(existsSync(resolve(root,"js",l,"features.js")));
  assert.match(readFileSync(resolve(root,"index.html"),"utf8"),/type="module" src="\.\/js\/main\.js(?:\?v=[^"]+)?"/);
});

test("release import map versions all runtime modules without duplicate singleton URLs",()=>{
 const html=readFileSync(resolve(root,"index.html"),"utf8"),match=html.match(/<script type="importmap">([\s\S]*?)<\/script>/);
 assert.ok(match,"release import map");const {imports}=JSON.parse(match[1]);
 const version=html.match(/src="\.\/js\/main\.js\?v=([^"]+)"/)[1];
 for(const p of files(resolve(root,"js")).filter(p=>p.endsWith(".js")&&!p.endsWith(".test.js"))){
  const key="./"+relative(root,p).replaceAll("\\","/");assert.equal(imports[key],key+"?v="+version,key);
 }
});
