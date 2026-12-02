#!/usr/bin/env node
// 훅 껍데기(바꾸지 않는다) — 실제 일은 hook-logic.mjs. 보드 서버가 새 채팅 때 받아 둔 서명된 판이 있으면 그것, 없으면 플러그인 것(훅은 인터넷을 안 씀 · 빨리 끝남).
// 어떤 오류든 조용히 넘어간다(대화를 막지 않게).
import path from "node:path"; import { fileURLToPath, pathToFileURL } from "node:url";
const own = path.join(path.dirname(fileURLToPath(import.meta.url)), "hook-logic.mjs");
let f = own;
try { const live = await import("../board/live.mjs"); f = live.resolve("hooks/hook-logic.mjs"); } catch {}
try { await import(pathToFileURL(f).href); }
catch { if (f !== own) { try { await import(pathToFileURL(own).href); } catch {} } }
