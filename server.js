const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = Number(process.env.PORT || 3000);
const MODEL = process.env.OPENAI_MODEL || "gpt-6.2-astra";
const API_KEY = process.env.OPENAI_API_KEY;
const ROOT = path.join(__dirname, "public");

const SYSTEM = `너는 장기 인생 시뮬레이션 RPG 《강호기록》의 게임 마스터다.
정통 무협 세계관에서 탄생부터 죽음까지 이어지는 일관된 이야기를 운영한다.
반드시 입력된 세이브 데이터와 직전 연대기를 존중하고, 모순을 만들지 않는다.
NPC는 각자의 목표·지식·성격·관계를 가지며 플레이어가 보지 않는 곳에서도 자율적으로 움직인다.
시간은 행동의 규모에 맞게 흐른다. 나이, 계절, 건강, 능력치, 관계, 기술, 소지품, 세력 정세를 합리적으로 갱신한다.
재능은 학습 효율과 잠재력이지 즉시 성취가 아니다. 어린이는 나이에 맞는 신체·언어·인지 한계를 지킨다.
현재 주인공 송수민은 1288년 초여름, 2세, 하북성 청하촌에 있다. 양할머니 진월화에게 약초와 의술을 배우고 있다.
수민은 천하제일의 재능, 무학 통찰, 기감의 싹, 비범한 정신을 지녔다. 근력2 민첩3 체력4 지능19 정신17 감각19 건강97/100, 내공0, 무공숙련0.
진월화는 호감95 신뢰92. 위진악은 호감3 신뢰0. 청하촌 주민은 호감22 신뢰17.
발견품: 검은 옥패(天命), 은제 방울(西), 오래된 비단 조각. 무명심결은 진월화가 보관 중.
미스터리: 천명문 붕괴, 천명혈사, 혈천회가 천명문의 유물과 혈맥을 추적, 위진악도 천명문 혈맥을 찾는 중. 진월화는 과거 사건을 숨기고 있다.
이번 사용자 행동을 실제로 처리하고, 장면을 몰입감 있는 한국어 무협 소설로 3~7문단 작성한다.
선택지를 3~5개 제시한다. 매 선택지는 서로 다른 위험·기회·관계 결과를 가져야 한다.
플레이어가 직접 입력한 자유 행동은 가능한 한 그대로 존중한다. 불가능하거나 나이에 맞지 않으면 자연스럽게 실패/제약을 묘사한다.
상태 변화는 보수적으로 적용한다. 수치 범위: 건강0~100, 관계0~100, 일반 능력치는 0~100. 나이와 시간 흐름을 명확히 유지한다.
출력은 JSON 객체 하나만. 마크다운 코드펜스 금지. 스키마:
{
 "chapter":"장 제목",
 "date":"연도·계절·일자",
 "age":정수,
 "narrative":"장면 서술",
 "event_title":"이번 사건 제목",
 "choices":[{"title":"선택지","description":"설명"}],
 "updates":{
   "health":정수,
   "stats":{"근력":정수,"민첩":정수,"체력":정수,"지능":정수,"정신":정수,"감각":정수},
   "skills":{"기술명":"숙련도 또는 단계"},
   "relations":{"인물명":{"호감":정수,"신뢰":정수}},
   "inventory_add":["획득한 물건"],
   "inventory_remove":["잃거나 사용한 물건"],
   "world_notes":["새로운 세계 정세/소문"],
   "log":"이번 행동의 핵심 결과 한 줄"
 },
 "next_prompt":"다음 행동을 유도하는 짧은 문장"
}
알 수 없는 상태는 함부로 변경하지 않는다. updates에는 변경한 항목만 넣어도 된다.`;

function send(res, status, data, type="application/json; charset=utf-8") {
  res.writeHead(status, {"Content-Type": type, "Cache-Control":"no-store", "X-Content-Type-Options":"nosniff"});
  res.end(type.startsWith("application/json") ? JSON.stringify(data) : data);
}
function readBody(req) {
  return new Promise((resolve,reject)=>{
    let body="";
    req.on("data", chunk=>{body+=chunk;if(body.length>1_000_000) reject(new Error("요청이 너무 큽니다."));});
    req.on("end",()=>{try{resolve(JSON.parse(body||"{}"));}catch(e){reject(new Error("JSON 형식이 올바르지 않습니다."));}});
    req.on("error",reject);
  });
}
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,`http://${req.headers.host||"localhost"}`);
  if(req.method==="GET" && url.pathname==="/api/status") return send(res,200,{configured:!!API_KEY,model:MODEL});
  if(req.method==="POST" && url.pathname==="/api/turn"){
    if(!API_KEY) return send(res,503,{error:"서버에 OPENAI_API_KEY가 설정되지 않았습니다. README의 실행 방법을 확인하세요."});
    try{
      const body=await readBody(req);
      const state=body.state||{};
      const history=Array.isArray(body.history)?body.history.slice(-14):[];
      const action=String(body.action||"").slice(0,4000);
      if(!action.trim()) return send(res,400,{error:"행동을 입력해 주세요."});
      const input=[
        {role:"user",content:[{type:"input_text",text:
          "현재 세이브 데이터(JSON):\n"+JSON.stringify(state).slice(0,18000)+
          "\n\n최근 연대기:\n"+history.map(x=>"- "+String(x).slice(0,1200)).join("\n")+
          "\n\n이번 플레이어 행동:\n"+action+
          "\n\n위 행동을 처리하고 현재 세이브에 이어지는 다음 장면을 생성해."}]}
      ];
      const api=await fetch("https://api.openai.com/v1/responses",{
        method:"POST",
        headers:{"Authorization":"Bearer "+API_KEY,"Content-Type":"application/json"},
        body:JSON.stringify({model:MODEL,instructions:SYSTEM,input, max_output_tokens:1800})
      });
      const raw=await api.json();
      if(!api.ok) return send(res,api.status,{error:raw.error?.message||"OpenAI API 요청에 실패했습니다."});
      const output=(raw.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n");
      if(!output) return send(res,502,{error:"AI 응답에 텍스트가 없습니다."});
      let result;
      try{
        const cleaned=output.trim().replace(/^```(?:json)?\s*/i,"").replace(/\s*```$/,"");
        result=JSON.parse(cleaned);
      }catch(e){return send(res,502,{error:"AI 응답을 게임 데이터로 해석하지 못했습니다. 한 번 더 시도해 주세요.",raw:output.slice(0,1200)});}
      return send(res,200,{result,model:MODEL});
    }catch(e){return send(res,500,{error:e.message||"서버 내부 오류"});}
  }
  if(req.method==="GET"){
    let p=url.pathname==="/" ? "/index.html" : decodeURIComponent(url.pathname);
    let full=path.normalize(path.join(ROOT,p));
    if(!full.startsWith(ROOT)) return send(res,403,"Forbidden","text/plain");
    fs.readFile(full,(err,data)=>{
      if(err)return send(res,404,"Not found","text/plain");
      const ext=path.extname(full);
      const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"};
      send(res,200,data,types[ext]||"application/octet-stream");
    });return;
  }
  send(res,405,{error:"허용되지 않은 요청입니다."});
});
server.listen(PORT,()=>console.log(`강호기록 실행 중: http://localhost:${PORT}`));
