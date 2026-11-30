/* Cheat Extended - Maze Map GUI | layered DAG, save-bound exploration */
(() => {
 "use strict";
 const ID="ce-maze-map-gui";
 const labels={"Maze Entrance":"迷宮入口","Maze 0":"恐懼雕像","Maze 1":"蛇眼孔洞","Maze 0 0":"滴液走廊","Maze 0 1":"黑暗走廊","Maze 1 0":"狹窄通道","Maze 1 1":"淹水走廊","Maze 0 0 0":"黏液薄膜","Maze 0 0 1":"濃稠黏地","Maze 0 1 0":"頂部蠕動","Maze 0 1 1":"裂縫窺視","Maze 1 0 0":"蛇首石雕","Maze 1 0 1":"破碎鏡面","Maze 1 1 0":"破損木箱","Maze 1 1 1":"低矮天頂","Maze Snuffer":"焦黑灰燼","Maze Horn":"牛頭雕像","Maze Manacle":"地下鐵鏈","Maze Whip":"高牆裂口","Maze 0 End":"終點通道","Maze Painting":"壁畫"};
 const relics=["Maze Snuffer","Maze Horn","Maze Manacle","Maze Whip"];
 const next=new Map(Object.keys(labels).map(k=>[k,[]])), depth=new Map([["Maze Entrance",0]]);
 const binary=(d,i)=>"Maze "+i.toString(2).padStart(d,"0").split("").join(" ");
 for(let d=1;d<=3;d++)for(let i=0;i<2**d;i++){const child=binary(d,i),parent=d===1?"Maze Entrance":binary(d-1,Math.floor(i/2));next.get(parent).push(child);depth.set(child,d);}
 for(let i=0;i<8;i++)next.get(binary(3,i)).push(relics[Math.floor(i/2)]);
 for(const name of relics){depth.set(name,4);next.get(name).push("Maze 0 End");}
 depth.set("Maze 0 End",5);depth.set("Maze Painting",6);next.get("Maze 0 End").push("Maze Painting");
 const alias=new Map(Object.entries({"Maze Lock":"Maze Entrance","Maze Bucket":"Maze Entrance","Maze Bucket 2":"Maze Entrance","Maze Bucket Tentacles":"Maze Entrance","Maze Bucket Tentacles Finish":"Maze Entrance","Maze 0 0 Slime":"Maze 0 0","Maze 0 0 Slime End":"Maze 0 0","Maze 0 1 Care":"Maze 0 1","Maze 0 1 Rush":"Maze 0 1","Maze 0 1 Climb":"Maze 0 1","Maze 0 1 Fall":"Maze 0 1","Maze 1 0 Speed":"Maze 1 0","Maze 1 0 Whack":"Maze 1 0","Maze 1 1 Swim":"Maze 1 1","Maze 1 1 Strip":"Maze 1 1","Maze 1 End":"Maze 0 End","Maze Painting 2":"Maze Painting"}));
 const edgeKey=(a,b)=>a+" → "+b;
 function store(){if(!V.CE_MazeMapDiscovered||typeof V.CE_MazeMapDiscovered!=="object"||Array.isArray(V.CE_MazeMapDiscovered))V.CE_MazeMapDiscovered={};const s=V.CE_MazeMapDiscovered;if(!s.rooms||typeof s.rooms!=="object"||Array.isArray(s.rooms))s.rooms={};if(!s.routes||typeof s.routes!=="object"||Array.isArray(s.routes))s.routes={};return s;}
 function locate(p,s){if(next.has(p))return p;if(alias.has(p))return alias.get(p);if(!p.startsWith("Maze "))return null;const saved=String(V.maze_passage||"");return next.has(saved)?saved:alias.get(saved)||s.last||null;}
 function svgEl(tag,attrs={},value){const el=document.createElementNS("http://www.w3.org/2000/svg",tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));if(value!==undefined)el.textContent=value;return el;}
 function layout(shown){const layers=Array.from({length:7},()=>[]);for(const name of shown){const d=depth.get(name);if(d!==undefined)layers[d].push(name);}
 const order=n=>relics.includes(n)?relics.indexOf(n):n.startsWith("Maze ")&&/^[01 ]+$/.test(n.slice(5))?parseInt(n.slice(5).replace(/ /g,""),2):0;
 layers.forEach(a=>a.sort((a,b)=>order(a)-order(b)));
 const step=116, nodeW=100, nodeH=38, pad=16, center=Math.max(320,Math.max(...layers.map(a=>a.length),1)*step+pad*2)/2;
 const pos=new Map();layers.forEach((layer,d)=>layer.forEach((name,i)=>pos.set(name,{x:center+(i-(layer.length-1)/2)*step,y:41+d*83})));
 const centerParents=target=>{const xs=[];for(const [parent,children] of next)if(shown.has(parent)&&children.includes(target)&&pos.has(parent))xs.push(pos.get(parent).x);return xs.length?(Math.min(...xs)+Math.max(...xs))/2:center;};
 // Keep same-layer relic nodes apart while centering the common endpoint.
 const presentRelics=relics.filter(n=>shown.has(n));if(presentRelics.length===1)pos.get(presentRelics[0]).x=centerParents(presentRelics[0]);
 if(pos.has("Maze 0 End"))pos.get("Maze 0 End").x=centerParents("Maze 0 End");if(pos.has("Maze Painting"))pos.get("Maze Painting").x=pos.get("Maze 0 End")?.x??center;
 const values=[...pos.values()],min=Math.min(...values.map(p=>p.x)),max=Math.max(...values.map(p=>p.x)),bottom=Math.max(...values.map(p=>p.y));for(const p of values)p.x+=pad+nodeW/2-min;
 return {pos,width:Math.ceil(max-min+nodeW+2*pad),height:Math.ceil(bottom+nodeH/2+22)};}
 let view;
 function render(){view.clear();if(V.combat===1||V.combat===true||!V.CE_MazeMapGUI)return;const passage=String(State.passage||"");if(!passage.startsWith("Maze "))return;
 const target=document.querySelector("#passage-content")||document.querySelector("#passages .passage")||document.querySelector("#passages");if(!target)return;
 const data=store(),found=locate(passage,data);if(!found||!next.has(found))return;
 // Event passages retain their source room. Only canonical rooms or explicit aliases mark discovery.
 const arrived=next.has(passage)||alias.has(passage);
 if(arrived){if(data.last&&data.last!==found&&next.get(data.last)?.includes(found))data.routes[edgeKey(data.last,found)]=true;data.rooms[found]=true;data.last=found;}
 const visited=new Set(Object.keys(data.rooms).filter(k=>data.rooms[k]&&next.has(k))),walked=new Set(Object.keys(data.routes).filter(k=>data.routes[k]));
 const shown=new Set(visited),edges=new Set(walked);for(const room of visited)for(const child of next.get(room)||[]){shown.add(child);edges.add(edgeKey(room,child));}
 if(!shown.size)return;const map=layout(shown);
 const root=document.createElement("section");root.id=ID;root.style.cssText="margin:0 0 1.2em;padding:10px;background:#1d2630;color:#e4edf3;border:1px solid #637b8b;border-radius:8px;min-width:0;max-width:100%;box-sizing:border-box;font:13px sans-serif";
 const header=document.createElement("div");header.style.cssText="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:8px";const title=document.createElement("strong");title.textContent="蛇之迷宮｜探索地圖";const info=document.createElement("span");info.style.color="#8dd8ff";info.textContent=labels[found];header.append(title,info);root.append(header);
 const scroll=document.createElement("div");scroll.className="ce-maze-map-scroll";scroll.style.cssText="overflow:auto;max-height:240px;width:100%;max-width:100%;min-width:0;overscroll-behavior:contain;background:#111b23;border-radius:6px";const svg=svgEl("svg",{viewBox:`0 0 ${map.width} ${map.height}`,width:map.width,height:map.height,style:"display:block;max-width:none;background:transparent"});
 for(const key of edges){const [a,b]=key.split(" → "),pa=map.pos.get(a),pb=map.pos.get(b);if(!pa||!pb)continue;const bend=Math.min(35,(pb.y-pa.y)*.4),d=`M ${pa.x} ${pa.y+19} C ${pa.x} ${pa.y+19+bend}, ${pb.x} ${pb.y-19-bend}, ${pb.x} ${pb.y-19}`;svg.append(svgEl("path",{d,fill:"none",stroke:walked.has(key)?"#8cabbc":"#65727e","stroke-width":1.8,"stroke-dasharray":walked.has(key)?"none":"5 5","stroke-linecap":"round"}));}
 for(const name of shown){const p=map.pos.get(name);if(!p)continue;const here=found===name,seen=visited.has(name),debug=!!V.debug;svg.append(svgEl("rect",{x:p.x-50,y:p.y-19,width:100,height:38,rx:6,fill:here?"#267fa8":seen?"#355b71":"#29343c",stroke:here?"#fff":seen?"#7bb7d2":"#667581","stroke-width":here?2.5:1}));svg.append(svgEl("text",{x:p.x,y:p.y+(debug?-2:4),"text-anchor":"middle","font-size":11,fill:"#fff"},seen?labels[name]:"？？？"));if(debug)svg.append(svgEl("text",{x:p.x,y:p.y+12,"text-anchor":"middle","font-size":7,fill:"#8495a1"},name));if(here)svg.append(svgEl("circle",{cx:p.x+45,cy:p.y-16,r:4.5,fill:"#ffdf66",stroke:"#fff"}));}
 // 展開時只改變視窗高度，並重新置中目前房間。
 const focusCurrent=()=>{const p=map.pos.get(found);if(!p)return;scroll.scrollLeft=Math.max(0,p.x-scroll.clientWidth/2);scroll.scrollTop=Math.max(0,p.y-scroll.clientHeight/2);};
 setup.CE_mapExpand(ID,header,scroll,focusCurrent);
 scroll.append(svg);root.append(scroll);const footer=document.createElement("div");footer.style.cssText="margin-top:7px;font-size:10px;opacity:.7";footer.textContent="實線：已走過｜虛線：已知出口｜探索紀錄跟隨存檔";root.append(footer);view.own(root);target.prepend(root);
 view.frame(()=>{if(map.width<=scroll.clientWidth)svg.style.marginInline="auto";const p=map.pos.get(found);if(p){scroll.scrollLeft=Math.max(0,p.x-scroll.clientWidth/2);scroll.scrollTop=Math.max(0,p.y-scroll.clientHeight/2);}});
 }
 view=setup.CE_mapView(ID,render);
})();
