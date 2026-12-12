import test from "node:test";import assert from "node:assert/strict";import {makeRouter} from "../js/ui/routing.js";
const r=makeRouter({buildings:[{x:140,y:80,w:160,h:200}],oceanX:780},832,416,26);
test("route avoids building and uses adjacent nodes",()=>{const p=r.route({x:52,y:156},{x:416,y:156});assert.ok(p.length);assert.ok(p.every(q=>!(q.x>122&&q.x<318&&q.y>62&&q.y<298)));assert.ok(p.every((q,i)=>!i||Math.abs(q.x-p[i-1].x)+Math.abs(q.y-p[i-1].y)===26));});
test("waypoint avoids ocean",()=>assert.ok(r.snap({x:810,y:416}).x<=756));
test("same start and end",()=>assert.equal(r.route({x:52,y:52},{x:52,y:52}).length,1));
