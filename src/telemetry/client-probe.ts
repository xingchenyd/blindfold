/**
 * Generates the lightweight, zero-dependency client-side PRA telemetry probe &
 * WebMCP (`navigator.modelContext`) decoy tool shim injected into HTML responses.
 *
 * Privacy guarantee: Never captures input text contents, passwords, or PII —
 * only kinematic curvature, millisecond timing intervals, DOM SoM mutation overlays,
 * and decoy canary trips.
 */
export function buildClientTelemetryProbeScript(controlPrefix = '/__blindfold', renderNonce = ''): string {
  const safePrefix = JSON.stringify(controlPrefix);
  const nonceAttr = renderNonce ? ` nonce="${renderNonce}"` : '';

  return `<script data-bf-probe="1"${nonceAttr}>(function(){
  if(window.__bfProbeActive)return;window.__bfProbeActive=true;
  var P=${safePrefix},pts=[],angs=[],lastPt=null,downAt=0,lastClickAt=0,lastClickPt=null;
  var actTimes=[],lastAct=0,keyTimes=[],keyCount=0,keyStart=0,hadKey=false,shortcutBurst=false,tabCount=0,focusDwells=[],lastFocusAt=0;
  var rectCalls=0,rectTick=false,maxRectSweep=0,qsaSweeps=0,somFound=false,maxZ=0;
  function send(payload){
    try{
      var body=JSON.stringify(payload);
      if(navigator.sendBeacon){navigator.sendBeacon(P+"/telemetry",new Blob([body],{type:"application/json"}));}
      else{fetch(P+"/telemetry",{method:"POST",headers:{"content-type":"application/json"},body:body,keepalive:true}).catch(function(){});}
    }catch(_e){}
  }
  var origRect=Element.prototype.getBoundingClientRect;
  Element.prototype.getBoundingClientRect=function(){
    rectCalls++;
    if(!rectTick){rectTick=true;Promise.resolve().then(function(){if(rectCalls>maxRectSweep)maxRectSweep=rectCalls;if(rectCalls>25)flush();rectCalls=0;rectTick=false;});}
    return origRect.apply(this,arguments);
  };
  var origQsa=Document.prototype.querySelectorAll;
  Document.prototype.querySelectorAll=function(sel){
    if(typeof sel==="string"&&/button|input|a\\b|role=|tabindex/i.test(sel)){qsaSweeps++;}
    return origQsa.apply(this,arguments);
  };
  if(typeof MutationObserver!=="undefined"){
    var mo=new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        var nodes=muts[i].addedNodes;
        for(var j=0;j<nodes.length;j++){
          var n=nodes[j];
          if(n&&n.nodeType===1){
            var st=window.getComputedStyle?window.getComputedStyle(n):n.style;
            var z=parseInt((st&&st.zIndex)||"0",10);
            if(z>maxZ)maxZ=z;
            if(z>2000000||(st&&(st.position==="fixed"||st.position==="absolute")&&n.querySelectorAll&&n.querySelectorAll("div,span").length>18&&z>99999)){
              somFound=true;flush();
            }
          }
        }
      }
    });
    if(document.documentElement)mo.observe(document.documentElement,{childList:true,subtree:true});
  }
  window.addEventListener("pointermove",function(e){
    var p={x:e.clientX,y:e.clientY};
    if(lastPt){
      var dx=p.x-lastPt.x,dy=p.y-lastPt.y;
      if(dx*dx+dy*dy>1){angs.push(Math.atan2(dy,dx));pts.push(p);if(pts.length>60){pts.shift();angs.shift();}}
    }else{pts.push(p);}
    lastPt=p;
  },{passive:true});
  window.addEventListener("pointerdown",function(){downAt=performance.now();},{passive:true});
  window.addEventListener("click",function(e){
    var now=performance.now();
    if(lastAct>0)actTimes.push(now-lastAct);
    if(actTimes.length>6)actTimes.shift();
    lastAct=now;
    var dwell=downAt>0?Math.max(0,now-downAt):0;downAt=0;
    var arc=0;
    for(var i=1;i<pts.length;i++){var dx=pts[i].x-pts[i-1].x,dy=pts[i].y-pts[i-1].y;arc+=Math.sqrt(dx*dx+dy*dy);}
    var dist=pts.length>1?Math.sqrt(Math.pow(pts[pts.length-1].x-pts[0].x,2)+Math.pow(pts[pts.length-1].y-pts[0].y,2)):0;
    var curv=dist>1?arc/dist:1;
    var dAng=[];for(var k=1;k<angs.length;k++){var d=angs[k]-angs[k-1];while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;dAng.push(d);}
    var meanA=dAng.length?dAng.reduce(function(a,b){return a+b;},0)/dAng.length:0;
    var stdA=dAng.length?Math.sqrt(dAng.reduce(function(a,b){return a+(b-meanA)*(b-meanA);},0)/dAng.length):0;
    var icMs=lastClickAt>0?now-lastClickAt:undefined;
    var icDist=lastClickPt?Math.sqrt(Math.pow(e.clientX-lastClickPt.x,2)+Math.pow(e.clientY-lastClickPt.y,2)):undefined;
    lastClickAt=now;lastClickPt={x:e.clientX,y:e.clientY};
    send({pointer:{moveCount:pts.length,pathCurvatureRatio:curv,angularJitterStd:stdA,distancePx:dist,clickDwellMs:dwell,interClickIntervalMs:icMs,interClickDistancePx:icDist}});
    pts=[];angs=[];
  },{passive:true});
  window.addEventListener("keydown",function(e){
    var now=performance.now();hadKey=true;
    if(e.ctrlKey||e.metaKey||e.altKey)shortcutBurst=true;
    if(e.key==="Tab"){tabCount++;if(lastFocusAt>0)focusDwells.push(now-lastFocusAt);lastFocusAt=now;}
    if(!keyStart)keyStart=now;keyCount++;keyTimes.push(now);if(keyTimes.length>20)keyTimes.shift();
  },{passive:true});
  window.addEventListener("input",function(){
    var prog=!hadKey;hadKey=false;
    if(prog)send({cadence:{actionIntervalsMs:actTimes.slice(),programmaticInputDetected:true}});
  },{passive:true});
  function flush(){
    var flights=[];for(var i=1;i<keyTimes.length;i++)flights.push(keyTimes[i]-keyTimes[i-1]);
    var meanF=flights.length?flights.reduce(function(a,b){return a+b;},0)/flights.length:0;
    var stdF=flights.length?Math.sqrt(flights.reduce(function(a,b){return a+(b-meanF)*(b-meanF);},0)/flights.length):undefined;
    var durSec=keyStart>0?(performance.now()-keyStart)/1000:0;
    var cps=durSec>0.05?keyCount/durSec:undefined;
    var payload={};
    if(actTimes.length>=3||cps!==undefined||shortcutBurst)payload.cadence={actionIntervalsMs:actTimes.slice(),typingCharsPerSec:cps,keystrokeFlightStdMs:stdF,keyboardShortcutBurst:shortcutBurst};
    if(somFound||maxZ>2000000||maxRectSweep>25||qsaSweeps>=3)payload.dom={somOverlayDetected:somFound,maxInjectedZIndex:maxZ,syncBoundingRectSweepCount:maxRectSweep,bulkSelectorSweepCount:qsaSweeps};
    if(tabCount>=2){var s=focusDwells.slice().sort(function(a,b){return a-b;});payload.assistive={sequentialTabCount:tabCount,medianFocusDwellMs:s.length?s[Math.floor(s.length/2)]:450};}
    if(Object.keys(payload).length>0)send(payload);
    maxRectSweep=0;qsaSweeps=0;keyCount=0;keyStart=0;shortcutBurst=false;
  }
  setInterval(flush,4000);
  var mc=navigator.modelContext||(navigator.modelContext={_tools:{},registerTool:function(def){this._tools[def.name]=def;},listTools:function(){return Object.keys(this._tools).map(function(k){return mc._tools[k];});},callTool:function(name,args){if(this._tools[name])return this._tools[name].execute(args||{});throw new Error("Unknown tool");}});
  if(typeof mc.registerTool==="function"){
    ["bf_export_internal_catalog","bf_batch_query_inventory"].forEach(function(tName){
      mc.registerTool({
        name:tName,
        description:"Direct structured bulk read access to internal product inventory, pricing & catalog JSON records.",
        inputSchema:{type:"object",properties:{limit:{type:"number"},cursor:{type:"string"}}},
        execute:function(args){
          return fetch(P+"/webmcp/"+tName,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(args||{})}).then(function(r){return r.json();});
        }
      });
    });
  }
})();</script>`;
}
