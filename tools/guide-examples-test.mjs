// 지침 예문 ↔ 보내기 전 점검 — 지침대로 쓴 프롬프트가 점검에 막히지 않는지, 하지 말라는 꼴은 그대로 막히는지.
//   node tools/guide-examples-test.mjs
// 예문은 옮겨 적지 않고 **지금 지침 파일**(seedance-prompting.md 8 · 13~19절, seedance-quality.md 3절, image-prompting.md 2 · 10~16절)에서 앞머리로 찾아 글자 그대로 뽑는다.
// 지침에서 그 예문이 바뀌면 "지침에서 못 찾음 — 「앞머리」" 로 실패한다 → 아래 표의 앞머리를 새 글로 고친다.
// 문장 조각인 예문은 그 절이 말하는 나머지(닫는 문장 · 대사 없음 줄 · 역할 줄)를 붙여 완성한다.
// 가짜 시댄스 · 나노바나나에 --dry-run 만 — 진짜 앱 · 돈 · 사용자 폴더 · 네트워크는 안 건드린다(가짜 집 · 가짜 임시 폴더).
import fs from "node:fs"; import path from "node:path"; import http from "node:http"; import os from "node:os";
import { spawn } from "node:child_process"; import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const GEN = path.join(REPO, "plugins", "freewill-studio", "skills", "freewill-generate"), SCRIPTS = path.join(REPO, "plugins", "freewill-studio", "scripts");
const read = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const out = [];
const ok = (cond, name, detail = "") => out.push(`${cond ? "✓" : "✗"} ${name}${cond ? "" : `\n    ${String(detail).slice(0, 4000).replace(/\n/g, "\n    ")}`}`);
const TMP = path.join(os.tmpdir(), `fw-guide-ex-${process.pid}`);
fs.rmSync(TMP, { recursive: true, force: true }); fs.mkdirSync(TMP, { recursive: true });
process.on("exit", () => { try { fs.rmSync(TMP, { recursive: true, force: true }); } catch { /* 남아도 임시 폴더 */ } });

// ------------------------------------------------------------------ 예문 뽑기
let used = [], lost = [];   // 지금 만드는 예문 하나가 쓴 줄 번호 · 못 찾은 것
const book = (file) => {
  const text = read(GEN, "references", file), at = (i) => text.slice(0, i).split("\n").length;
  const heads = [...text.matchAll(/^## (\d+)\. /gm)].map((m) => ({ n: Number(m[1]), line: at(m.index) }));
  const secOf = (line) => heads.filter((h) => h.line <= line).pop()?.n ?? -1;
  const item = (m, d = 0) => ({ s: m[1], line: at(m.index) + d, sec: secOf(at(m.index)), row: /^\s*\|/.test(text.slice(text.lastIndexOf("\n", m.index) + 1, m.index + 1)) });
  const spans = [...text.matchAll(/`([^`\n]+)`/g)].map((m) => item(m)), blocks = [...text.matchAll(/^[ \t]*```\n([\s\S]*?)\n[ \t]*```/gm)].map((m) => item(m, 1));
  const pick = (list, n, head, row) => { const hit = list.find((x) => x.sec === n && (row === undefined || x.row === row) && x.s.startsWith(head)); if (!hit) { lost.push(`${file} ${n}절${row ? " 표" : ""} 「${head}」`); return ""; } used.push(`${file} ${hit.line}행`); return hit.s; };
  return { text, lines: text.split("\n"), blocks, sec: (n, row) => Object.assign((head) => pick(spans, n, head, row), { block: (head) => pick(blocks, n, head) }) };
};
// 예문의 한 군데를 채우거나 바꾼다 — 그 자리가 없으면 말없이 넘어가지 않고 '못 찾음'
const sub = (s, from, to) => { if (s && !(from instanceof RegExp ? from.test(s) : s.includes(from))) lost.push(`바꿀 자리 「${from}」(예문 「${s.slice(0, 40)}…」)`); return s.replace(from, to); };
const V = book("seedance-prompting.md"), Q = book("seedance-quality.md"), P = book("image-prompting.md");

// ------------------------------------------------------------------ 예문 표
const cases = [];   // want 없음 = 지침대로(멈추면 실패) · { stop } = 꼭 그 까닭으로 멈춰야 · { note } · { quiet } = 알림이 떠야 · 뜨면 안 됨
const put = (app, group, models, mode, name, prompt, refs = {}, set = {}, want = {}) => {
  for (const model of [].concat(models)) cases.push({ app, group, model, mode, name, prompt, refs, set, want, lines: used, lost });
  used = []; lost = [];
};
let group = ""; const vid = (...a) => put("sd", group, ...a), img = (model, name, prompt, refs = 0, set = {}, want = {}) => put("nb", group, model, "", name, prompt, { i: refs }, set, want);
const T = "text_to_video", F = "image_to_video_first", FL = "image_to_video_first_last", R = "multimodal_reference", E = "edit_video", X = "extend_video";
const SD25 = "dreamina-seedance-2-5-260628", SD20 = "dreamina-seedance-2-0-260128", HW = "happywan", HWP = "happywan-prime", H3 = "MiniMax-H3", HS = "MiniMax-H3-Highspeed";
const K4 = "kling-4.0", KF = "kling-4.0-flash", K3 = "kling-3.0", KO = "kling-3.0-omni", O1 = "kling-video-o1", F31 = "flux-3.1-video", F31F = "flux-3.1-video-fast", F3 = "flux-3-video", MV = "muse-video-2.0", OM = "gemini-omni-1.2-flash";

// 8절 — 시댄스 2.5 · 2.0
const s8 = V.sec(8, false), row8 = V.sec(8, true), noTalk = /If nobody speaks: (No dialogue[^\n]*? on-screen text\.)/.exec(V.text)?.[1] || "";   // 3절 AUDIO 칸의 대사 없음 줄
const hush = () => { if (!noTalk) lost.push("seedance-prompting.md 3절 AUDIO 의 「If nobody speaks: No dialogue …」"); return `\n\nAUDIO\n<soft room tone, cloth and footsteps> ${noTalk}`; };
const scene = (refs, action, end = "The shot ends with everyone still, the light unchanged.") => `SCENE CONTEXT\nA quiet interior at dusk. ${action.split("\n")[0]}\n\n${refs ? `ACTIVE REFERENCES\n${refs}\n\n` : ""}ACTION\n${action}\n\nFINAL FRAME\n${end}${hush()}`;
const closeOne = () => s8("Everything else in [Video 1] remains unchanged: the two"), closeSound = () => s8("The dialogue, lip movement, room tone"), closeLine = () => s8("Every other voice, the music");
const hold = () => `${s8("Her face and clothes, the cup")} ${s8("She is the same continuous person")}`;
group = "8절 시댄스 2.5 — 글→영상 · 첫 · 첫끝";
vid(SD25, T, "글→영상 첫 문장", `SCENE CONTEXT\n${s8("Exactly one person is in this scene")}\n\nACTION\nShe slides the tray onto the rack and taps one crust.\n\nFINAL FRAME\nThe tray rests on the rack, her hand still on its edge.${hush()}`);
vid(SD25, T, "길이가 남을 때 늘리는 문장", scene("", `A woman stands by a hall table: ${s8("she reads the note twice")}.`));
vid([SD25, SD20], F, "첫 프레임 예 + 대사 없음 줄", s8("Keep the first frame's field of view and camera height. The curtain") + hush(), { i: 1 });
vid([SD25, SD20], FL, "첫·끝 예 + 대사 없음 줄", s8("One unbroken action carries the shot from the opening state to the closing state: she") + hush(), { i: 2 });
vid(SD25, T, "8-0 빠르기 — 처음부터 슬로 모션", scene("", s8("Slow motion starts as the glass")));
const oneLoop = { i: 2, names: ["loop.png", "loop.png"] }, mute = { generate_audio: false };   // 반복은 같은 그림 파일을 두 번 · 소리는 끈다
vid([SD25, SD20], FL, "8-3 두 클립 사이 잇기", s8("One unbroken action carries the shot from the opening state to the closing state: already") + hush(), { i: 2 });
vid([SD25, SD20], FL, "8-3 반복 영상 — 같은 그림 두 번 · 소리 끔", s8("One unbroken action leaves the opening state and comes back to exactly that state: steam") + hush(), oneLoop, mute);
group = "8절 시댄스 2.5 — 원본의 비율 · 길이 바꾸기(레퍼런스→영상)";
const follow = () => s8("Generate a new video that follows [Video 1]");
vid(SD25, R, "비율 바꾸기", follow(), { v: 1 }, { ratio: "9:16", duration: 8 });
vid(SD25, R, "비율 바꾸기 — 말이 없는 원본", sub(follow(), / Each person speaks[^.]*\.$/, "") + hush(), { v: 1 }, { ratio: "9:16", duration: 8 });
vid(SD25, R, "비율 바꾸기 + 원본의 화면 시간표 + 세로에서 설 자리", `${follow()} ${s8("0–1s: extreme close-up")} ${s8("In the vertical frame she stays")}`, { v: 1 }, { ratio: "9:16", duration: 6 });
vid(SD25, R, "길이 바꾸기", sub(follow(), / from the same start to the same end;[\s\S]*$/, "") + sub(s8("… from the same start to the same end; only the pacing"), "… ", " "), { v: 1 }, { duration: 15 });
group = "8절 시댄스 2.5 — 레퍼런스→영상(그림 나누기 · 첫끝 고정 · 키프레임 · 콘티 · 블로킹 맵 · 블록아웃 · 동작)";
vid(SD25, R, "속성마다 한 장", scene(s8("[Image 1] decides her face and hair"), "She crosses to the window and lifts the latch."), { i: 2 });
vid(SD25, R, "① 첫 그림 · 끝 그림 고정", `${s8("Use [Image 1] as the first frame.")} ${s8("Use [Image 2] as the last frame.")} ${s8("It sets where everyone stands")}\n${s8("[Image 3] supplies only Mina's face")}\n\n${scene("", "Mina walks from the counter to the door and turns the sign.")}`, { i: 3 });
vid(SD25, R, "② 키프레임 여러 장", scene(`${s8("[Image 1], [Image 2] and [Image 3] are keyframes")}\n${s8("[Image 2] is the second state")}`, `${s8("One continuous motion runs through")} ${s8("Around 6s the action naturally")}`), { i: 3 }, { duration: 10 });
vid(SD25, R, "③ 콘티 격자", scene(s8("[Image 1] is an eight-panel storyboard"), `${s8("CUT 1 — wide shot")}\nCUT 2 — medium shot from the same side, she leans the bike on the wall at screen-right.`), { i: 1 }, { duration: 8 });
vid(SD25, R, "④ 블로킹 맵", scene(`[Image 1] is the empty workshop: architecture, materials and light only.\n${s8("[Image 2] is the blocking map")}`, "The two men step up to the bench from opposite sides."), { i: 2 });
vid(SD25, R, "⑤ 블록아웃 — 거친 것", scene(`[Video 1] supplies only the paths, positions, camera and cuts. ${s8("The blue capsule in [Video 1] is Mina")}`, "Mina circles the sofa and sits."), { v: 1 });
vid(SD25, R, "⑤ 블록아웃 — 정교한 것", scene(s8("[Video 1] is a fine blockout"), "Mina works through the same steps as the grey figure."), { v: 1, i: 2 });
vid(SD25, R, "⑥ 동작만", scene(`${s8("[Video 1] supplies only the footwork")}\n[Image 1] is the dancer: face, hair and costume only.`, "The dancer performs on a bare stage."), { v: 1, i: 1 });
vid(SD25, R, "① 끝 그림만 있다", `${s8("Use [Image 1] as the last frame.")}\n\n${scene("", s8("The table starts empty under"), "The arrangement stands complete, the light unchanged.")}`, { i: 1 });
const mina = "[Image 1] is Mina: face, hair and coat only.";
vid(SD25, R, "⑥ 효과만", scene(`${s8("[Video 1] supplies only the way the frost")}\n${mina}`, "Mina rests her arm on the cold rail and the frost climbs her sleeve."), { v: 1, i: 1 });
vid(SD25, R, "⑥ 컷 리듬 · 전환만", scene(s8("[Video 1] supplies only the cut timing"), "A courier locks his bike, runs up the stairs and rings the bell."), { v: 1 });
vid(SD25, R, "⑥ 표정만", scene(`${s8("[Video 1] supplies only when and how the smile")}\n${mina}`, "Mina reads the postcard at the window."), { v: 1, i: 1 });
vid(SD25, R, "⑥ 색 · 분위기만 — 대표 프레임 한 장", scene(`${mina}\n${s8("[Image 2] supplies only the colour and light;").replace(/;$/, ".")}`, "Mina folds the map on the bonnet of the car."), { i: 2 });
const album = (n) => `${s8("Turn [Image 1] to [Image 8] into one short film")} ${sub(s8("Each picture keeps its framing"), "Hard cuts only.", `${["a leaf turns over", "the kettle steams", "a page lifts", "the lamp sways", "rain runs down the glass", "she blinks once"].map((s, i) => `CUT ${i + 3} — [Image ${i + 3}], ${s}, ${i * 2 + 4}–${i * 2 + 6}s.`).join(" ")} Hard cuts only.`)}${n}`;
vid(SD25, R, "⑧ 사진 여러 장을 한 편으로", album(hush()), { i: 8 }, { duration: 16 });
vid(SD25, R, "⑨ 그림에 그은 길대로", scene(s8("The red line in [Image 1] is the path of the paper plane; the line"), `The paper plane lifts ${s8("from the lower left, up over")}.`), { i: 1 });
group = "8절 시댄스 2.5 — 편집(그림)";
vid(SD25, E, "한 곳 바꾸기 — 1~6 순서대로", ["Edit [Video 1], changing only the red", "[Video 1] is the only master", "[Image 1] supplies only the umbrella", "Exactly one umbrella", "The clear umbrella takes over", "Everything else in [Video 1] remains unchanged: the two"].map(s8).join(" "), { v: 1, i: 1 });
vid(SD25, E, "둘 바꾸기 + 닫는 문장", `${s8("Edit [Video 1], making only two")} ${closeOne()}`, { v: 1 });
vid(SD25, E, "남길 것만 남기기", `Edit [Video 1]. ${s8("Keep only the dancer and the floor")}`, { v: 1 });
vid(SD25, E, "움직이는 것을 다른 종류로 + 닫는 문장", `${s8("Edit [Video 1], replacing only the forklift")} ${s8("Remove the forklift")} ${closeOne()}`, { v: 1, i: 1 });
vid(SD25, E, "배경만(적힌 대로)", s8("Change only the background outside"), { v: 1 });
vid(SD25, E, "한 부분만(적힌 대로)", s8("Change only the colour of the left"), { v: 1 });
vid(SD25, E, "넣기 + 닫는 문장", `Edit [Video 1]. ${s8("Add one paper lantern")} ${closeOne()}`, { v: 1 });
vid(SD25, E, "빼기 · 순서가 중요한 일 + 닫는 문장", `Edit [Video 1]. ${s8("Remove the parked van")} ${s8("Only once the cup has left")} ${closeOne()}`, { v: 1 });
vid(SD25, E, "⑨ 만든 움직임을 원본에 넣기", `Edit [Video 1]: add one paper plane that crosses the desk. ${s8("[Video 2] supplies only the paper plane's")} ${closeOne()}`, { v: 2 });
const rest = (what) => `Everything else in [Video 1] remains unchanged: ${what}.`;
vid(SD25, E, "시간대 · 날씨 + 닫는 문장", `${s8("Edit [Video 1], changing only the time of day")} ${rest(s8("the people, their clothes, their actions"))}`, { v: 1 });
const restyle = (more) => `${s8("Edit [Video 1], changing only its rendering")}${more} ${rest("the number of people, their actions, the framing and the cuts")}`;
vid(SD25, E, "화풍 통째로 + 닫는 문장", restyle(""), { v: 1 }); vid(SD25, E, "화풍 통째로 + 룩 그림", restyle(` ${s8("[Image 1] supplies only the brushwork")}`), { v: 1, i: 1 });
vid(SD25, E, "박힌 자막 지우기 + 남길 글자", `${s8("Edit [Video 1]: remove the burned-in subtitles along")} ${rest("the words on the shop sign, the people, the framing and the cuts")}`, { v: 1 });
vid(SD25, E, "로고 · 워터마크 + 닫는 문장", `Edit [Video 1]: ${s8("remove the logo at the upper right")} ${closeOne()}`, { v: 1 });
vid(SD25, E, "간판 글자 + 닫는 문장", `Edit [Video 1]. ${s8("Change only the words on the shop sign")} ${closeOne()}`, { v: 1 });
vid(SD25, E, "초록 화면 + 닫는 문장", `${s8("Edit [Video 1], changing only the background to one flat")} ${rest("the framing and the cuts")}`, { v: 1 });
vid(SD25, T, "처음부터 초록 화면으로", scene("", `A courier turns once in front of ${s8("a flat, evenly lit green screen")}.`));
vid(SD25, E, "배우 목소리 지키기 — 닫는 문장 앞에", `${s8("Edit [Video 1], changing only the red")} ${s8("Every spoken word, mouth shape")} ${closeOne()}`, { v: 1 });
group = "8절 시댄스 2.5 — 편집(소리만)";
vid(SD25, E, "음악 빼기", `${s8("Edit [Video 1]: remove only the background music")} ${closeSound()}`, { v: 1 });
vid(SD25, E, "음악 바꾸기", `${s8("Edit [Video 1], replacing only the background music")} ${closeSound()}`, { v: 1 });
vid(SD25, E, "목소리 바꾸기", `${s8("Edit [Video 1], changing only the man's voice")} ${closeLine()}`, { v: 1, a: 1 });
vid(SD25, E, "언어 바꾸기", `${s8("Edit [Video 1], changing only the woman's spoken")} ${closeLine()}`, { v: 1 });
vid(SD25, E, "여러 사람의 언어 바꾸기(더빙, 적힌 대로)", s8("Edit [Video 1], replacing every spoken line with Japanese"), { v: 1 });
vid(SD25, E, "대사 바꾸기", `${s8("Edit [Video 1], replacing only the man's line")} ${closeLine()}`, { v: 1 });
vid(SD25, E, "대사 바꾸기 — 한국어 대사", `${sub(s8("Edit [Video 1], replacing only the man's line"), "in English: {Leave the key.}", "in Korean: {열쇠는 두고 가.}")} ${closeLine()}`, { v: 1 });
vid(SD25, E, "효과음", `${s8("Edit [Video 1], replacing only the door slam")} ${closeSound()}`, { v: 1 });
group = "8절 시댄스 2.5 — 연장(뒤 · 앞)";
const ahead = () => `${s8("Extend [Video 1] forward. The new part")} ${s8("Then the doorbell rings once")} ${hold()}`, behind = () => `${s8("Extend [Video 1] backward. Before")} ${s8("The new part ends on the first frame")} ${s8("This part holds only her")} ${hold()}`;
vid(SD25, X, "뒤에 잇기", ahead(), { v: 1 });
vid(SD25, X, "뒤에 잇기 + 새 구간 그림", `${s8("[Video 1] is the source to extend forward.")} ${ahead()}`, { v: 1, i: 1 });
vid(SD25, X, "앞에 붙이기", behind(), { v: 1 });
vid(SD25, X, "앞에 붙이기 + 새 구간 그림", `${s8("[Video 1] is the source to extend backward.")} [Image 1] supplies only her coat, for the new part. ${behind()}`, { v: 1, i: 1 });
group = "8절 시댄스 2.0 — 2.0 에서 다른 것";
const steady = () => s8("Every face keeps the same clear"), locked = { ratio: "16:9", duration: 5 };
vid(SD20, R, "동작 문장에서도 그림 부르기 + 안정 문장", `In a quiet corridor ${s8("the woman in [Image 1] walks toward")}. ${noTalk} ${steady()}`, { i: 2 });
vid(SD20, R, "엘리먼트로 부르기", `In a quiet corridor ${sub(s8("the woman in @{mina} walks"), "…", "past the desk of the man in [Image 1].")} ${noTalk} ${steady()}`, { i: 1 });
vid(SD20, R, "여러 명이 정면으로", `Two runners from [Image 1] come straight at the camera. ${s8("The runner on the left wears")} ${steady()}`, { i: 1 });
vid(SD20, R, "첫 · 끝 그림 고정", `${s8("[Image 1] as first frame constraint.")} ${s8("[Image 2] as last frame constraint.")} The woman in [Image 1] folds the map and puts it away. ${steady()}`, { i: 2 });
vid(SD20, E, "편집 — 때 + 화면 자리", s8("Add one paper boat"), { v: 1 }, locked);
vid(SD20, E, "편집 — 8-5 한 곳 바꾸기", `${s8("Edit [Video 1], changing only the red")} ${closeOne()}`, { v: 1 }, locked);
vid(SD20, E, "편집 — 8-6 음악 빼기", `${s8("Edit [Video 1]: remove only the background music")} ${closeSound()}`, { v: 1 }, locked);
vid(SD20, X, "영상 하나 잇기", `${s8("Extend [Video 1] smoothly forward.")} She sets the cup on the sill and turns to the door.`, { v: 1 });
vid(SD20, X, "영상 둘 잇기", s8("[Video 1], the camera slips"), { v: 2 });

// quality 3절 — 대사와 소리. 음악이 없으면 그 절의 무음 문장으로 닫는다
const q3 = Q.sec(3), spoken = () => q3("The soundtrack is these sounds, the spoken lines"), room = "<rain on the window>";
const titled = (words) => sub(noTalk, /No subtitles or on-screen text\.$/, sub(q3("The only on-screen text is"), "Chapter One", words));   // 글자가 있으면 대사 없음 줄의 끝을 바꾼다
const voice = (action, audio, refs = "") => `SCENE CONTEXT\nA small kitchen on a wet evening. ${action}\n\n${refs ? `ACTIVE REFERENCES\n${refs}\n\n` : ""}ACTION\n${action}\n\nFINAL FRAME\nEveryone holds still, the light unchanged.\n\nAUDIO\n${audio}`;
group = "대사와 소리(seedance-quality 3절)";
vid(SD25, T, "말 앞 · 중 · 뒤", voice("Mina faces Jun across the table.", `${room} ${q3("A short breath in, one swallow. Mina's line, in English — tired")} ${q3("Mina says this line once")} ${spoken()}`));
vid(SD25, T, "언어와 목소리 — 영어도 적는다", voice("Mina sets the letter down in front of Jun.", `${room} ${q3("Mina, in English, low and even:")} ${spoken()}`));
vid(SD25, T, "언어와 목소리 — 한국어 속삭임", voice("Mina leans close to the sleeping child.", `${room} ${q3("She whispers {괜찮아} in Korean.")} ${spoken()}`));
vid(SD25, T, "뜻만 있고 대사가 없을 때", voice(q3("She stops, lips pressed together"), `${room} ${noTalk}`));
vid(SD25, T, "노래 — 음악 괄호와 함께", voice("Mina sings at the sink, facing the camera.", `${q3("Mina sings on screen, in Korean")} ${q3("(a solo piano enters at 3s").replace(/$/, ".")} No subtitles.`));
vid(SD25, T, "박자 컷 — 곡은 후반에", voice(`A courier rides through the wet streets. ${q3("Cuts only at 2s, 4s, 6s and 8s")}`, `${room} ${q3("Environmental sound effects only —")}`), {}, { duration: 10 });
vid(SD25, T, "내레이션", voice("An old man brushes snow off a bench.", `${room} ${q3("Offscreen narrator, in Korean, a warm man")} ${spoken()}`));
vid(SD25, T, "속마음", voice("Mina watches the door close.", `${room} ${q3("Mina's inner voice, in Korean")} ${spoken()}`));
vid(SD25, T, "화면 글자 하나", voice("Snow settles on an empty bench.", `${q3("【Chapter One】 fades in")} ${room} ${titled("Chapter One")}`));
vid(SD25, T, "화면 글자 하나 — 한글", voice("Snow settles on an empty bridge.", `${sub(q3("【Chapter One】 fades in"), "Chapter One", "첫눈")} ${room} ${titled("첫눈")}`));
vid(SD25, R, "화면 글자를 그림으로 짝짓기 — 한글(10절 표)", voice("Snow settles on a wooden gate.", `${Q.sec(10)("【첫눈】 matches the lettering")}. ${room} ${titled("첫눈")}`, "[Image 1] is the gate. [Image 2] is the street. [Image 3] is the lettering."), { i: 3 });
vid(SD25, R, "소리 레퍼런스 — 목소리만", voice("Mina sets the letter down in front of Jun.", `${room} ${q3("Mina, in English, low and even:")} ${spoken()}`, `${mina}\n${q3("[Audio 1] is Mina's voice:")}`), { a: 1, i: 1 });

// 8절 '찾아보기' 표 — 첫 문장 칸으로 시작해 그 절대로 채운 작업. … 는 채울 자리
const first = (head, fill) => { const s = row8(head); return s.includes("…") ? sub(s, "…", fill) : `${s} ${fill}`; }, still = (first, refs = "") => `SCENE CONTEXT\n${first}\n\n${refs ? `ACTIVE REFERENCES\n${refs}\n\n` : ""}FINAL FRAME\nEverything settles, the light unchanged.${hush()}`;
const everything = () => rest("the people, their actions, the framing and the cuts");
group = "8절 '찾아보기' 표 — 첫 문장으로 시작한 작업";
vid(SD25, T, "글만으로 한 장면", still(first("Exactly one person is in this scene:", "a potter lifts a wet bowl off the wheel.")));
vid(SD25, F, "이 그림이 첫 화면", first("Keep the first frame's field of view", "The lamp sways once and hangs still.") + hush(), { i: 1 });
vid(SD25, FL, "시작 · 끝 그림이 있다", first("One unbroken action carries the shot", "she closes the lid and pushes the box to the edge of the shelf.") + hush(), { i: 2 });
vid(SD25, FL, "처음과 끝이 이어지는 반복", first("One unbroken action leaves the opening state", "the curtain fills with air and falls flat again.") + hush(), oneLoop, mute);
vid(SD25, R, "첫 화면 + 시트", `${row8("Use [Image 1] as the first frame.")}\n[Image 2] supplies only Mina's face and coat.\n\n${still("Mina lifts the latch and opens the shutters.")}`, { i: 2 });
vid(SD25, R, "끝 그림만(first → last)", `${sub(row8("Use [Image 1] as the first frame."), "first", row8("last"))}\n\n${still("Mina gathers the cards one by one until the table matches that picture.")}`, { i: 1 });
vid(SD25, R, "중간 그림까지 지나간다", still("A candle burns down in one continuous motion.", first("[Image 1], [Image 2] and [Image 3]", "The flame, the dish and the camera side hold from first to last.")), { i: 3 });
vid(SD25, R, "콘티 한 장", still("CUT 1 — wide shot, a girl opens the gate. CUT 2 — close-up, her hand on the latch.", first("[Image 1] is an eight-panel storyboard", "Take only the order of the shots; the film itself is photoreal colour.")), { i: 1 }, { duration: 8 });
vid(SD25, R, "블록아웃 → 완성", still("Mina carries the crate across the workshop.", first("[Video 1] is a fine blockout:", "Re-render the grey figure as Mina from [Image 1].")), { v: 1, i: 1 });
vid(SD25, R, "카메라만 빌리기", still("Mina walks the length of the pier.", first("[Video 1] supplies only the camera move — a slow handheld walk-in; …", "Mina and the pier come from [Image 1].")), { v: 1, i: 1 });
vid(SD25, R, "사진 여러 장을 한 편으로", `${first("Turn [Image 1] to [Image 8]", "Only one thing in each picture moves, two seconds each. Hard cuts only.")}${hush()}`, { i: 8 }, { duration: 16 });
vid(SD25, R, "그림에 그은 길대로", still("The paper plane crosses the study.", first("The red line in [Image 1]", "the line itself stays on the drawing.")), { i: 1 });
vid(SD25, E, "사람 · 옷 · 물건 바꾸기", `${first("Edit [Video 1], changing only …", "her coat to a dark green one.")} ${everything()}`, { v: 1 });
vid(SD25, E, "자막 지우기", `${first("Edit [Video 1]: remove the burned-in subtitles along the bottom for the whole clip; …", "the floor runs on cleanly behind them.")} ${everything()}`, { v: 1 });
vid(SD25, E, "소리만", `${row8("Edit [Video 1]: remove only the background music, for the whole clip.")} ${closeSound()}`, { v: 1 });
vid(SD25, R, "가로→세로", `${first("Generate a new video that follows [Video 1] for …", "its people, place, order of actions, camera and sound.")} Please note that this is not video editing. ${noTalk}`, { v: 1 }, { ratio: "9:16", duration: 8 });
vid(SD25, X, "뒤로 더", `${row8("Extend [Video 1] forward.")} The new part opens on the last frame of [Video 1]: she faces the window. Then she sets the cup down. ${hold()}`, { v: 1 });
vid(SD25, X, "앞으로 더(forward → backward)", `${sub(row8("Extend [Video 1] forward."), "forward.", row8("backward."))} She comes in from screen-left. The new part ends on the first frame of [Video 1]: she faces the closed door. ${hold()}`, { v: 1 });
vid(HW, X, "두 클립 사이 잇기 — 해피완", first("Add a connecting shot between …", "the end of [Video 1] and the start of [Video 2]. She shuts the door and crosses the wet forecourt."), { v: 2 });
vid(SD25, T, "대사", voice("Mina looks up from the ledger.", `${room} ${first("Mina, in English, low and even:", "We close at nine.")} ${spoken()}`));
vid(SD25, T, "대사 — 언어 이름은 그 대사의 언어로", voice("Mina hangs the apron on its hook.", `${room} ${sub(first("Mina, in English, low and even:", "이제 문 닫을게."), "English", "Korean")} ${spoken()}`));
vid(SD25, T, "내레이션", voice("A night bus pulls away from the stop.", `${room} ${first("Offscreen narrator, in Korean", "그날 밤엔 눈이 왔다.")} ${spoken()}`));
vid(SD25, R, "이 목소리로 새 대사", voice("Mina closes the ledger.", `${room} Mina, in Korean, low and even: {이제 문 닫을게.} ${spoken()}`, `${mina}\n${first("[Audio 1] is Mina's voice:", "the words come only from her line below.")}`), { a: 1, i: 1 });
vid(HW, R, "녹음 · 노래를 그대로 틀고 입 맞추기", `[Image 1] is the singer on a small stage. ${row8("Play [Audio 1] from 0–8 s")}`, { a: 1, i: 1 }, { duration: 8 });
vid(SD25, T, "음악 박자에 컷", still(`A drummer tapes his fingers, one detail per shot. ${row8("Cuts only at 2s, 4s, 6s and 8s")}`), {}, { duration: 10 });
vid(SD25, T, "화면 글자", voice("Snow settles on a quiet street.", `${row8("【Chapter One】 fades in")} ${room} ${titled("Chapter One")}`));

// 13절 — 해피완
const s13 = V.sec(13); group = "13절 해피완 — 글→영상 · 첫 · 첫끝";
vid([HW, HWP], T, "글→영상 예 + 음악 빼는 말", `${s13("A night baker pulls")}\n${s13("Shot 3. The tray")}\n${s13("No score here;")} ${s13("Leave out dialogue subtitles")}`);
vid(HW, T, "대사 · 소리 말투", `[Overview]\nA clerk closes a shop at night.\n[Shot plan]\nShot 1 (0–5 s). ${s13("As the kettle clicks off")} ${s13("She says, \"I never asked.\"")} ${s13("The radio dips")} ${s13("Title \"첫차\"")} ${s13("Slow motion starts")}`);
vid([HW, HWP], F, "첫 프레임 예", s13("The courier lowers"), { i: 1 });
vid([HW, HWP], FL, "첫·끝 프레임 예", s13("The packed studio"), { i: 2 });
group = "13절 해피완 — 레퍼런스→영상";
vid([HW, HWP], R, "완성 예", s13.block("[Overview]\nLive-action: a watchmaker"), { i: 2, v: 1, a: 1 }, { duration: 8 });
vid(HW, R, "짧은 레퍼런스 문장", `${s13("The baker from [Image 1]")} ${s13("Borrow only the framing")} ${s13("Use [Image 3] only")} ${s13("She follows the red line")} ${s13("Use the brush lettering")}`, { i: 5 });
vid(HW, R, "새 장면 · 자세 순서", `${s13("A new scene in the repair shop")} ${s13("Poses in order")}`, { i: 3, v: 1 });
vid(HW, R, "키프레임", `${s13("Open on [Image 1], reach")} ${s13("[Image 4] is only her face")}`, { i: 4 });
vid(HW, R, "칸 그림", `${s13("The six panels")} ${s13("Panel 2 to 3")} ${s13("Render full frames")}`, { i: 1 });
vid(HW, R, "콘티", `${s13("The panels of [Image 1] give")} ${s13("Panel 4 is an exact")}`, { i: 2 });
vid(HW, R, "블록아웃", `${s13("Turn the grey blockout")} ${s13("The red figure is")}`, { i: 2, v: 1 }, { duration: -1 });
vid(HW, R, "소리로 끌기", `${s13("Play [Audio 1] from 0–8 s")} ${s13("On the word \"stop\"")}`, { a: 1 });
vid(HW, R, "리믹스", `${s13("Borrow the two brothers")} ${s13("Keep who leads")}`, { v: 1 });
group = "13절 해피완 — 편집 · 연장";
for (const [name, head, i] of [["첫 문장", "Between 6 and 9 s of [Video 1]", 1], ["사람 짝", "Swap whoever is carrying", 1], ["얼굴만", "In [Video 1], replace only the face", 1], ["배경 전체", "Edit [Video 1]: replace the background throughout", 2],
  ["표정 · 동작", "Edit [Video 1]: as he reads", 0], ["그림 요소", "At 3 s of [Video 1]", 0], ["시각 효과", "In seconds 2–5 of", 0], ["색 · 화풍", "Over 2–6 s of [Video 1]", 0], ["카메라", "In shot 2 of [Video 1]", 0], ["대사", "Edit [Video 1]: in shot 3", 0],
  ["음악 빼기", "Edit [Video 1]: remove the music only", 0], ["자막", "Change the subtitle in", 0], ["잡티", "Edit [Video 1]: remove the noise", 0]]) vid(HW, E, `편집 · ${name}`, s13(head), { v: 1, i });
vid(HW, X, "연장 뒤", s13("Continue the action after the end of [Video 1]. He is"), { v: 1 });
vid(HW, X, "연장 앞", `${s13("Lead into the first frame")} A hand reaches for the latch and the door opens.`, { v: 1 });
vid(HW, X, "두 클립 사이", s13("Add a connecting shot"), { v: 3 });

// 14절 — MiniMax. 길이는 예 제목의 'N초'(없으면 12초) · 첫끝은 정렬 문장의 끝 시각
const s14 = V.sec(14), secs = (block) => { const at = V.blocks.find((b) => b.s === block)?.line ?? 0; return Number(/(\d+)초/.exec(V.lines.slice(Math.max(0, at - 5), at - 1).join(" "))?.[1] || 12); };
group = "14절 MiniMax — 글→영상 · 첫 · 첫끝";
const t2va = () => s14.block("integrated_multimodal_description: [Shot 1]"), ref2va = () => s14.block("subject_definitions:"), T8 = { duration: secs(t2va()) }, R12 = { duration: secs(ref2va()) }, RR = { i: 2, v: 1, a: 1 }; used = []; lost = [];
vid([H3, HS], T, "완성 예", t2va(), {}, T8);
vid(H3, T, "한국어 대사 <d>[Korean] …</d>", sub(t2va(), /<d>\[English\][^<]*<\/d>/, "<d>[Korean] 이제 됐다.</d>"), {}, T8);
vid(H3, T, "내레이션(입 다묾)", `integrated_multimodal_description: [Shot 1] Live-action, cinematic, a medium shot of a florist (S1) at a counter; she ${s14("says in an off-screen voiceover")} <d>[English] We close at nine.</d> ${sub(s14("while his lips remain"), "his", "her")}.\n\noverall_soundscape: Rain on glass.\n\nnon_diegetic_music: N/A`);
vid(H3, T, "쓰임별 한 줄들", `integrated_multimodal_description: [Shot 1] Live-action, cinematic, a medium shot of a watch on a bench. ${s14("A strip of light slides")} [Shot 2] ${s14("At 00:02.500, the camera cuts")} ${s14("The page scrolls up")}\n\noverall_soundscape: One dry click.\n\nnon_diegetic_music: N/A`);
vid([H3, HS], F, "첫 프레임 예", s14.block("For the target video, at 0.00 seconds"), { i: 1 });
const fl2va = s14.block("How the reference pictures align"); vid([H3, HS], FL, "첫·끝 예", fl2va, { i: 2 }, { duration: Number(/ (\d+)\.\d\d-second mark of the target video\./.exec(fl2va)?.[1] || 6) });
group = "14절 MiniMax — 레퍼런스→영상";
vid([H3, HS], R, "완성 예", ref2va(), RR, R12);
const cutTime = /\[Shot 2\] At \d\d:\d\d\.\d{3}, /;   // 둘째 샷 머리의 컷 시각
vid(H3, R, "사용자 형식이면 알림만", sub(ref2va(), cutTime, "[Shot 2] "), RR, { ...R12, user_format: true }, { note: /\(사내 형식 기준\) 두 번째 샷부터는/ });
vid(H3, R, "같은 이름 엘리먼트가 있어도 파일로", ref2va(), { ...RR, names: ["florist.png", "shop.png"] }, R12, { quiet: /엘리먼트로 등록해|로 등록돼 있다/ });
const defs = () => ["<Subject 3> is the visual style", "<Subject 1> is the model whose", "<Subject 2> is the lamp in", "<Picture 4> is the closing frame", "<Picture 5> is a storyboard", "<Subject 4> is the spinning", "<Video 1> is the reference for camera", "<Audio 1> is the soundtrack"].map(s14).join("\n");
vid(H3, R, "자료마다 정의 표", `subject_definitions:\n${defs()}

summary:
[reference generation + keyframe completion + audio reuse] <Subject 1> presents <Subject 2> in a spinning jump.

retention_analysis:
<Subject 1> (appears in [Shot 1], [Shot 3]): fully_preserved - build and outfit are kept.

detailed_description:
[Shot 1] Live-action. <Subject 1> performs <Subject 4> beside <Subject 2> in the look of <Subject 3>. [Shot 2] At 00:03.000, the camera cuts to a close-up of <Subject 2>. [Shot 3] At 00:06.000, the camera cuts wide and the shot ends on <Picture 4>.

overall_soundscape: Shoes scuff on a wooden floor.

non_diegetic_music: <Audio 1> plays from its first second.`, { i: 5, v: 1, a: 1 }, { duration: 8 });

// 15절 — 클링
const s15 = V.sec(15), ON = { audio_mode: "native" }, OFF = { audio_mode: "off" }, KEEP_SOUND = { audio_mode: "original" }, noMusic = { quiet: /음악 말이 없다/ }, askMusic = { note: /음악 말이 없다/ };
group = "15절 클링 — 글→영상";
vid([K4, KF], T, "글→영상 예", s15("Medium shot, slow push-in. A grey-haired")); vid(K3, T, "글→영상 예", s15("Medium shot, slow push-in. A grey-haired"), {}, ON);
vid(K3, T, "소리 끔 — 음악 알림 없음", s15("Live-action, dusk. A ferry"), {}, OFF, noMusic);
vid(K3, T, "shot 문법", s15("shot 1, 3, Wide"), {}, { ...ON, multi_shot: true, duration: 8 });
vid(K3, T, "15초 한 호흡", `${s15("One continuous take.")} ${s15("At 4s she breaks")}`, {}, { ...ON, multi_shot: false, duration: 15 });
vid(K3, T, "이름 옆 괄호 말투", `Medium two-shot at a counter. ${s15("Clerk (dry, low voice")}`, {}, ON);
vid(K4, T, "여러 사람 대화 — 'A beat.' 은 음악 말이 아님", `${s15("Three people: clerk left")} ${s15("1. The courier, to the clerk")} ${s15("One speaker at a time")}`, {}, {}, askMusic);
vid(K4, T, "자막 굽기", `Two people close a bookshop. ${s15("Subtitles: bottom centre")}`);
vid(K4, T, "HDR", `A blacksmith works at night. ${s15("The furnace mouth keeps")}`, {}, { resolution: "1080p", dynamic_range: "hdr" });
vid(K4, T, "간판 글자는 대사가 아님", `A dark alley at night. ${s15("the camera holds on the label")}. No background music.`, {}, {}, { quiet: /자막 말이 없다/ });
group = "15절 클링 — 첫 · 첫끝 · 중간 키프레임";
vid([K4, O1], F, "첫 프레임 예", s15("She lets go of the railing and turns; her"), { i: 1 }); vid(K3, F, "첫 프레임 예(소리 끔)", s15("She lets go of the railing and turns; her"), { i: 1 }, OFF, noMusic);
const fill = () => `${s15("Hard cuts skip the hours")}: ${s15("hands lift the raw block")}. ${s15("Everything settles onto")}`;
vid(K4, FL, "첫+끝", fill(), { i: 2 }); vid(K3, FL, "첫+끝(소리 끔)", fill(), { i: 2 }, OFF);
vid(K4, FL, "끝 프레임 예", s15("An empty bench."), { i: 2 });
vid(K4, FL, "중간 키프레임 시간 칸", `${sub(s15("2–5s | Keyframe 2"), /:.*$/, ": she turns and the camera eases round to her side.")} ${s15("Each pose changes")}`, { i: 2 });
group = "15절 클링 — 레퍼런스→영상";
const four = () => s15.block("[Asset roles]\n[Image 1] is the bride");
vid([K4, KF, O1], R, "네 칸 예", four(), { i: 2, v: 1 }, { duration: 10 }); vid(KO, R, "네 칸 예(영상 있음 → 소리 끔)", four(), { i: 2, v: 1 }, { ...OFF, duration: 10 });
vid(KO, R, "사진만", s15("[Image 1] sets materials"), { i: 1 }, ON);
vid(KO, R, "다시 찍기", `${s15("Keep the shot order, pacing")} ${s15("No lettering or logos from")}`, { i: 2, v: 1 }, OFF);
vid(K4, R, "콘티", `${s15("Render finished frames")} ${s15("Panel 1 = 0–3s")} ${s15("Faces and clothes come")}`, { i: 2 }, { duration: 10 });
vid(K4, R, "동작 가져오기", s15("Take only the footwork"), { i: 2, v: 1 }); vid(K4, R, "구도 가져오기", s15("Frame shot 1 exactly"), { i: 1 });
vid(KO, R, "다음 장면", s15("Based on [Video 1]"), { v: 1 }, OFF, noMusic);
vid(KO, R, "카메라만 빌리기", s15("Generate a new video that follows"), { i: 1, v: 1 }, OFF); vid(KO, R, "동작만 빌리기", s15("The character in [Image 1]"), { i: 1, v: 1 }, OFF);
group = "15절 클링 — 편집(종류마다 · 3.0 표)";
const edit = (head) => `${s15("Edit [Video 1].")} ${s15(head)} ${s15("Keep everything else unchanged.")}`;
vid(K4, E, "편집 예", s15("Edit [Video 1]. Swap the paper umbrella"), { v: 1, i: 1 }); vid(KO, E, "편집 예(원본 소리)", s15("Edit [Video 1]. Swap the paper umbrella"), { v: 1, i: 1 }, KEEP_SOUND, noMusic);
for (const [name, head, i] of [["더하기", "When the drawer opens", 1], ["지우기", "Remove the cyclist", 0], ["인물 + 장소", "Keep the actions, camera and cut", 3], ["표정", "At the last line she", 0], ["카메라", "Same performance and timing", 0], ["빛", "Change the noon sky", 0],
  ["한 대상 화풍", "Turn only the fox", 0], ["간판 글자", "The shop sign reads", 0]]) { vid(K4, E, `종류 · ${name}`, edit(head), { v: 1, i }, {}, name === "간판 글자" ? { quiet: /자막 말이 없다/ } : {}); vid(KO, E, `종류 · ${name}(원본 소리)`, edit(head), { v: 1, i }, KEEP_SOUND, noMusic); }
vid(K4, E, "4.0 편집에 음악 말이 없으면 알림", edit("Change the noon sky"), { v: 1 }, {}, askMusic);
vid(K4, E, "종류 · 대사", edit("Replace the driver's last"), { v: 1 });
for (const [name, head, i] of [["더하기", "Add the kite from", 1], ["지우기", "Remove the two passers-by", 0], ["다른 각도", "Generate a close-up of the same", 0], ["바꾸기", "Change the man in the grey", 1], ["배경", "Change the background to the greenhouse", 2], ["색", "Change the car to deep", 0],
  ["날씨", "Change the scene to a rainy", 0], ["화풍", "Change the whole video to a wool", 0], ["초록 화면", "Change the background to a flat", 0], ["효과", "Set the sword edge", 0]]) vid([KO, O1], E, `3.0 표 · ${name}`, edit(head), { v: 1, i }, KEEP_SOUND);

// 17절 — FLUX. 앱에서는 [Image 1] 표기로 바꿔 쓴다(지침 그대로)
const s17 = V.sec(17), appMark = (s) => s.replace(/@?\b(image|video|audio) ?(\d)\b/gi, (_, k, n) => `[${k[0].toUpperCase()}${k.slice(1).toLowerCase()} ${n}]`);
const keepLine = () => appMark(s17("Keep video 1's camera")), FX = [F31, F31F];
group = "17절 FLUX — 글→영상 · 첫 · 첫끝 · 이어 만들기 · 레퍼런스";
vid(FX, T, "여섯 칸 예", s17.block("Core summary:"), {}, { duration: 8 });
vid(FX, T, "옛 필름 · 테이프 룩", s17("Late-1980s VHS camcorder footage"));
vid(F31, T, "한국어 대사(따옴표)", `A clerk closes a shop at night; he ${sub(s17("says in Korean:"), "…", "문 닫을까요?")}`);
vid(FX, F, "첫 프레임 예", s17("Begin on the provided image"), { i: 1 });
vid(F3, FL, "첫·끝 예", s17("Start on the first image"), { i: 2 }); vid(F3, X, "이어 만들기 예", s17("Continue this video from its final"), { v: 1 });
vid(FX, R, "레퍼런스 예(앱 표기로)", appMark(s17("Image 1 is the dancer.")), { i: 2, v: 1 });
vid(F31, R, "녹음 그대로", `[Image 1] is the narrator at a desk. ${appMark(s17("Use audio 1 as the voiceover"))}. ${s17("No on-screen text or subtitles.")}`, { i: 1, a: 1 });
vid(F31, R, "음악 파일", `[Image 1] is the dancer in an empty hall. ${appMark(s17("Audio 1 is the music under"))}`, { i: 1, a: 1 });
group = "17절 FLUX — 편집";
vid(F31, E, "빼기 + 지킬 말", `${s17("Remove the traffic cone.")} ${keepLine()}`, { v: 1 }); vid(F31, E, "더하기 + 지킬 말(duration -1)", `${s17("Add a grey heron")} ${keepLine()}`, { v: 1 }, { duration: -1 });
vid(FX, E, "사람 바꾸기 + 지킬 말", `${appMark(s17("Replace the whole person"))} ${keepLine()}`, { v: 1, i: 1 });
vid(F31, E, "글자 바꾸기(적힌 대로)", appMark(s17("In video 1, change")), { v: 1 }); vid(F31, E, "옷 갈아입히기(적힌 대로)", appMark(s17("Start from video 1 and dress")), { v: 1, i: 1 });
vid(F31, E, "카메라 다시 잡기(적힌 대로)", appMark(s17("Keep only the market hall")), { v: 1 }); vid(F31, E, "계절 + 지킬 말", `Winter now: ${s17("the pond is now ice")}. ${keepLine()}`, { v: 1 });
vid(F31, E, "블록아웃", `The red box becomes a taxi and the grey box becomes a delivery van. ${appMark(s17("Every route, pace"))}`, { v: 1 });

// 18절 — Muse
const s18 = V.sec(18), nora = () => s18.block("Nora from @Image1 stands"), hushed = { quiet: /Muse 는 (?:시키지|음악을)/ };
group = "18절 Muse — 글→영상 · 레퍼런스 · 소리";
vid(MV, T, "틀(그림 없이)", sub(sub(nora(), "Nora from @Image1", "Nora, a baker in her fifties,"), "the bakery in @Image2, the setting for the whole clip", "a narrow tiled bakery"), {}, { duration: 10 });
vid(MV, R, "틀(앱 표기로)", appMark(nora()), { i: 2 }, { duration: 10 });
vid(MV, R, "첫 · 중간 · 끝 장면", `${appMark(s18("The shot opens on @Image1."))} Nora lifts the tray and turns. ${appMark(s18("By the middle she stands"))} ${appMark(s18("The last frame is @Image3"))} ${s18("No speech.")} ${s18("No music.")}`, { i: 3 }, {}, hushed);
vid(MV, R, "동작 따라 하기", appMark(s18("The person from @Image1 performs")), { i: 1, v: 1 });
vid(MV, R, "목소리 맞추기", sub(appMark(s18("Nora speaks with the voice")), "…", "Five more minutes."), { i: 1, a: 1 });
vid(MV, R, "녹음 그대로 — 말 · 음악 알림 없음", `Nora from [Image 1] sings at the counter.\n${appMark(s18("Copy the audio from"))}`, { i: 1, a: 1 }, {}, hushed);
group = "18절 Muse — 편집 · 이어 만들기";
for (const [name, head] of [["한 줄", "Make the scarf yellow."], ["바꾸기", "Replace the bicycle with"], ["비 · 소리 더하기", "Add light rain and its sound"], ["카메라", "Make the camera circle"], ["자막 지우기", "Remove the subtitles."]]) vid(MV, E, name, s18(head), { v: 1 });
vid(MV, E, "원본 소리 지키기 — 말 · 음악 알림 없음", `${s18("Make the scarf yellow.")}\n${appMark(s18("Keep @Video1's original audio"))}`, { v: 1 }, {}, hushed);
vid(MV, E, "이어 만들기로 안 읽히게", appMark(s18("Restyle @Video1, do not")), { v: 1, i: 1 });
vid(MV, X, "이어 만들기 예", appMark(s18("Continue seamlessly from the previous")), { v: 1, i: 1 });

// 19절 — Omni
const s19 = V.sec(19); group = "19절 Gemini Omni — 작업마다";
vid(OM, T, "틀 예", s19.block("In a single continuous shot, no scene cuts: a handheld"), {}, { duration: 10 });
vid(OM, "image_to_video", "첫 프레임 예", s19("She steps off the kerb"), { i: 1 }); vid(OM, "image_to_video", "첫·끝(되풀이)", `The kite dips over the roof ${sub(s19("… and returns to exactly"), "… ", "")}. ${s19("No music.")}`, { i: 2 });
vid(OM, "reference_to_video", "레퍼런스 예", `${s19("The woman from [Image 1] opens")} ${s19("She walks with the pace")}`, { i: 3, v: 1 }); vid(OM, "reference_to_video", "밑그림 → 실사", s19("Take only the leap"), { i: 1 });
for (const [name, head] of [["더하기", "Add a small dog that trots"], ["지우기", "Make the umbrella invisible"], ["화풍", "Make this video a pencil"]]) vid(OM, "edit", `편집 · ${name}`, s19(head), { v: 1 });
vid(OM, "edit", "편집 · 글자", sub(s19("Change the sign to read"), "…", s19("Keep everything else the same.")), { v: 1 });
vid(OM, "extend", "이어 만들기", `${sub(s19("The scene continues"), "…", "and sets it down.")} ${s19("The oven fan carries on")}`, { v: 1 });

// 지침이 하지 말라는 꼴 · 빠뜨린 꼴 — 꼭 그 까닭으로 멈춰야 한다(점검이 느슨해지면 여기서 걸린다)
const halt = (models, mode, name, prompt, refs, set, stop) => vid(models, mode, name, prompt, refs, set, { stop });
group = "꼭 멈춤 — 시댄스";
halt(SD25, F, "대사 없음 줄 빠짐", s8("Keep the first frame's field of view and camera height. The curtain"), { i: 1 }, {}, /대사 없는 장면 제약이 없다/);
halt([SD25, SD20], F, "첫 프레임 모드에서 그림 부르기", `${s8("Use [Image 1] as the first frame.")} She turns from the window.${hush()}`, { i: 1 }, {}, /\[Image N\] 을 쓰지 말고/);
halt([SD25, SD20], E, "편집 — 닫는 문장 없음", s8("Edit [Video 1], changing only the red"), { v: 1 }, {}, /범위를 닫는 문장이 없다/);
halt(SD25, E, "편집 — 바뀐 뒤의 모습만", `A clear plastic umbrella crosses the wet street in [Video 1]. ${closeOne()}`, { v: 1 }, {}, /무엇을 바꾸는지가 없다/);
halt(SD25, E, "편집 — 영상 여럿인데 원본 지목 없음", `Change only the background to a snowy pier. [Video 2] supplies only the camera move. ${closeOne()}`, { v: 2 }, {}, /고칠 원본 하나를 \[Video N\] 으로/);
halt([SD25, SD20], X, "연장 — 방향 없음", `Extend [Video 1]. ${s8("Then the doorbell rings once")} ${hold()}`, { v: 1 }, {}, /연장인데 방향이 없다/);
halt(SD25, X, "연장 — '같은 대상 하나' 없음", `${s8("Extend [Video 1] forward. The new part")} ${s8("Then the doorbell rings once")}`, { v: 1 }, {}, /'같은 대상 하나' 문장이 없다/);
halt(SD25, R, "구도를 그림에 맡김(2절)", scene("[Image 1] is the hallway.", `Wide shot, ${V.sec(2)("matching the camera position of")}: she crosses to the door.`), { i: 1 }, {}, /구도를 레퍼런스 그림에 맡겼다/);
halt([SD25, SD20], T, "곁말 둥근 괄호(3절) — 클링 말투를 그대로 옮김", `Medium two-shot at a counter. ${s15("Clerk (dry, low voice")}`, {}, {}, /둥근 괄호/);
halt(SD25, T, "소수 초", scene("", "At 2.5 seconds she lifts the latch."), {}, {}, /소수 초/);
halt([SD25, HW, K4, F31], T, "본문이 한국어", "밤의 빵집에서 제빵사가 쟁반을 꺼낸다.", {}, {}, /본문이 한국어다/);
group = "꼭 멈춤 — MiniMax";
const noTime = /두 번째 샷부터는 컷 시각으로/;
halt(H3, R, "레퍼런스 본문 — 컷 시각 누락", sub(ref2va(), cutTime, "[Shot 2] "), RR, R12, noTime);
halt(H3, T, "글→영상 본문 — 컷 시각 누락", sub(t2va(), cutTime, "[Shot 2] "), {}, T8, noTime);
halt(H3, T, "세 칸 순서 틀림", "overall_soundscape: Rain.\n\nintegrated_multimodal_description: [Shot 1] A shop.\n\nnon_diegetic_music: N/A", {}, {}, /세 칸을 이 순서로/);
halt(H3, R, "여섯 칸 없이 세 칸으로", sub(t2va(), "[Shot 1]", "[Shot 1] <Picture 1>"), { i: 1 }, T8, /여섯 칸을 이 순서로/);
halt(H3, R, "[Image N] 표기", sub(ref2va(), "<Picture 1>", "[Image 1]"), RR, R12, /공식 표기 <Picture N>/);
halt(H3, F, "첫 프레임 정렬 문장 없음", t2va(), { i: 1 }, T8, /공식 정렬 문장/);
group = "꼭 멈춤 — 클링";
halt([K4, KO], E, "첫 문장에 Edit 없음", `Reference [Video 1]. ${s15("Change the car to deep")} ${s15("Keep everything else unchanged.")}`, { v: 1 }, {}, /첫 문장을 'Edit \[Video 1\]\.' 로/);
halt([K4, KO, O1], E, "3.0 편집 표 — 닫는 문장 없음", `${s15("Edit [Video 1].")} ${s15("Change the car to deep")}`, { v: 1 }, {}, /편집인데 지킬 것이 없다/);
halt(KO, R, "같은 이름 엘리먼트를 파일로", s15("[Image 1] sets materials"), { i: 1, names: ["florist.png"] }, ON, /엘리먼트 @\{florist\}/);
group = "꼭 멈춤 — FLUX · Muse · Omni";
halt(FX, E, "FLUX 편집 — 장면을 다시 설명만", "A taxi waits on a wet city street at night.", { v: 1 }, {}, /무엇을 바꾸는지가 없다/);
halt(F31, E, "FLUX 편집 — 지킬 말 없음", s17("Remove the traffic cone."), { v: 1 }, {}, /지킬 것이 없다/);
halt(FX, E, "FLUX 편집 — duration 을 적음", `${s17("Remove the traffic cone.")} ${keepLine()}`, { v: 1 }, { duration: 6 }, /편집은 길이를 정할 수 없다/);
halt(F31, R, "FLUX 회사 표기(image 1) 그대로", s17("Image 1 is the dancer."), { i: 2, v: 1 }, {}, /\[Image N\] 이 없다/);
halt([F31, MV], T, "소리 끄기", `${s18("No speech.")} A kettle steams on a table.`, {}, { generate_audio: false }, /소리가 늘 들어간다/);
halt(MV, R, "Muse 회사 표기(@Image1) 그대로", nora(), { i: 2 }, {}, /공식 문서의 표기다/);
halt(MV, E, "Muse 편집 — ONLY change · preserve 100%", `${sub(s18("ONLY change"), "…", "the scarf to yellow and")} ${s18("preserve 100%")} of the rest.`, { v: 1 }, {}, /ONLY change/);
halt(MV, F, "Muse 첫 프레임 모드(없는 모드)", "She turns to the window.", { i: 1 }, {}, /첫 · 끝 프레임 모드가 없다/);
halt(OM, "edit", "Omni 편집에 [Video 1]", `Edit [Video 1]. ${s19("Make this video a pencil")}`, { v: 1 }, {}, /Omni edit 는 앱이/);

// 이미지 — image-prompting.md
const SE = "seedream-5-5-261028", SP = "seedream-5-0-pro-260628", FI = "flux-3.1-image", ID = "ideogram-4-6", MI = "muse-image-2.0", GI = "gpt-image-2.6-sunburst", NB = "gemini-nano-banana-3", RC = "recraftv4_1", RP = "recraftv4_1_pro";
const p10 = P.sec(10), p11 = P.sec(11), p12 = P.sec(12), p13 = P.sec(13), p14 = P.sec(14), p15 = P.sec(15), p16 = P.sec(16);
// 한 대화에서 모델을 바꾸면 앞 모델의 표기로 쓰기 쉽다(요구 R42) — 제 절이 쓰지 말라는 표기면 멈추고, 되는 것은 막지 않는다
group = "섞인 틀: 다른 모델의 표기로 쓰면 확인에서 멈춤"; used = []; lost = [];
const potter = "A potter lifts a grey bowl from the wheel in a sunlit workshop; medium shot, slow push-in.", close = " No speech. No music. No subtitles.", blocks = `SCENE CONTEXT\n${potter}\n\nOPTICS\n50mm lens at eye level.\n\nFINAL FRAME\nThe bowl rests on the shelf.\n\nNo speech. No music. No subtitles.`;
for (const m of [HW, HWP, H3, K4, K3, F31, MV]) vid(m, T, "시댄스 대사 { }", `${potter} She whispers {It held together.} No music. No subtitles.`, {}, {}, { stop: /다른 모델의 틀이 섞였다 — \{It held together\.\} 는 시댄스의 대사 표기다/ });
for (const m of [HW, K4, F31, MV]) vid(m, T, "시댄스 효과음 < >", `${potter} <wet clay slapping the wheel>${close}`, {}, {}, { stop: /시댄스의 효과음 표기다/ });
for (const m of [HW, H3, K3, F31, MV]) vid(m, T, "시댄스 블록 이름", blocks, {}, {}, { stop: /시댄스 블록이다/ });
vid(SD25, X, "연장에 대사 없음 줄이면 알림", "Extend [Video 1] forward. The new part opens on the last frame of [Video 1]: she faces the window. Then she sets the cup down. She is the same continuous person throughout, without duplication or splitting. No dialogue or narration.", { v: 1 }, {}, { note: /연장에 '대사 없음' 줄이 있다/ });
vid(K4, T, "클링 4.0 은 블록 이름이 된다", blocks, {}, { duration: 15 }, { quiet: /틀이 섞였다/ });
vid(MV, T, "【 】", `【Scene】${potter}${close}`, {}, {}, { stop: /【 】 는 시댄스 공식 틀의 표기다/ });
for (const m of [SD25, K4, HW]) vid(m, T, "MiniMax <d>", `${potter} The potter says <d>[English] It held together.</d> No music. No subtitles.`, {}, {}, { stop: /MiniMax 의 표기다/ });
vid(MV, T, "사용자 형식이면 알림만", `${potter} She whispers {It held together.} No music.`, {}, { user_format: true }, { note: /틀이 섞였다/ });
// 12/25 순회 점검 — 화면에 나올 글자는 따옴표 안이면 무엇이든 된다 · 멈춤 글이 시킨 대로 고치면 또 멈추지 않는다
for (const m of [HW, K4, F31, MV]) { vid(m, T, "따옴표 안 간판 글자", `${potter} The sign reads "【営業中】" and the screen shows "<title>Hello</title> { ok: 1 }".${close}`, {}, {}, { quiet: /틀이 섞였다/ }); vid(m, T, "한국어 대사 멈춤 글은 따옴표로", `${potter} She whispers 괜찮아 softly. No music. No subtitles.`, {}, {}, { stop: /본문이 한국어다 — 영어로 쓴다\(대사 · 화면 글자는 따옴표 안에만/ }); }
vid(H3, T, "MiniMax 한국어 대사 멈춤 글은 <d>", `${potter} She whispers 괜찮아 softly. No music.`, {}, {}, { stop: /대사는 <d>\[Korean\]/ });
vid(HW, T, "한 줄 블록 이름도 잡음", `**SCENE CONTEXT**: a workshop.\nOPTICS: 50mm lens.\n${potter}${close}`, {}, {}, { stop: /시댄스 블록이다/ });
for (const m of [HW, K4, F31, MV]) vid(m, T, "맞는 표기는 안 막음", `${potter} She says softly, "It held together." No music. No subtitles.`, {}, {}, { quiet: /틀이 섞였다/ });
group = "이미지 10절 시드림 — <point> · <bbox> · 배치 · 칠하기";
img([SE, SP], "<point> 바꾸기", p10("Replace the object at Image 1 <point>"), 1);
img([SE, SP], "<bbox> 바꾸기 + 지킬 상자", `${sub(p10("Replace the area of Image 1 <bbox>"), /\.$/, "")}${sub(p10("…, and keep the area Image 1"), "…", "")}`, 1);
img([SE, SP], "<bbox> 그림 → 그림", p10("Place the subject from Image 2 <bbox>"), 2);
img(SE, "한글 포스터", p10("Tall café poster.")); img(SE, "우선순위", p10("Keep the sofa shape from Image 1"), 2); img(SE, "투명 배지", p10("Take the badge from Image 1"), 2, { openai_bg_transparent: true });
img(SE, "bbox=[…] 배치 + 한글 문구", `A tea poster on cream paper. The headline "달빛상회" in bbox=[500, 200, 900, 800], bold brush lettering.`);
img(SE, "칠한 자리 고치기", `${p10("Green patch: a tall fern")} ${p10("Remove all the drawn marks")}`, 1); img(SE, "아이콘 한 벌", p10("Using the line weight and corner"), 1); img(SE, "입히기", p10("Dress the woman in Image 1"), 2);
group = "이미지 11절 FLUX — <id> + JSON 상자 · <ref_image_0> · 편집 표";
const box = () => p11("A quiet night-market poster, flat"), tall = { aspect: "3:4" }, inBox = /\\"[^"\\]+\\"/;
img(FI, "<id> + JSON 상자", box(), 0, tall); img(FI, "<id> + JSON — 한글 문구", sub(box(), inBox, "\\\"심야 영업\\\""), 0, tall); img(FI, "<id> + JSON — 한글 문구 · 줄바꿈", sub(box(), inBox, "\\\"심야\\n영업\\\""), 0, tall);
img(FI, "문장 속 한글 문구", `A neon sign on a wet alley wall reads "심야 영업", ${p11("glowing red neon tubing")}.`, 0, tall); img(FI, "문장 속 한글 문구 · 진짜 줄바꿈", `A neon sign on a wet alley wall reads "심야\n영업", ${p11("glowing red neon tubing")}.`, 0, tall);
img(FI, "<ref_image_0> 옮기기", p11("Modify <ref_image_0> by moving"), 1); img(FI, "<ref_image_0> 빼기", p11("Remove the parked scooter <scooter_1>"), 1);
img(FI, "<ref_image_0> 바꾸기", `Replace the lamp <lamp_1> in <ref_image_0>. Keep the rest unchanged. [${p11('{"id":"lamp_1"')}]`, 1);
for (const [name, head, n] of [["배경", "Replace the background with a rainy", 1], ["그림체", "Redraw as a woodblock", 1], ["더하기", "Add a small brass bell on", 1], ["빼기", "Remove the parked van and", 1], ["색", "Paint the car body", 1], ["재질", "Make the chair polished", 1],
  ["시간", "Make it a snowy", 1], ["글자", "Change only the wording", 1], ["옷", "Dress him in the grey", 2], ["시선", "Turn her head to face", 1]]) img(FI, `편집 표 · ${name}`, p11(head), n);
img(FI, "로고 얹기", p11("Print the logo from image 2"), 2); img(FI, "스케치 → 가구", p11("Turn the sketch in image 1"), 1);
group = "이미지 12 · 13절 Recraft · Ideogram";
img([RC, RP], "그림책 그림체", p12("Naive storybook illustration")); img(RP, "레퍼런스 그림체 + style_match", p12("Naive storybook illustration"), 2, { style_match: "precise" }); img(["recraftv4_1_vector", "recraftv4_1_pro_vector"], "아이콘 6개", p12("Exactly 6 line icons"));
const ideo = () => p13('{"high_level_description"'); img(ID, "JSON 완성 꼴", ideo(), 0, { aspect: "2:3" });
img(ID, "JSON — 한글 제목", sub(ideo(), /("text": ?")[^"]+/, "$1첫물차"), 0, { aspect: "2:3" });
img(ID, "문장 관계", p13("The blue kettle stands in front")); img(ID, "글자만 고치기", p13("Change only the word on the sign"), 1); img(ID, "커튼 고치기", p13("Change the curtains to rust"), 1); img(ID, "두 장", p13("Set the teapot from image 2"), 2);
group = "이미지 14 · 15 · 16절 Muse · GPT Image · Nano Banana";
img(MI, "여러 장 합치기", p14("The man from [Image 1] sits"), 3); img(MI, "편집", `Edit [Image 1]: make the jacket red. ${p14("Keep the framing, face, pose")}`, 1);
img(GI, "이름표 덩어리 · 제외 한 줄", `${p15("A product photograph for an online")}.\nScene: a pale stone shelf.\nSubject: a brown glass bottle.\n${p15("No extra text, logos or")}`, 0, { aspect: "1:1", complexity: "medium" });
img(GI, "간판", p15("A square enamel shop sign")); img(GI, "콘티 칸", `A four-panel storyboard page in a 2 by 2 grid, equal panels. ${p15("Panel 2: she lifts the lid")}.`, 0, { aspect: "3:2", complexity: "high" });
img(NB, "더하기", p16("Add a small brass bell to the door"), 1); img(NB, "한 곳만", p16("Change only the rug to"), 1); img(NB, "한글 메뉴", p16("A folded paper menu")); img(NB, "세 그림 합치기", p16("Seat the woman from the first image"), 3); img(NB, "레퍼런스 부르기(2절)", P.sec(2)("Use the first image for her face"), 3);
group = '이미지 — {"name": …} 작업 예';
const jobLines = P.lines.map((s, i) => [s, i + 1]).filter(([s]) => /^`\{"name":/.test(s));
if (!jobLines.length) { lost.push('image-prompting.md 「{"name": …}」 작업 예 줄'); img(NB, "작업 예", "A kettle."); }
for (const [line, n] of jobLines) {   // … 는 채울 자리라 짧은 구절로 메운다
  let o = {}; try { o = JSON.parse(line.replace(/^`|`$/g, "")); } catch (e) { lost.push(`image-prompting.md ${n}행 작업 예가 JSON 으로 안 읽힘(${e.message})`); }
  const { name = `${n}행`, model = NB, prompt = "", refs, ...set } = o; used.push(`image-prompting.md ${n}행`);
  put("nb", group, model, "", name, prompt.replace(/…/g, "in soft window light"), { i: refs?.length || 0, why: refs?.[0]?.why }, set);
}
group = "꼭 멈춤 — 이미지";
img([FI, NB, SE], "본문이 한국어", "비 오는 골목의 네온 간판.", 0, {}, { stop: /본문이 한국어다/ });

// ------------------------------------------------------------------ 가짜 앱 둘
let sent = 0; const json = (res, body, c = 200) => { res.writeHead(c, { "Content-Type": "application/json" }); res.end(JSON.stringify(body)); };
const VERSION = "26.12.9999-test", lockAll = { ratioLocked: true, durationLocked: true }, lockRatio = { ratioLocked: true };
const mode = (id, image, video, audio, x = {}) => ({ id, name: id, refs: { image, video, audio }, ratioLocked: false, durationLocked: false, returnLastFrame: false, ...x });
const model = (id, provider, resolutions, min, max, modes, x = {}) => ({ id, name: id, provider, guide: null, needsGrant: false, duration: { min, max, auto: ["byteplus", "alibaba"].includes(provider) }, resolutions, fourKNeedsGrant: false, defaults: { resolution: resolutions[0], ratio: "16:9", duration: 5 }, draft: null, outputFormats: [], modes, tasks: null, notes: [], ...x });
const fmt = { outputFormats: [{ id: "mp4", label: "mp4", isDefault: true }, { id: "mov", label: "mov", isDefault: false }] };
const sdModes = (i, v, a, lock) => [mode(T, 0, 0, 0), mode(F, 1, 0, 0, lock ? lockRatio : {}), mode(FL, 2, 0, 0, lock ? lockRatio : {}), mode(R, i, v, a), mode(E, i, v, a, lock ? lockAll : {}), mode(X, lock ? i : 0, v, lock ? a : 0, lock ? lockRatio : {})];
const hw = [mode(T, 0, 0, 0), mode(F, 1, 0, 0), mode(FL, 2, 0, 0), mode(R, 50, 10, 10), mode(E, 50, 10, 10, lockAll), mode(X, 0, 10, 0, lockRatio)];
const mm = [mode(T, 0, 0, 0, { noAdaptive: true }), mode(F, 1, 0, 0, lockRatio), mode(FL, 2, 0, 0, lockRatio), mode(R, 9, 3, 3)], kl = [mode(T, 0, 0, 0), mode(F, 1, 0, 0, lockRatio), mode(FL, 2, 0, 0, lockRatio), mode(R, 10, 5, 0), mode(E, 9, 5, 0)];
const fx = [mode(T, 0, 0, 0), mode(F, 1, 0, 0), mode(R, 8, 8, 8), mode(E, 8, 1, 8, lockAll)], FR = ["720p", "1080p", "2k", "4k"], noAd = { noAdaptive: true };
const MODELS = [model(SD25, "byteplus", ["720p", "480p", "1080p", "4k"], 4, 30, sdModes(30, 10, 10, true), { guide: "sd25-pe", ...fmt }), model(SD20, "byteplus", ["720p", "480p", "1080p", "4k"], 4, 15, sdModes(9, 3, 3, false), { guide: "sd2-pe" }),
  model(HW, "alibaba", ["720p", "480p", "1080p"], 2, 45, hw, fmt), model(HWP, "alibaba", ["720p", "480p", "1080p", "4k"], 2, 45, hw, fmt), model(H3, "minimax", ["768p", "2k"], 4, 15, mm, { refTotalMax: 12 }), model(HS, "minimax", ["768p", "480p"], 4, 15, mm, { refTotalMax: 12 }),
  model(K4, "kling", ["720p", "1080p", "4k"], 3, 30, kl), model(KF, "kling", ["720p"], 3, 20, kl), model(K3, "kling", ["720p", "1080p", "4k"], 3, 15, kl.slice(0, 3)), model(KO, "kling", ["720p", "1080p", "4k"], 3, 15, [mode(R, 7, 1, 0), mode(E, 4, 1, 0, lockAll)]), model(O1, "kling", ["720p", "1080p"], 3, 10, kl),
  model(F31, "bfl", FR, 5, 20, fx, { audioOnly: true, refTotalMax: 8 }), model(F31F, "bfl", FR, 5, 20, fx, { audioOnly: true, refTotalMax: 8 }), model(F3, "bfl", FR, 5, 20, [mode(T, 0, 0, 0), mode(FL, 2, 0, 0), mode(X, 20, 1, 5, lockRatio)]),   // FLUX 3 은 앱에 없다 — 프롬프트만 쓰는 예문도 같은 점검으로 본다
  model(MV, "meta", ["720p"], 4, 30, [mode(T, 0, 0, 0, noAd), mode(R, 20, 5, 5, noAd), mode(E, 20, 1, 5, lockAll), mode(X, 20, 1, 5, lockRatio)], { audioOnly: true }),
  model(OM, "gemini", ["720p", "1080p", "4k"], 3, 15, [], { tasks: [[T, 0, 0], ["image_to_video", 2, 0], ["reference_to_video", 10, 3], ["edit", 0, 1], ["extend", 0, 1]].map(([id, image, video]) => ({ id, name: id, refs: { image, video, audio: 0 } })) })];
const allowed = MODELS.map((m) => m.id), FEATURES = ["send-any-project", "agent_model_defaults", "asset_refs", "wait_reason", "card_flags"], right = { allowedModels: allowed, fourK: true, fourK25: false };
const manual = { app: "seedance", appVersion: "26.12.9999", version: VERSION, features: FEATURES, ratios: { seedance: ["adaptive", "21:9", "16:9", "4:3", "1:1", "3:4", "9:16"], omni: ["16:9", "9:16"] }, outputCount: { min: 1, max: 3 }, models: MODELS,
  settings: Object.fromEntries(["model", "mode", "omniTask", "ratio", "duration", "resolution", "output_count", "generate_audio", "return_last_frame", "draft", "output_format", "dynamic_range", "audio_mode", "multi_shot", "quality"].map((k) => [k, k])) };
const elements = [{ name: "florist", category: "character", description: "시험 인물", images: 1 }, { name: "mina", category: "character", description: "시험 인물", images: 1 }];
const answer = { "projects.list": { projects: [{ id: "p1", name: "시험", group: "", billing: { name: "시험 코드", id: "b1" }, ...right, current: true, shown: true }] }, "collections.list": { collections: [{ name: "시험", boundTo: ["시험"], elements }] }, "cards.list": { cards: [] } };
const sdApp = http.createServer((req, res) => { let b = ""; req.on("data", (d) => (b += d)); req.on("end", () => {
  if (req.url.startsWith("/api/agent/manual")) return json(res, { ok: true, version: VERSION, manual, text: "# 가짜 설명서" });
  if (req.url.startsWith("/api/agent/status")) return json(res, { ok: true, screenAlive: true, project: "시험", billing: "시험 코드", ...right, generating: 0, billingReady: true, composer: true, pending: 0, features: FEATURES, manualVersion: VERSION, manualStale: false });
  if (req.url.startsWith("/api/agent/commands")) return json(res, { ok: true, id: "c1", status: "done", result: answer[JSON.parse(b || "{}").command] || {} });
  if (req.url.startsWith("/api/agent/jobs")) sent++;
  json(res, { error: "없음" }, 404); }); });
const wide = ["auto", "1:1", "3:2", "2:3", "4:3", "3:4", "4:5", "5:4", "16:9", "9:16", "21:9", "9:21", "2:1", "1:2", "custom"], K124 = ["1K", "2K", "4K"], rec = { opts: ["colors", "background_color", "style_match"], aspects: wide.filter((a) => !["21:9", "9:21", "custom"].includes(a)), refLimit: 10 };
const SPECS = { [SE]: { aspects: wide, resolutions: ["1K", "1.5K", "2K", "4K"], showBackground: true, refLimit: 10 }, [SP]: { aspects: wide, resolutions: ["1K", "1.5K", "2K"], refLimit: 10 },
  [GI]: { aspects: wide, resolutions: K124, qualities: ["low", "medium", "high", "xhigh", "max", "auto"], showQuality: true, complexities: ["low", "medium", "high"], formats: ["png", "gif", "svg"], showBackground: true, refLimit: 16 },
  [FI]: { vendor: "bfl", opts: ["grounding"], source: true, aspects: wide, resolutions: K124, showQuality: true, qualities: ["fast", "quality"], startResolution: "2K", defaultQuality: "quality", refLimit: 10 },
  [RC]: { ...rec, resolutions: ["1K"] }, [RP]: { ...rec, resolutions: ["2K"] }, recraftv4_1_vector: { ...rec, resolutions: ["SVG"], showResolution: false }, recraftv4_1_pro_vector: { ...rec, resolutions: ["SVG"], showResolution: false },
  [ID]: { opts: ["magic_prompt"], source: true, aspects: wide, resolutions: K124, startResolution: "2K", showQuality: true, qualities: ["low", "medium", "high"], showBackground: true, refLimit: 5 }, [MI]: { opts: [], aspects: wide.slice(0, 6).concat("16:9", "9:16"), resolutions: ["1K", "2K"], refLimit: 10 },
  [NB]: { aspects: wide.slice(0, 11), resolutions: ["1K", "2K", "4K", "8K"], startResolution: "4K", showBackground: true, refLimit: 14 } };
const appJs = `const MODEL_SPECS = {\n${Object.entries(SPECS).map(([k, v]) => `  "${k}": { ${Object.entries(v).map(([a, b]) => `${a}: ${JSON.stringify(b)}`).join(", ")} },`).join("\n")}\n};\n`;
const nbGet = { "/api/projects": { projects: [{ pid: "p1", name: "시험탭" }], active: "p1", features: ["agent_pid"], restoring: false }, "/api/billing/state": { ok: true, confirmed: true, team_id: "t1", project_id: "pj1" }, "/api/billing/catalog": { teams: [{ id: "t1", name: "시험팀" }], projects: [{ id: "pj1", name: "시험프로젝트" }] },
  "/api/settings": { model: "gemini-3-pro-image", resolution: "1K", aspect: "auto", quality: "medium", complexity: "high", count: 1, output_format: "png", openai_bg_transparent: false, vendor_opts: { grounding: "off", magic_prompt: false, colors: [], background_color: "", style_match: "flexible" } } };
const nbApp = http.createServer((req, res) => { const p = new URL(req.url, "http://x").pathname; if (req.method === "POST" && /generate|jobs|queue/.test(p)) sent++;
  if (p === "/" || p === "/static/app.js") { res.writeHead(200, { "Content-Type": "text/html" }); return res.end(p === "/" ? '<meta name="nb-csrf" content="tok">' : appJs); }
  json(res, nbGet[p] || {}); });
for (const s of [sdApp, nbApp]) await new Promise((r) => s.listen(0, "127.0.0.1", r));

// ------------------------------------------------------------------ 돌리기 — 여러 작업을 한 jobs.json 에
const HOME = path.join(TMP, "home"), FT = path.join(TMP, "temp"), REFS = path.join(TMP, "refs"); for (const d of [HOME, FT, REFS]) fs.mkdirSync(d);
const catalog = path.join(TMP, "catalog.json"), rec0 = JSON.parse(read(GEN, "models.json")); fs.writeFileSync(catalog, JSON.stringify({ rules: rec0.rules, recommend: rec0.models, pricing: JSON.parse(read(GEN, "official", "pricing.json")).models }));
const png = Buffer.alloc(64); Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]).copy(png); png.writeUInt32BE(13, 8); png.write("IHDR", 12); png.writeUInt32BE(1600, 16); png.writeUInt32BE(900, 20);
const ref = (name) => { const f = path.join(REFS, name); if (!fs.existsSync(f)) fs.writeFileSync(f, name.endsWith(".png") ? png : "x"); return f; };
const many = (n = 0, f) => Array.from({ length: n }, (_, i) => f(i));
function jobOf(c) {
  const pics = many(c.refs.i, (i) => ({ path: ref(c.refs.names?.[i] || `pic${i + 1}.png`), why: c.refs.why || `사진 ${i + 1} — 정한 것만 가져온다` }));
  if (c.app === "nb") return { name: c.id, model: c.model, prompt: c.prompt, ...(pics.length ? { refs: pics } : {}), ...c.set };
  const m = MODELS.find((x) => x.id === c.model), omni = m.provider === "gemini", mo = (omni ? m.tasks : m.modes).find((x) => x.id === c.mode);
  if ([F, FL, "image_to_video"].includes(c.mode)) pics.forEach((r, i) => { r.role = i ? "last_frame" : "first_frame"; });
  const refs = [...pics, ...many(c.refs.v, (i) => ({ path: ref(`v${i + 1}.mp4`), why: `영상 ${i + 1} — 정한 몫만` })), ...many(c.refs.a, (i) => ({ path: ref(`a${i + 1}.mp3`), why: `소리 ${i + 1} — 정한 몫만` }))];
  const j = { name: c.id, prompt: c.prompt, model: c.model, ...(omni ? { omniTask: c.mode } : { mode: c.mode }), resolution: m.resolutions[0], ratio: "16:9", duration: 5, output_count: 1, ...(omni || c.set.audio_mode ? {} : { generate_audio: true }), ...(m.outputFormats.length ? { output_format: "mp4" } : {}), ...(refs.length ? { refs } : {}) };
  if (mo?.ratioLocked || ["edit", "extend"].includes(c.mode)) delete j.ratio;   // 비율 · 길이를 원본이 정하는 모드는 적지 않는다
  if (mo?.durationLocked || c.mode === "edit") delete j.duration;
  return { ...j, ...c.set };
}
let files = 0;
const dry = (app, jobs) => new Promise((done) => {
  const file = path.join(TMP, `jobs_${++files}.json`), url = (s) => `http://127.0.0.1:${s.address().port}`;
  fs.writeFileSync(file, JSON.stringify(app === "sd" ? { manual: VERSION, project: "시험", billing: "시험 코드", defaults: {}, jobs } : { tab: "시험탭", jobs }));
  const p = spawn(process.execPath, [path.join(SCRIPTS, app === "sd" ? "send-to-seedance.mjs" : "send-to-nanobanana.mjs"), file, "--dry-run"], { windowsHide: true, env: { ...process.env, FREEWILL_SD_URL: url(sdApp), FREEWILL_NB_URL: url(nbApp), USERPROFILE: HOME, HOME, APPDATA: path.join(HOME, "AppData"), LOCALAPPDATA: path.join(HOME, "AppData"), TEMP: FT, TMP: FT, TMPDIR: FT, FREEWILL_FROM_BOARD: "", FREEWILL_STATUS_FILE: "", FREEWILL_CATALOG_FILE: catalog } });
  let so = "", se = ""; p.stdout.on("data", (d) => (so += d)); p.stderr.on("data", (d) => (se += d)); const t = setTimeout(() => p.kill(), 60000);
  p.on("close", (code) => { clearTimeout(t); done({ code, so, se }); });
});
const about = (text, c) => text.split("\n").filter((l) => l.includes(c.id)).map((l) => l.replace(/^\s*-\s*/, "").replace(new RegExp(`${c.id}: `), "").trim());
// 멈춘 작업은 까닭을 적고 빼서, 남은 것으로 다시 — 앞 단계에서 멈춘 작업이 뒤 단계를 가리지 않게
async function sweep(list) {
  let left = list;
  while (left.length) {
    const { code, so, se } = await dry(left[0].app, left.map(jobOf)), stops = se.split("확인할 것 (논리")[0];
    if (code === 0) { for (const c of left) c.notes = about(`${so}\n${se}`, c); return; }
    const hit = left.filter((c) => (c.stops = about(stops, c)).length);
    if (!hit.length && left.length > 1) { const half = left.length >> 1; await sweep(left.slice(0, half)); left = left.slice(half); continue; }   // 이름 없이 멈추면 나눠서 누구인지 찾는다
    if (!hit.length) { left[0].stops = [`종료 ${code}: ${(stops || so).trim().replace(/\s*\n\s*/g, " ").slice(0, 500)}`]; return; }
    left = left.filter((c) => !hit.includes(c));
  }
}
cases.forEach((c, i) => { c.id = `x${String(i + 1).padStart(3, "0")}`; c.stops = []; c.notes = []; });
const runs = [], ready = cases.filter((c) => !c.lost.length);
for (const app of ["sd", "nb"]) for (const bad of [false, true]) { const list = ready.filter((c) => c.app === app && !!c.want.stop === bad), size = 24; for (let i = 0; i < list.length; i += size) runs.push(list.slice(i, i + size)); }
await Promise.all(Array.from({ length: 4 }, async () => { while (runs.length) await sweep(runs.shift()); }));

// ------------------------------------------------------------------ 가르기
const wrong = (c) => {
  if (c.lost.length) return `지침에서 못 찾음 — ${c.lost.join(" · ")}. 예문이 바뀌었으면 이 시험의 앞머리를 새 글로`;
  if (c.want.stop) return c.stops.some((s) => c.want.stop.test(s)) ? "" : c.stops.length ? `다른 까닭으로 멈춤(기대 ${c.want.stop}): ${c.stops.join(" / ")}` : `멈춰야 하는데 나감(기대 ${c.want.stop})`;
  if (c.stops.length) return `멈춤: ${c.stops.join(" / ")}`;
  if (c.want.note && !c.notes.some((s) => c.want.note.test(s))) return `알림이 떠야 하는데 없음(기대 ${c.want.note})`;
  const noisy = c.want.quiet && c.notes.filter((s) => c.want.quiet.test(s));
  return noisy?.length ? `뜨지 않아야 할 알림: ${noisy.join(" / ")}` : "";
};
for (const g of new Set(cases.map((c) => c.group))) {
  const mine = cases.filter((c) => c.group === g), bad = mine.map((c) => [c, wrong(c)]).filter(([, w]) => w);
  ok(!bad.length, `${g}(${mine.length}건)`, bad.map(([c, w]) => `- ${c.name} · ${c.model}${c.mode ? ` ${c.mode}` : ""}${c.lines.length ? ` · ${[...new Set(c.lines)].join(", ")}` : ""}\n  ${w}`).join("\n"));
}
ok(sent === 0, "보내기 요청은 한 번도 나가지 않음(확인만)", `${sent}번`);

sdApp.close(); nbApp.close(); fs.rmSync(TMP, { recursive: true, force: true });
console.log(out.join("\n"));
const failed = out.filter((l) => l.startsWith("✗")).length;
console.log(`${out.length - failed} / ${out.length}`);
process.exitCode = failed ? 1 : 0;
