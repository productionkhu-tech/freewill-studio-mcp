# Third-party notices / 외부 공식 스킬 출처

`plugins/freewill-studio/skills/freewill-generate/official/` contains official prompting skills copied **unmodified**
from the sources below by `sync/sync.mjs`. How they are used is defined in our own `GUIDE.md`.

`official/` 의 내용은 아래 원본을 고치지 않고 그대로 받아 온 것이다. 쓰는 방식만 우리 지침(`GUIDE.md`)에서 정한다.
자유 이용 라이선스가 없는 문서(OpenAI·BytePlus 문서)는 저장소에 복사하지 않고, 커넥터가 요청 때 원문에서 바로 받아 내려준다.

| Folder | Source | License |
|---|---|---|
| `sd25-pe`, `sd2-pe` | BytePlus ModelArk — https://arkdocs-en.tos-ap-southeast-1.volces.com/skills/ (published by BytePlus for agent installation; its prompt guide recommends installing it) | No license stated by the publisher. Included unmodified with attribution for our team's use; will be removed on the publisher's request. |
| `happywan-pe-en`, `happywan-clay-render-en` | HappyWan (Alibaba) — https://www.happywan.cn/.well-known/agent-skills/index.json (published by HappyWan for agent installation; the English editions of its prompt and clay-render skills) | No license stated by the publisher. Included unmodified with attribution for our team's use; will be removed on the publisher's request. |
| `gemini-omni-flash-api` | Google — https://github.com/google-gemini/gemini-skills | Apache License 2.0 |
| `imagegen` | OpenAI — https://github.com/openai/skills | Apache License 2.0 |
| `higgsfield-generate` | Higgsfield — https://github.com/higgsfield-ai/skills | MIT License |
| `gpt-image` | OpenAI developer docs — https://developers.openai.com/api/docs/guides/image-prompting | **Not copied into this repository.** The connector fetches the page when asked and serves only the prompting text (code samples and images removed), with the source URL. |
| `seedream` | BytePlus ModelArk docs — https://docs.byteplus.com/en/docs/ModelArk/seedream-4-0-5-0-prompt-guide | **Not copied into this repository.** The connector fetches the page when asked and serves the guide's own Markdown (images and layout tags removed), with the source URL. |
| `nano-banana`, `veo` | Google AI Studio documentation — https://aistudio.google.com/docs/image-generation , https://aistudio.google.com/docs/veo (formerly ai.google.dev; the "Model selection" / "Prompting guide and strategies" / "Veo prompt guide" and "Limitations" sections only; code-sample tabs, the Google Search grounding example and images removed) | Creative Commons Attribution 4.0 (CC BY 4.0) per https://aistudio.google.com/docs/documentation-policy . Text unmodified apart from the section extraction; source URL kept at the top of each `GUIDE.md`. |
| `kling-ai-generate-video` | KLING AI — https://github.com/klingai-tech/claude-plugin (official Claude plugin; only `SKILL.md` and the prompt-writing references are copied — MCP/OAuth/billing workflows are not used) | MIT License (Copyright (c) 2026 KLING AI Pte Ltd — see below; LICENSE.md is kept in each copied folder) |
| `kling-video`, `kling-video-prompts`, `kling-video-3-omni`, `kling-video-o1` | Kling API documentation — https://kling.ai/document-api/ | **Not copied into this repository** (no license stated). The connector fetches the page when asked and serves only the prompt-guide parts. |
| `gemini-omni-docs` | Google AI Studio documentation — https://aistudio.google.com/docs/omni (prompting-related sections only, code removed) | Same terms as `nano-banana`, `veo` above |
| `seedream-edit`, `seedream-5-5` | BytePlus ModelArk docs — https://docs.byteplus.com/en/docs/modelark | **Not copied into this repository.** Fetched by the connector on request |
| `flux-image*`, `flux-video*` | Black Forest Labs docs — https://docs.bfl.ai | **Not copied** (no license stated). Fetched by the connector on request |
| `recraft` | Recraft docs — https://www.recraft.ai/docs | **Not copied** (no license stated). Fetched by the connector on request |
| `ideogram*` | Ideogram docs — https://docs.ideogram.ai | **Not copied** (no license stated). Fetched by the connector on request |
| `muse-image`, `muse-video` | Meta Model API docs — https://dev.meta.ai/docs | **Not copied** (no license stated). Fetched by the connector on request |
| `minimax-video*` | MiniMax docs — https://platform.minimax.io/docs | **Not copied** (no license stated). Fetched by the connector on request |
| `flux-3-cinematic-inserts`, `flux-3-audio-dialogue`, `flux-3-archival-formats` | Black Forest Labs — https://github.com/black-forest-labs/skills | MIT License (Copyright (c) 2026 Black Forest Labs Inc.) — see the MIT text below; the notice is kept in each folder |

## Apache License 2.0

`gemini-omni-flash-api` and `imagegen` are distributed under the Apache License, Version 2.0. A full copy of the
license text is included at `plugins/freewill-studio/skills/freewill-generate/official/imagegen/LICENSE.txt`
(also available at https://www.apache.org/licenses/LICENSE-2.0). The files are not modified.

## MIT License — higgsfield-generate

MIT License

Copyright (c) 2026 Higgsfield AI

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## MIT License — kling-ai-generate-video

MIT License

Copyright (c) 2026 KLING AI Pte Ltd

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
