const fs=require("fs"); const { chromium } = require("playwright"); const { serve } = require("../../../../renderer/serve");
(async()=>{ const tl=JSON.parse(fs.readFileSync("../ep001/timeline.json")); const {srv,base}=await serve(); const b=await chromium.launch(); const p=await b.newPage({viewport:{width:1080,height:1920}});
 p.on("console",m=>console.log(m.text())); p.on("pageerror",e=>console.log("ERR",e.message));
 await p.goto(base+"/projects/fate_override/renderer/index.html"); await p.waitForFunction(()=>window.__ready);
 await p.evaluate(d=>setup(d), tl); await p.evaluate(()=>{window.DEBUG=1; renderFrame(1170);});
 console.log(await p.evaluate(()=>document.getElementById("fx").innerHTML.match(/rgb\(/g)?.length || 0));
 await b.close(); srv.close(); })();
