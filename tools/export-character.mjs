import {writeFileSync,mkdirSync} from "node:fs";import {buildMasterGLB} from "./character-glb.mjs";
const {bytes,stats}=buildMasterGLB();mkdirSync("assets/models/characters",{recursive:true});writeFileSync("assets/models/characters/vice-master.glb",bytes);console.log(stats);
