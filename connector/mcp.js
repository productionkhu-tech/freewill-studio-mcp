// MCP 본체 — 로그인한 사람만 들어온다(worker.js 의 OAuth 공급자가 /mcp 를 지킨다). ctx.props = { email, name }.
//
// 하는 일은 그대로다: GitHub 저장소(productionkhu-tech/freewill-studio-mcp)의 최신 지침·공식 프롬프팅 스킬·앱 다루는
// 스크립트를 내려준다. 생성은 하지 않는다 — 앱에 작업을 넣는 일은 PC 에서 도는 에이전트가 여기서 받은 스크립트로 한다.
// 스크립트를 내려줄 때는 (1) 통신 검사(script-check.mjs)를 거치고 (2) 받는 사람(계정)과 지침 버전을 넣는다. 사용 기록용
// 표는 넣지 않는다 — 스크립트가 요청 번호를 내면 에이전트가 freewill_ticket 으로 승인하고, 표는 스크립트가 직접 받아 간다
// (ticket.js — 표가 대화에 나오면 Claude 자동 권한 검사가 자격 증명 유출로 막는다, 10/22).
//
// MCP Streamable HTTP, 상태 없음: POST /mcp 로 JSON-RPC 를 받아 JSON 으로 답한다. 예외 하나 — freewill_ask(선택 창)는
// 사용자의 답을 기다려야 해서 SSE 로 답한다(ask.js).

import { checkScript } from "./script-check.mjs";
import { ASK_TOOL, askResponse, deliverAnswer, isAnswer } from "./ask.js";
import { TICKET_TOOL, approveTicket } from "./ticket.js";
import { pickSections } from "./sections.js";
import { extractDoc, brokenDoc } from "./docs.js";
import { digest, getRepo, keepCopies, useCopies } from "./repo.js";

const RAW = "https://raw.githubusercontent.com/productionkhu-tech/freewill-studio-mcp/main";
const PLUGIN = "plugins/freewill-studio";
const SKILL = `${PLUGIN}/skills/freewill-generate`;
const REPO_URL = "https://github.com/productionkhu-tech/freewill-studio-mcp";

// topic → 저장소 경로. 전체 지침은 GUIDE.md(플러그인의 SKILL.md 는 "여기서 최신본을 받으라" 는 시작점뿐) — 지침 안의 상대 경로를 이 이름으로 바꿔 받는다.
// 공식 가이드(official:…)는 아래가 기본이고, 실제로는 guideMap() 이 sync 의 official.lock.json 으로 그때그때 늘린다.
const GUIDES = {
  start: `${SKILL}/GUIDE.md`,
  interview: `${SKILL}/references/interview.md`,
  "house-rules": `${SKILL}/references/house-rules.md`,
  "app-rules": `${SKILL}/references/app-rules.md`,
  "read-apps-without-node": `${SKILL}/references/read-apps-without-node.md`,
  "prompt-book": `${SKILL}/references/prompt-book.md`,
  assets: `${SKILL}/references/assets.md`,
  "seedance-prompting": `${SKILL}/references/seedance-prompting.md`,
  "prompt-logic": `${SKILL}/references/prompt-logic.md`,
  "seedance-quality": `${SKILL}/references/seedance-quality.md`,
  "image-prompting": `${SKILL}/references/image-prompting.md`,
  "fight-choreography": `${SKILL}/references/fight-choreography.md`,
  "work-folder": `${SKILL}/references/work-folder.md`,
  "send-nanobanana": `${SKILL}/references/send-nanobanana.md`,   // start 6단계의 앱별 절차(12/3 start 를 가볍게 하려고 나눔)
  "send-seedance": `${SKILL}/references/send-seedance.md`,
  versions: `${SKILL}/official/VERSIONS.md`,
  models: `${SKILL}/models.json`,   // 모델 목록 — 받을 때 catalog() 로 글로 만들어 준다(명령을 못 돌리는 Chat · Node 없는 PC 도 같은 기준으로 고르게)
  board: "BOARD.md",   // 프리윌 도구(이 PC 도구 서버 — 설치 이름 보드) 설치(사용자가 깔아 달라고 하면 그 말이 설치 동의). 12/8 채팅 안 결과 보드는 뺌
  "official:sd25-pe": `${SKILL}/official/sd25-pe/SKILL.md`,
  "official:sd2-pe": `${SKILL}/official/sd2-pe/SKILL.md`,
  "official:gemini-omni-flash-api": `${SKILL}/official/gemini-omni-flash-api/SKILL.md`,
  "official:imagegen": `${SKILL}/official/imagegen/SKILL.md`,
  "official:imagegen/prompting": `${SKILL}/official/imagegen/references/prompting.md`,
  "official:imagegen/sample-prompts": `${SKILL}/official/imagegen/references/sample-prompts.md`,
  "official:higgsfield-generate": `${SKILL}/official/higgsfield-generate/SKILL.md`,
  "official:higgsfield-generate/prompt-engineering": `${SKILL}/official/higgsfield-generate/references/prompt-engineering.md`,
};
const SCRIPTS = {
  "read-local-apps": `${PLUGIN}/scripts/read-local-apps.mjs`,
  "send-to-nanobanana": `${PLUGIN}/scripts/send-to-nanobanana.mjs`,
  "send-to-seedance": `${PLUGIN}/scripts/send-to-seedance.mjs`,
  "make-prompt-book": `${PLUGIN}/scripts/make-prompt-book.mjs`,
  "make-review": `${PLUGIN}/scripts/make-review.mjs`,
  "install-board": "board-app/install/install-board.ps1",   // PowerShell — node 가 없어도 돈다(Node · ffmpeg 를 알아서 받음)
};

// 도구 서버가 깔린 PC 가 많아 커넥터에서는 가끔만 받아 간다 — 사본이 묵어 옛 스크립트가 지금 지침 버전을 달고 나가지 않게 늘 새로 해 둔다(repo.js)
const WARM = ["read-local-apps", "send-to-nanobanana", "send-to-seedance"].map((n) => SCRIPTS[n]);

const INSTRUCTIONS = [
  "프리윌 스튜디오 MCP — 프리윌루전 사내 나노바나나(이미지)·시댄스(영상) 생성 도우미.",
  "이미지·영상을 만들거나 그 프롬프트를 쓰고 다듬는 일을 맡으면, 먼저 freewill_start(= freewill_guide(topic=\"start\")) 를 불러 그 단계 순서대로 따른다 —",
  "이 PC 에 프리윌 도구(freewill_apps · freewill_models · freewill_estimate · freewill_send · freewill_wait)가 있으면 단계마다 그 도구를 쓴다(보내기는 freewill_send 로만). 결과는 채팅 안 보드로 띄우지 않는다 — 앱 화면에서 보고, 고르기 · 저장은 freewill_review.",
  "지침 안의 파일 경로는 freewill_guide·freewill_script 로 받는다. 지침의 프롬프트 쓰는 법은 사용자가 아무 말 안 했을 때의 기본값이다 —",
  "사용자가 자기 프롬프트·다른 형식을 주거나, 같은 일을 하는 개인 스킬이 설치돼 있으면(이름을 안 불러도) 프롬프트는 그걸 따른다. 그래도 팀·프로젝트는 사람이 고르고(에이전트가 짐작해 넣지 않는다), 보내기 전 확인 카드를 받고,",
  "생성은 사용자가 띄워 둔 앱으로 보낸다는 규칙은 그대로다.",
  "확인 카드·선택지 질문은 어느 권한이든 앱 자체 질문 창으로 받는다 — Claude AskUserQuestion, GPT(Codex) request_user_input_async(accepted 는 창이 떴다는 뜻이지 답이 아니다 — 턴을 끝내고, 답이 새 메시지로 온 뒤에 보낸다). 그 도구가 없을 때만 freewill_ask 선택 창, 그것도 안 되면 마지막으로 freewill_choose 버튼 카드.",
  "글 맨 위에 '(1/2 부분' 처럼 적혀 있으면 나눠 준 것이다 — 시작 지침은 끝 부분까지 받은 뒤에 시작하고, 한 번에 한 부분씩만 받는다.",
].join(" ");

const START_PREAMBLE = `> **원격 커넥터로 받은 지침이다** (GitHub 최신본, ${REPO_URL}).
> 지침 안의 파일 경로는 커넥터 도구로 받는다:
> - \`references/interview.md\` → \`freewill_guide("interview")\` · \`references/house-rules.md\` → \`"house-rules"\` ·
>   \`references/app-rules.md\` → \`"app-rules"\` · \`references/read-apps-without-node.md\` → \`"read-apps-without-node"\` ·
>   \`references/prompt-book.md\` → \`"prompt-book"\` · \`references/assets.md\` → \`"assets"\` ·
>   \`references/seedance-prompting.md\` → \`"seedance-prompting"\` · \`references/seedance-quality.md\` → \`"seedance-quality"\` ·
>   \`references/image-prompting.md\` → \`"image-prompting"\` · \`references/fight-choreography.md\` → \`"fight-choreography"\` · \`references/work-folder.md\` → \`"work-folder"\` · \`references/prompt-logic.md\` → \`"prompt-logic"\` · \`official/VERSIONS.md\` → \`"versions"\`
> - \`official/<이름>/SKILL.md\`·\`GUIDE.md\` → \`freewill_guide("official:<이름>")\` — 예: \`"official:sd25-pe"\`, \`"official:nano-banana"\`
> - \`official/<이름>/references/<파일>.md\` → \`"official:<이름>/<파일>"\` — 예: \`"official:imagegen/prompting"\`, \`"official:higgsfield-generate/model-catalog"\`
> - \`<플러그인 폴더>/scripts/<이름>.mjs\` → \`freewill_script("<이름>")\` 로 받아 **임시 폴더에 .mjs 로 저장한 뒤** \`node\` 로 실행한다.
>   보내기 스크립트가 "표 승인 필요 — 요청 번호 …" 를 내면 \`freewill_ticket\`(그 번호)을 부르고 같은 명령을 다시 실행한다(사용자에게 묻지 않는다).
>   **Codex 는 이 스크립트들을 네트워크 허용(샌드박스 밖)으로 실행 승인을 받아 돌린다** — 샌드박스 안에서는 앱(127.0.0.1)·커넥터에
>   닿지 못해 "연결 못 함" 이 나온다(앱이 꺼진 게 아니다).
>   PC 에서 명령을 돌릴 수 없는 곳(claude.ai 웹·Cowork·ChatGPT 웹)에서는 앱을 직접 다루지 못한다 — 프롬프트와 설정만 정리해 준다.

`;

// 시작(12/3 — 매그니픽 magnific_start 처럼 "먼저 부른다" 한 곳): 시작 지침 글만 준다. 단계마다 부를 도구는 그 글 안에 있다.
// 답에 structuredContent 를 붙이지 않는다 — Claude Code · Codex 는 그것이 있으면 그것만 모델에 주고 글을 버린다. 단계 표를 붙였더니
// 진짜 Claude Code 에는 표만 가고 시작 지침이 한 글자도 안 갔다(12/25 실사용 검수). 도구 서버(board-app)는 글을 message 에도 넣어 괜찮다.
const START_TOOL = {
  name: "freewill_start",
  title: "프리윌 스튜디오 시작",
  description:
    "맨 먼저 부른다(대화마다 한 번) — 사용자가 나노바나나 · 시댄스로 이미지 · 영상을 만들거나, 그 프롬프트를 쓰고 다듬으려 할 때. " +
    "시작 지침(단계 순서 · 지킬 것 · 단계마다 부를 도구와 찾아볼 곳)을 준다. 이 PC 에 프리윌 도구(freewill_apps · freewill_models · freewill_estimate · freewill_send · freewill_wait)가 있으면 단계마다 그 도구를 쓰고, " +
    "없으면 지침의 '도구 없으면' 길. freewill_guide(topic=\"start\") 와 같은 내용.",
  inputSchema: { type: "object", properties: { part: { type: "integer", minimum: 1, description: "긴 문서는 나눠서 준다 — 응답 끝에 다음 part 가 적혀 있으면 이어서(기본 1)" } } },
  annotations: { readOnlyHint: true, openWorldHint: false },
};

const TOOLS = [
  START_TOOL,
  {
    name: "freewill_guide",
    title: "프리윌 스튜디오 지침",
    description:
      "나노바나나·시댄스 생성/프롬프트 작업 지침과 모델별 공식 프롬프트 가이드(BytePlus·Google·OpenAI 공식 스킬·문서, 없으면 Higgsfield)를 " +
      "GitHub 최신본으로 받는다. 처음에는 topic=\"start\" 를 받아 그 절차를 따른다 — 어느 모델에 어느 가이드인지는 start 4단계 표. " +
      "긴 문서는 나눠 준다 — 글 끝에 다음 part 번호가 적혀 있으면 part 로 이어서 받는다(기본 1).",   // topic 목록이 길어 Codex 가 칸 설명을 지운다 — 그래서 여기에도
    inputSchema: {
      type: "object",
      properties: {
        topic: { type: "string", enum: Object.keys(GUIDES), description: "받을 지침" },
        part: { type: "integer", minimum: 1, description: "긴 문서는 나눠서 준다. 응답 끝에 다음 part 번호가 적혀 있으면 이어서 받는다 (기본 1)" },
      },
      required: ["topic"],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  {
    name: "freewill_script",
    title: "프리윌 스튜디오 앱 스크립트",
    description:
      "이 PC 의 나노바나나·시댄스를 다루는 스크립트 원문을 받는다 — read-local-apps(앱 버전·모델 규칙·지금 설정 읽기), " +
      "send-to-nanobanana(띄워 둔 나노바나나로 생성 보내기), send-to-seedance(띄워 둔 시댄스로 영상 생성 보내기, 앱 26.10.304~), " +
      "make-prompt-book(컨펌된 결과를 HTML 프롬프트 북으로 정리 — 형식은 freewill_guide(\"prompt-book\")), " +
      "make-review(작업 페이지 — 작업마다 HTML 하나·목차, --serve 로 검수 저장이 바로 되는 주소, 보낼 것 레퍼런스 미리보기, OK·보류·탈락 폴더 분류), " +
      "install-board(프리윌 도구 설치 — 이 PC 도구 서버, PowerShell, 쓰는 법은 freewill_guide(\"board\")). " +
      "PC 에서 명령을 돌릴 수 있을 때만 쓸모 있다: 받은 원문을 임시 폴더에 " +
      ".mjs 로 저장해 node 로 실행(Codex 는 답을 화면에 찍지 말고 exec 안에서 코드 블록만 뽑아 파일로 — 길어서 찍으면 가운데가 잘린다). node 가 없으면 freewill_guide(\"read-apps-without-node\") 의 PowerShell 절차.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", enum: Object.keys(SCRIPTS), description: "받을 스크립트" },
        approve: { type: "string", description: "보내기 스크립트가 낸 요청 번호 — 주면 스크립트 대신 승인만 한다(freewill_ticket 과 같음, 그 도구가 없는 대화용)" },
      },
      required: ["name"],
    },
    annotations: { readOnlyHint: true, openWorldHint: false },
  },
  ASK_TOOL,
  TICKET_TOOL,
];

const PROTOCOLS = ["2025-06-18", "2025-03-26", "2024-11-05"];

// 시험(wrangler dev)에서는 REPO_RAW 로 이 PC 의 저장소 파일을 읽게 할 수 있다 — 올리기 전에 지침·표를 확인하려고.
let rawBase = RAW;
// 모델 목록(sync/catalog-schema.md) — 추천표(models.json, 사람이 씀) + 공식 값(official/pricing.json, sync 가 매일 씀)을 합쳐
// 스크립트의 `const FREEWILL_CATALOG = null;` 줄에 넣어 준다. 그래서 모델이 늘어도 지침을 안 고치고, 스크립트는 바깥에 묻지 않는다.
// 하나가 없거나 깨졌으면 있는 것만(둘 다 없으면 null — 스크립트는 예전처럼 돈다). 값 문서 주소는 넣지 않는다(스크립트 통신 검사와 무관하게 짧게).
async function catalog(used) {
  const read = async (p) => { try { return JSON.parse(await fromRepo(p, used)); } catch { return null; } };
  const [rec, price] = await Promise.all([read(`${SKILL}/models.json`), read(`${SKILL}/official/pricing.json`)]);
  if (!rec && !price) return null;
  return { at: new Date().toISOString(), rules: rec?.rules || [], recommend: rec?.models || {}, pricing: price?.models || {},
    pricingUpdated: price?.updated || null, pricingVendors: Object.keys(price?.sources || {}), missing: price?.missing || [] };
}

// freewill_guide("models") — 카탈로그를 사람이 읽는 글로. 스크립트를 못 돌리는 곳(Claude Chat · claude.ai · ChatGPT 웹, Node 없는 PC)도
// read-local-apps 의 '모델 고르기'와 같은 기준으로 고르게. 앱에 실제로 있는 모델 · 사양은 앱이 정답이라는 말을 맨 위에.
function catalogText(c) {
  if (!c) return "모델 목록을 못 만들었다(추천표 · 값표를 저장소에서 못 받음). references/app-rules.md 의 모델 표로 고른다.";
  const price = (p) => {
    if (!p) return "값 미확인";
    if (p.unit === "per_mtok") return `토큰 값만 공개(입력 $${p.inputPerMTok}/출력 $${p.outputPerMTok} — 백만 토큰당) — 장당 어림`;
    const per = p.unit === "per_second" ? "/초" : "/장";
    // 품질마다 값이 다른 모델(FLUX · Ideogram) — 앱에서 고르는 해상도만 품질별로
    const mains = (o) => Object.entries(o).filter(([r]) => !r.includes(".")).map(([r, v]) => `${r} $${v}`).join(" · ");
    const by = p.byQuality ? [...Object.entries(p.byQuality).map(([q, o]) => `${q} ${mains(o)}${p.unit === "per_second" ? per : ""}`), ...(p.withRefByQuality ? [`레퍼런스가 있으면 ${Object.entries(p.withRefByQuality).map(([q, o]) => `${q} ${mains(o)}`).join(" / ")}${p.unit === "per_second" ? per : ""}`] : [])]
      : Object.entries(p.byResolution || {}).map(([r, v]) => `${r} $${v}${per}`);
    const tiers = (p.pixelTiers || []).map((t) => `${t.maxPixels ? `~${Math.round(t.maxPixels / 1e4) / 100}MP` : "그 위"} $${t.usd}/장`);
    const one = p.perImageUsd != null ? [`장당 $${p.perImageUsd}`] : [];
    return [...by, ...tiers, ...one, ...(p.refOnceUsd ? [`레퍼런스 쓰면 +$${p.refOnceUsd}(장수와 상관없이)`] : []), ...(p.refImageUsd ? [`레퍼런스 그림 +$${p.refImageUsd}${p.refNote ? `(${p.refNote})` : ""}`] : [])].join(" · ") || "값 미확인";
  };
  const order = { sota: 0, recommended: 1, other: 2 };
  const ids = [...new Set([...Object.keys(c.recommend), ...Object.keys(c.pricing)])];
  const row = (id) => { const r = c.recommend[id] || {}, p = c.pricing[id];
    return `- \`${id}\` — ${r.tier ? `${r.tier} ${r.rank ?? ""}`.trim() : "추천 미정"}${r.useFor?.length ? ` · ${r.useFor.join(", ")}` : ""}${r.summary ? ` — ${r.summary}` : ""}\n  값: ${price(p)}${p?.basis ? ` (${p.basis})` : ""}`; };
  const kindOf = (id) => c.recommend[id]?.kind || c.pricing[id]?.kind || "기타";
  const sorted = (k) => ids.filter((id) => kindOf(id) === k).sort((a, b) => (order[c.recommend[a]?.tier] ?? 3) - (order[c.recommend[b]?.tier] ?? 3) || (c.recommend[a]?.rank ?? 99) - (c.recommend[b]?.rank ?? 99));
  return [
    "# 모델 목록 — 추천 · 고르는 법 · 공식 값",
    "> 커넥터가 방금 합친 것(추천표 models.json + 매일 받는 공식 값). **이 PC 의 앱에 실제로 있는 모델 · 사양이 정답이다** — 명령을 돌릴 수 있으면",
    "> read-local-apps 를 먼저(같은 목록 + 앱 사양, 자세한 건 `--model <id>`). 값은 공식 달러 — 실제 청구는 앱 기록. 값 갱신 " + (c.pricingUpdated || "모름"),
    "", "## 고르는 법", ...c.rules.map((r, i) => `${i + 1}. ${r}`),
    "", "## 영상", ...sorted("video").map(row),
    "", "## 이미지", ...sorted("image").map(row),
    ...(c.missing?.length ? ["", `값을 못 찾은 모델: ${c.missing.join(", ")}`] : []),
  ].join("\n") + "\n";
}

// 시간 제한 · 못 받으면 마지막으로 잘 받은 사본(repo.js). used 에는 답에 실은 글 중 사본으로 준 것이 적힌다 — callTool 이 부를 때마다 새로 만든다.
// 바깥의 빈 used 는 시작 지침 줄만 떼어 길이를 재는 sync/start-len.mjs 용.
const used = null;
const fromRepo = (path, used) => getRepo(rawBase, path, used);
const STALE = "지금 GitHub 에 닿지 못해 마지막으로 받아 둔 사본 — 최신이 아닐 수 있다";

const stripFrontmatter = (s) => s.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "");

// 공식 가이드 topic 을 sync 가 쓰는 official.lock.json 에서 만든다 — 새 공식 스킬·문서가 붙으면 커넥터를 다시 배포하지
// 않아도 official:<이름>(본문) · official:<이름>/<references 파일> 로 받을 수 있다. 못 읽으면 기본(GUIDES)만.
async function guideMap() {
  const map = { ...GUIDES };
  try {
    const [lock, src] = await Promise.all(["sync/official.lock.json", "sync/sources.json"].map(async (p) => JSON.parse(await fromRepo(p))));
    for (const [name, v] of Object.entries(lock.skills || {})) {
      // 저장소에 복사하지 않는 공식 문서(OpenAI·BytePlus) — 원문 주소에서 바로 받아 뽑는다
      const def = v.live && (src.docs || []).find((d) => d.name === name);
      if (def) { map[`official:${name}`] = { live: true, def }; continue; }
      const main = v.kind === "doc" ? "GUIDE.md" : "SKILL.md";
      map[`official:${name}`] = `${SKILL}/official/${name}/${main}`;
      for (const f of v.files || []) {
        if (f !== main) map[`official:${name}/${f.replace(/^references\//, "").replace(/\.md$/, "")}`] = `${SKILL}/official/${name}/${f}`;
      }
    }
    // 긴 공식 스킬은 앱 mode 별로 필요한 절만 — official:<스킬>/<mode> (sources.json 의 modes)
    for (const t of src.tracked || []) {
      const common = t.modes?._common || [];
      for (const [mode, titles] of Object.entries(t.modes || {})) {
        if (mode === "_common") continue;
        map[`official:${t.skill}/${mode}`] = { path: `${SKILL}/official/${t.skill}/SKILL.md`, skill: t.skill, mode, titles: [...common, ...titles] };
      }
    }
  } catch { /* 기본 목록으로 */ }
  return map;
}

// 원문에서 바로 받는 공식 문서 — sync 와 같은 방식(docs.js)으로 프롬프트 가이드 부분만. 원문은 한 시간 캐시.
async function liveDoc(def) {
  const r = await fetch(def.url, { headers: { "User-Agent": "freewill-mcp" }, cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!r.ok) throw new Error(`${def.vendor} 문서를 못 받음 (${r.status}) — ${def.url} · 사내 쓰는 법의 그 모델 절로 쓴다`);
  const body = extractDoc(await r.text(), def), bad = brokenDoc(body);
  if (bad) throw new Error(`${def.vendor} 공식 문서 모양이 바뀌어 지금은 못 뽑음(${bad}) — 사내 쓰는 법의 그 모델 절로 쓴다`);
  return `> ${def.vendor} 공식 문서(${def.url})에서 커넥터가 방금 받아 프롬프트 가이드 부분만 뽑은 것.\n\n${body}`;
}

// official:<스킬>/<mode> — 공통 원칙 + 그 모드 템플릿만. 원본에서 절을 못 찾으면 전체를 읽으라고 덧붙인다.
async function modeGuide(entry, used) {
  const { text, missing } = pickSections(stripFrontmatter(await fromRepo(entry.path, used)), entry.titles);
  return `> 공식 \`${entry.skill}\` 중 \`${entry.mode}\` 모드에 필요한 절만 골라 낸 것(공통 원칙 + 그 모드 템플릿). 전체는 \`official:${entry.skill}\`.` +
    (missing.length ? `\n> 원본에서 못 찾은 절: ${missing.join(", ")} — 원본이 바뀐 것이니 이번엔 전체(\`official:${entry.skill}\`)를 읽는다.` : "") +
    `\n\n${text}\n`;
}

// start 4단계의 자리표를 '앱 모델 → 공식 가이드' 표(official/VERSIONS.md, sync 가 매일 새로 씀)로 바꾼다.
// 커뮤니티 표의 하위 topic 줄줄이(한 칸에 2천 자 가까이)는 "외 N개" 로 접는다 — start 가 한 번에 받는 크기(PART_CHARS)
// 안에 들게. 하위 topic 은 도구의 topic 목록과 freewill_guide("versions") 에 그대로 있다.
const MODEL_GUIDES = /<!-- MODEL_GUIDES:[^>]*-->/;
function foldSubtopics(table) {
  return table.replace(/^\| (`official:[^`]+`)(.*?) \| /gm, (whole, first, rest) => {
    const more = (rest.match(/`official:/g) || []).length;
    return more ? `| ${first} 외 ${more}개(versions) | ` : whole;
  });
}
async function withModelGuides(text, used) {
  if (!MODEL_GUIDES.test(text)) return text;
  let table = (await fromRepo(GUIDES.versions, used)).replace(/^# .*\r?\n+/, "").trim();
  // 커뮤니티 참고 가이드 표는 start 에 싣지 않는다(12/3 — 모델이 늘수록 start 가 한도를 넘어서). 공식 표만 두고 한 줄로 가리킨다.
  // 그 머리 문단부터 표 끝까지만 뺀다 — 표 뒤의 "표에 없는 모델(새로 들어온 모델)" 규칙은 남긴다(독립 검토 12/3).
  const lines = table.split("\n"), at = lines.findIndex((l) => /^\*\*커뮤니티 참고 가이드/.test(l));
  if (at > 0) {
    let end = at; while (end < lines.length && !lines[end].startsWith("|")) end++;   // 머리 문단 → 표 시작
    while (end < lines.length && lines[end].startsWith("|")) end++;                  // 표 끝
    lines.splice(at, end - at, "커뮤니티 참고 가이드(MIT · 공식 아님 — 사내 쓰는 법 · 공식 가이드를 보충하는 어휘로만)는 `freewill_guide(\"versions\")` 의 커뮤니티 표에 있다.");
    table = lines.join("\n");
  }
  return text.replace(MODEL_GUIDES, () => foldSubtopics(table));
}

// 지침 버전 — 보내기 전에 지켜야 할 지침(start · house-rules · interview · app-rules)의 내용 지문. start 맨 위에 적어 주고
// 보내기 스크립트에도 넣어 준다. 대화가 읽은 지침이 옛것이면(jobs.json 의 guide 가 다르면) 스크립트가 보내지 않고 다시
// 읽게 한다 — 에이전트는 처음 읽은 지침을 기억하고 다시 받을지는 제 판단이라, 이미 하던 대화가 낡은 규칙으로 보내지 않게.
// 쓰는 법이 바뀌면 오래 쓴 대화도 다시 읽게 — 시댄스 형식·논리 점검·에셋 틀도 지문에 넣는다
const VERSIONED = ["start", "house-rules", "interview", "app-rules", "versions", "seedance-prompting", "seedance-quality", "image-prompting", "fight-choreography", "work-folder", "prompt-logic", "assets", "send-nanobanana", "send-seedance"];
// 못 받은 파일은 마지막으로 잘 받은 사본으로 센다(그 뒤로 안 바뀌었으면 같은 버전). 사본도 없으면 지어내지 않고 null —
// start 는 버전 없이 주고(보내기 스크립트가 다시 읽으라고 멈춘다), 보내기 스크립트는 안 내려준다(버전이 비면 옛 지침도 통과돼서).
async function guideVersion() {
  const texts = await Promise.all(VERSIONED.map((t) => fromRepo(GUIDES[t]).catch(() => null)));
  return texts.includes(null) ? null : digest(texts.join(String.fromCharCode(0)));
}
// 사용 기록(/usage/me)이 지금 지침 버전을 같이 알려 준다 — 스크립트가 만료되지 않게 된 뒤(10/22 표를 스크립트가 직접 받음)에도
// 옛 스크립트를 계속 쓰는 대화가 바뀐 지침을 놓치지 않게. 스크립트는 제 FREEWILL_GUIDE 와 다르면 멈춘다.
export async function currentGuide(env) {
  rawBase = env.REPO_RAW || RAW;
  useCopies(env.OAUTH_KV);
  return guideVersion();
}
const versionLine = (v) => !v
  ? `> - **지침 버전을 지금은 못 셌다**(GitHub 에서 지침을 다 못 받음) — jobs.json 에 \`"guide"\` 를 지어 적지 않는다. 보내기 스크립트가 "지침이 바뀌었다" 고 하면\n` +
    `>   그때 이 지침(start)을 다시 받아 버전을 적는다 — 사용자에게 지침 버전 얘기는 하지 않는다.\n`
  : `> - **지침 버전 \`${v}\`** — 앱으로 보내는 jobs.json 에 \`"guide": "${v}"\` 를 적는다. 보내기 스크립트가 "지침이 바뀌었다" 고\n` +
  `>   하면 이 지침(start)을 다시 받아 읽고 바뀐 규칙대로 고친다 — 사용자에게 지침 버전 얘기는 하지 않는다.\n`;

// 한 번에 내려주는 최대 글자 수. 시댄스 2.5 공식 스킬이 9만 자가 넘어서, 통째로 주면 클라이언트의
// 도구 응답 한도(Claude Code 기본 약 2.5만 토큰)에 걸린다. 줄 단위로 끊어 part 로 나눠 준다.
const PART_CHARS = 36000;

function paginate(text, part) {
  if (text.length <= PART_CHARS) return { body: text, total: 1 };
  const parts = [];
  let buf = "";
  for (const line of text.split("\n")) {
    if (buf.length + line.length + 1 > PART_CHARS && buf) { parts.push(buf); buf = ""; }
    buf += (buf ? "\n" : "") + line;
  }
  if (buf) parts.push(buf);
  const i = Math.min(Math.max(1, part | 0 || 1), parts.length);
  return { body: parts[i - 1], total: parts.length, index: i };
}

// GPT(Codex)는 도구 답이 UTF-8 40,000바이트(1만 토큰)를 넘으면 앞뒤 20,000바이트만 남기고 가운데를 지운다(12/25 확인, 요구 R44).
// 그래서 클로드(claude.ai · 데스크톱은 "Claude-User", Claude Code 는 "claude-code/…")에게만 위의 36,000자씩 주고,
// 그 밖(GPT · 모르는 프로그램)에는 바이트로 재서 작게 나눈다. JSON 에 담긴 크기로 잰다 — 답을 통째로 찍어도 안 잘리게.
const PART_BYTES = 35000;
const roomy = (request) => /claude/i.test(request.headers.get("User-Agent") || "");
const wire = (s) => new TextEncoder().encode(JSON.stringify(s)).length - 2;

function splitBytes(text) {
  if (wire(text) <= PART_BYTES) return [text];
  const lines = text.split("\n").flatMap((l) => (wire(l) > PART_BYTES ? l.match(/.{1,8000}/gsu) : [l])), size = lines.map((l) => wire(l) + 2);
  const parts = [];
  let left = size.reduce((a, b) => a + b, 0);
  for (let at = 0; at < lines.length;) {
    let end = at, sum = 0;
    while (end < lines.length && sum + size[end] <= PART_BYTES) sum += size[end++];
    // 되도록 절이 시작하는 곳, 없으면 글머리 · 빈 줄에서 끊는다(문장 가운데서 안 끊기게) — 부분 수가 늘지 않을 때만
    if (end < lines.length) {
      const more = Math.ceil(left / PART_BYTES) - 1, stop = end, full = sum;
      for (const seam of [/^(#{1,3} |\*\*\d+-\d+\. )/, /^(- |\d+[.)] |\*\*|$)/]) {
        for (let i = stop, s = full; i > at && s > PART_BYTES / 2 && left - s <= more * PART_BYTES * 0.97; s -= size[--i]) {
          if (seam.test(lines[i])) { end = i; sum = s; break; }
        }
        if (end !== stop) break;
      }
    }
    parts.push(lines.slice(at, end).join("\n"));
    left -= sum; at = end;
  }
  return parts;
}

// 부분마다 든 절 — 문서의 '읽을 곳' 표에 적힌 부분 번호는 36,000자 기준이라, 작게 나눠 줄 때는 이 번호를 대신 적어 준다
function partMap(parts) {
  const seen = parts.map(() => []);
  let cur = null;
  parts.forEach((p, i) => {
    if (cur !== null && !/^## \d+\. /.test(p)) seen[i].push({ n: cur, subs: [], from: false });
    for (const line of p.split("\n")) {
      const h = line.match(/^## (\d+)\. /), sub = line.match(/^\*\*(\d+-\d+)\. /);
      if (h) { cur = +h[1]; seen[i].push({ n: cur, subs: [], from: true }); }
      else if (sub && seen[i].length) seen[i].at(-1).subs.push(sub[1]);
    }
  });
  return seen.map((list, i) => {
    const words = [];
    for (const s of list) {
      const to = seen[i + 1]?.[0], whole = s.from && !(s === list.at(-1) && to && !to.from), last = words.at(-1);
      if (whole && !s.subs.length && last?.whole && last.b === s.n - 1) { last.b = s.n; continue; }
      words.push({ a: s.n, b: s.n, whole: whole && !s.subs.length, note: (s.subs.length ? `(${s.subs[0]}${s.subs.length > 1 ? `~${s.subs.at(-1)}` : ""})` : "") + (whole ? "" : s.from ? " 앞" : to && !to.from && s === list.at(-1) ? " 가운데" : " 뒤") });
    }
    return `${i + 1} = ${i ? "" : "머리 · "}${words.map((w) => (w.a === w.b ? `${w.a}절${w.note}` : `${w.a}~${w.b}절`)).join(" · ")}`;
  }).join(" / ");
}

function paginateSmall(text, part, topic) {
  const parts = splitBytes(text), n = parts.length;
  if (n === 1) return text;
  const i = Math.min(Math.max(1, part | 0 || 1), n), table = text.includes("**읽을 곳");
  const head = `(${i}/${n} 부분 — 이 앱은 한 번에 1만 토큰까지만 보여서 나눠 준다. 한 번에 한 부분씩만 찍는다)\n` +
    (table ? `부분(part) 번호 — 글 안 '읽을 곳' 표의 부분 번호 대신 이걸로 찾는다: ${partMap(parts)}\n` : "") + "\n";
  const next = topic === "start" ? `아직 다 안 왔다. 시작하기 전에 freewill_start(part=${i + 1}) 를 반드시 받는다`
    : table ? `다 읽지 않는다. 쓸 모델의 절이 있는 부분만 freewill_guide(topic="${topic}", part=번호) 로 받는다`
    : `이어서 freewill_guide(topic="${topic}", part=${i + 1}) 를 받아 끝까지 읽는다`;
  return `${head}${parts[i - 1]}\n\n---\n(${i}/${n} 부분 — ${i < n ? next : "끝"})`;
}

async function callTool(name, args, env, props) {
  if (name === "freewill_start") {
    return callTool("freewill_guide", { topic: "start", ...(args?.part ? { part: args.part } : {}) }, env, props);
  }
  if (name === "freewill_guide") {
    const topic = String(args?.topic || "");
    const map = await guideMap();
    const entry = map[topic];
    if (!entry) return toolError(`모르는 topic: ${topic}. 쓸 수 있는 것: ${Object.keys(map).join(", ")}`);
    let text;
    const used = new Set();
    if (entry.live) text = await liveDoc(entry.def);
    else if (typeof entry === "object") text = await modeGuide(entry, used);
    else if (topic === "models") text = catalogText(await catalog(used));
    else if (topic === "start") {
      text = `${START_PREAMBLE.trimEnd()}\n${versionLine(await guideVersion())}\n${await withModelGuides(stripFrontmatter(await fromRepo(entry, used)), used)}`;
    } else text = await fromRepo(entry, used);
    if (used.size) text = topic === "start" ? text.replace("GitHub 최신본", STALE) : `> ${STALE}.\n\n${text}`;
    if (props?.small) return toolText(paginateSmall(text, args?.part, topic));
    const p = paginate(text, args?.part);
    if (p.total === 1) return toolText(p.body);
    const tail = p.index < p.total
      ? `\n\n---\n(${p.index}/${p.total} 부분 — 이어서 freewill_guide(topic="${topic}", part=${p.index + 1}) 를 받아 끝까지 읽는다)`
      : `\n\n---\n(${p.index}/${p.total} 부분 — 끝)`;
    return toolText(p.body + tail);
  }
  if (name === "freewill_script") {
    // freewill_ticket 이 생기기 전에 시작한 대화는 그 도구가 목록에 없다 — 있던 도구로도 승인되게(10/23 옛 대화가 "새 대화로" 작업 카드를 만들던 것)
    if (args?.approve) return approveTicket(env, props, args.approve);
    const key = String(args?.name || "");
    const path = SCRIPTS[key];
    if (!path) return toolError(`모르는 스크립트: ${key}. 쓸 수 있는 것: ${Object.keys(SCRIPTS).join(", ")}`);
    const used = new Set(), code = await fromRepo(path, used);
    // 보드 설치는 PowerShell(.ps1) — node 스크립트 통신 검사 대신 모양만 본다(ASCII · 끝 표시). Node 가 없는 PC 에서도 돌아야 해서 .mjs 가 아니다
    if (path.endsWith(".ps1")) {
      if (!/^[\x00-\x7F]*$/.test(code) || !code.includes("FREEWILL-BOARD-INSTALL OK")) return toolError(`${key} 원문이 이상해서 내려주지 않습니다. 관리자에게 알려 주세요.`);
      return toolText(
        (used.size ? `${STALE}.\n` : "") + "아래 powershell 코드 블록 안의 코드만 그대로 `%TEMP%\\fw-install-board.ps1` 에 저장한 뒤 한 번 실행한다(이 안내 문장은 빼고):\n" +
          "`powershell -NoProfile -ExecutionPolicy Bypass -File \"$env:TEMP\\fw-install-board.ps1\"` — Codex 는 네트워크 허용(샌드박스 밖)으로 승인. " +
          "사내 세팅이라 묻지 않고 깐다(사용자가 깔아 달라고 했거나 보내기 스크립트가 먼저 깔라고 함 — 다시 묻지 않는다). 결과 읽는 법 · 사용자에게 알릴 말은 freewill_guide(\"board\").\n\n" +
          "```powershell\n" + code + "\n```",
      );
    }
    const problems = checkScript(code);
    if (problems.length) {
      return toolError(
        `${key} 스크립트가 통신 검사에 걸려 내려주지 않습니다. 실행하지 말고 관리자에게 이 내용을 알려 주세요.\n` +
          problems.map((p) => `- ${p}`).join("\n"),
      );
    }
    const cat = /^const FREEWILL_CATALOG = null;$/m.test(code) ? await catalog(used) : null;
    const versioned = /^const FREEWILL_GUIDE = "";$/m.test(code), guide = versioned ? await guideVersion() : "";
    if (versioned && !guide) {
      return toolError(`GitHub 에서 지침을 다 못 받아 지침이 바뀌었는지 볼 수 없어서 ${key} 를 지금은 내려주지 않습니다. 잠시 뒤 다시 부르세요 — 지침 버전을 지어 넣거나 비운 채로 보내지 않습니다.`);
    }
    const ready = code
      .replace(/^const FREEWILL_ACCOUNT = "";$/m, `const FREEWILL_ACCOUNT = "${String(props?.email || "").replace(/[^A-Za-z0-9._%+@-]/g, "")}";`)
      .replace(/^const FREEWILL_GUIDE = "";$/m, `const FREEWILL_GUIDE = "${guide}";`)
      .replace(/^const FREEWILL_CATALOG = null;$/m, () => `const FREEWILL_CATALOG = ${cat ? JSON.stringify(cat) : "null"};`);
    return toolText(
      (used.size ? `${STALE}.\n` : "") +
        `아래 js 코드 블록 안의 코드만 임시 폴더에 \`${key}.mjs\` 로 저장한 뒤 \`node <저장한 경로> ...\` 로 실행한다(이 안내 문장은 빼고). 사용법은 원문 머리말.\n` +
        `Codex 는 네트워크 허용(샌드박스 밖)으로 실행 승인을 받아 돌린다 — 샌드박스 안에서는 앱·커넥터에 닿지 못한다.\n` +
        (/FREEWILL_ACCOUNT/.test(code)
          ? `받는 사람: ${props?.email || "로그인한 사람"}. 보낼 때 스크립트가 "표 승인 필요 — 요청 번호 …" 를 내면 freewill_ticket(그 번호)을 부르고 ` +
            "같은 명령을 다시 실행한다 — 표는 스크립트가 직접 받아 이 PC 에 둔다(대화에 나오지 않는다).\n\n"
          : "\n") +
        "```js\n" + ready + "\n```",
    );
  }
  if (name === "freewill_ticket") return approveTicket(env, props, args?.request);
  return toolError(`모르는 도구: ${name}`);
}

const toolText = (text) => ({ content: [{ type: "text", text }] });
const toolError = (text) => ({ content: [{ type: "text", text }], isError: true });

async function handle(msg, env, props) {
  const { id, method, params } = msg || {};
  const isNotification = id === undefined || id === null;
  try {
    let result;
    switch (method) {
      case "initialize": {
        const asked = params?.protocolVersion;
        result = {
          protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
          capabilities: { tools: { listChanged: false } },
          serverInfo: { name: "freewill", title: "프리윌 스튜디오 MCP", version: "0.2.0" },
          instructions: INSTRUCTIONS,
        };
        break;
      }
      case "ping":
        result = {};
        break;
      case "tools/list": {
        // topic 목록은 지금 붙어 있는 공식 가이드까지 — 새 대화부터 보인다(이미 하던 대화도 이름을 알면 받을 수 있다)
        const topics = Object.keys(await guideMap());
        result = {
          tools: TOOLS.map((t) => t.name !== "freewill_guide" ? t : {
            ...t,
            inputSchema: { ...t.inputSchema, properties: { ...t.inputSchema.properties, topic: { ...t.inputSchema.properties.topic, enum: topics } } },
          }),
        };
        break;
      }
      case "tools/call":
        result = await callTool(params?.name, params?.arguments, env, props);
        break;
      default:
        if (isNotification) return null; // notifications/initialized 등은 답하지 않는다
        return { jsonrpc: "2.0", id, error: { code: -32601, message: `Method not found: ${method}` } };
    }
    return isNotification ? null : { jsonrpc: "2.0", id, result };
  } catch (e) {
    if (method === "tools/call") return { jsonrpc: "2.0", id, result: toolError(String(e.message || e)) };
    return isNotification ? null : { jsonrpc: "2.0", id, error: { code: -32603, message: String(e.message || e) } };
  }
}

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json; charset=utf-8" } });

export const mcpHandler = {
  async fetch(request, env, ctx) {
    const props = { ...(ctx?.props || {}), small: !roomy(request) };
    rawBase = env.REPO_RAW || RAW;
    useCopies(env.OAUTH_KV);
    if (request.method === "GET") return new Response("SSE 스트림은 없다 — POST 로 보낼 것", { status: 405, headers: { Allow: "POST" } });
    if (request.method === "DELETE") return new Response(null, { status: 204 });
    if (request.method !== "POST") return new Response("Method not allowed", { status: 405 });

    let payload;
    try { payload = await request.json(); } catch { return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, 400); }

    // 클라이언트가 보낸 JSON-RPC 응답 = freewill_ask 선택 창의 답 — 기다리는 도구 호출로 넘긴다(ask.js)
    if (isAnswer(payload)) {
      await deliverAnswer(payload, env, props);
      return new Response(null, { status: 202 });
    }
    if (Array.isArray(payload)) {
      await Promise.all(payload.filter(isAnswer).map((m) => deliverAnswer(m, env, props)));
      const out = (await Promise.all(payload.filter((m) => !isAnswer(m)).map((m) => handle(m, env, props)))).filter(Boolean);
      return out.length ? json(out) : new Response(null, { status: 202 });
    }
    // freewill_ask 는 사용자의 답을 기다려야 해서 SSE 로 답한다
    if (payload?.method === "tools/call" && payload?.params?.name === ASK_TOOL.name) {
      return askResponse(request, { id: payload.id, args: payload.params.arguments, env, props, ctx });
    }
    const out = await handle(payload, env, props);
    ctx?.waitUntil?.(keepCopies(rawBase, WARM));
    return out ? json(out) : new Response(null, { status: 202 });
  },
};
