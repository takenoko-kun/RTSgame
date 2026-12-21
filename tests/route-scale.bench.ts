import {bench,describe} from './bench-harness';import {World} from '../src/core/world';
describe('route detours',()=>{const w=new World([{x:0,z:0,halfX:4,halfZ:12},{x:12,z:8,halfX:3,halfZ:6}],100);bench('100 detour routes',()=>{for(let i=0;i<100;i++)w.route({x:-15,z:(i%9)-4},{x:20,z:(i%7)-3},.8);},{time:500,iterations:10});});
