import {readFileSync} from 'node:fs';import {inspect} from './atlas.mjs';
const d=JSON.parse(readFileSync(new URL('../fixtures/traces.json',import.meta.url)));
for(const c of d.cases){const r=inspect({...d.base,...c});console.log(c.name.padEnd(44),r.decision,r.tile?('column '+r.tile[0]+', row '+r.tile[1]):r.why);}
