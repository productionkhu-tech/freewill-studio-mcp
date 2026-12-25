// 앱에 없는 영상 모델 — FLUX Video · Muse Video 는 프롬프트만(요구 R37) — 네트워크 없이.
//   node tools/video-prompt-only-test.mjs
// 사용자 12/25 "플럭스 비디오랑 뮤즈 비디오는 공식 가이드 안 넣엇어...?".
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate");
const read = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const { extractDoc } = await import(new URL("../connector/docs.js", import.meta.url).href);
const out = [];
const ok = (cond, name, detail = "") => out.push(`${cond ? "✓" : "✗"} ${name}${cond ? "" : `\n    ${String(detail).slice(0, 1500).replace(/\n/g, "\n    ")}`}`);

// 1) 공식 가이드 — 영상 모델에만 붙고, 이미지 모델 · 다른 회사 영상 모델에는 안 붙는다. 원문은 저장소에 두지 않는다
const FLUX = ["flux-video", "flux-video-refs", "flux-video-audio", "flux-video-edit"], NEW = [...FLUX, "muse-video"];
const rows = [...read(GEN, "official", "VERSIONS.md").matchAll(/^\| (`[^|]+`) \| `(official:[\w-]+)` \|/gm)].map((m) => ({ pats: [...m[1].matchAll(/`([^`]+)`/g)].map((x) => x[1]), topic: m[2].slice(9) }));
const topics = (id) => rows.filter((r) => r.pats.some((p) => new RegExp(p).test(id))).map((r) => r.topic).sort().join(" ");
const others = ["flux-3.1-image", "muse-image-2.0", "dreamina-seedance-2-5-260628", "happywan-prime", "MiniMax-H3", "kling-3.0", "gemini-omni-1.2-flash"];
ok(["flux-3.1-video", "flux-3-video"].every((id) => topics(id) === [...FLUX].sort().join(" ")) && topics("muse-video-2.0") === "muse-video" && others.every((id) => !topics(id).split(" ").some((t) => NEW.includes(t))),
  "공식 가이드: FLUX · Muse 영상 문서가 영상 모델에만 붙음", JSON.stringify(["flux-3.1-video", "muse-video-2.0", ...others].map((id) => [id, topics(id)])));
const src = JSON.parse(read(REPO, "sync", "sources.json")), docs = NEW.map((n) => src.docs.find((d) => d.name === n));
ok(docs.every((d) => d && d.store === false && /^https:\/\/(docs\.bfl\.ml|dev\.meta\.ai)\//.test(d.url)) && NEW.every((n) => !fs.existsSync(path.join(GEN, "official", n))),
  "공식 가이드: 저장소에 복사하지 않고 원문에서 바로", JSON.stringify(docs));

// 2) 사내 쓰는 법
const sec = (n) => read(GEN, "references", "seedance-prompting.md").split(new RegExp(`^## ${n}\\. `, "m"))[1]?.split(/^## \d+\. /m)[0] || "";
const f = sec(17), m = sec(18);
const code = (s) => [...s.matchAll(/^```\n([\s\S]*?)^```$/gm)].map((x) => x[1]).join("\n");
ok(/^FLUX 3\.1 Video/.test(f) && /아직 두 앱\(시댄스 · 나노바나나\)에 없다/.test(f) && /보내기 도구 · jobs\.json · 확인 카드는 쓰지 않는다/.test(f) && /건네는 것 셋/.test(f) && /`image 1` · `video 1` · `audio 1`/.test(f) && /@ 를 붙이지 않는다/.test(f) &&
  FLUX.every((n) => f.includes(`official:${n}\``)) && /합쳐 8개/.test(f) && /5~20초/.test(f) && /늘 켜짐/.test(f) &&
  /^Muse Video 2/.test(m) && /17절 앞머리의 '공통'을 그대로 따른다/.test(m) && /`@Image1` · `@Video1` · `@Audio1`/.test(m) && /official:muse-video`/.test(m) && /720p 뿐/.test(m) && /4~30초/.test(m) && /the previous video/.test(m) && /유명인/.test(m),
  "쓰는 법: 17 · 18절 — 앱에 없음 · 건네는 것 · 그 회사 표기", `${f.slice(0, 400)}\n${m.slice(0, 400)}`);
ok(code(f).length > 400 && code(m).length > 200 && !/\[(Image|Video|Audio) \d|@\{|[{}<>【】]|SCENE CONTEXT/.test(code(f) + code(m)) && !/[가-힣]/.test(code(f) + code(m)) && /@Image1/.test(code(m)) && !/@/.test(code(f)),
  "쓰는 법: 예시 프롬프트에 우리 앱 표기가 섞이지 않음", code(f) + code(m));

// 3) 추천표 · 지침
const models = JSON.parse(read(GEN, "models.json"));
const rule = models.rules.find((r) => /^FLUX Video · Muse Video/.test(r)) || "";
ok(!Object.keys(models.models).some((id) => /flux.*video|muse-video/i.test(id)) && /두 앱에 없다/.test(rule) && /권하지 않는다/.test(rule) && /프롬프트만/.test(rule) && models.models["dreamina-seedance-2-5-260628"].rank === 1,
  "추천표: 앱에 없는 영상 모델은 올리지 않고 규칙으로만", rule);
ok(/\*\*FLUX Video · Muse Video\(영상\)는 앱에 없다\*\*[^\n]*17 · 18절[^\n]*프롬프트만/.test(read(GEN, "GUIDE.md")), "지침: 4단계가 17 · 18절을 가리킴");

// 4) 문서 뽑기 — BFL 쪽 모양(탭 인용 · 영상 태그 · 파이썬 코드)
const page = `# Omni\n\n## Assign every reference a role\n\nSay the role.\n\n<video src="https://cdn/x.mp4" autoPlay loop />\n\n> [tab] Short\n> \`\`\`text wrap theme={null}\n> A red fox leaping.\n> \`\`\`\n\n\`\`\`python Python theme={null}\ngenerate_video({})\n\`\`\`\n\n## Related guides\n\nskip me\n`;
const got = extractDoc(page, docs[1]);
ok(/Say the role\./.test(got) && /A red fox leaping\./.test(got) && !/<video|cdn|generate_video|skip me/.test(got), "문서 뽑기: 예시 프롬프트는 남고 영상 틀은 걷힘", got);

console.log(out.join("\n"));
const bad = out.filter((l) => l.startsWith("✗")).length;
console.log(`${out.length - bad} / ${out.length}`);
process.exitCode = bad ? 1 : 0;
