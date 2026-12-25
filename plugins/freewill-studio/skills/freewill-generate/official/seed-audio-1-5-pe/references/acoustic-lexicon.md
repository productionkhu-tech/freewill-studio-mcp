# High-Distinctiveness Bilingual Acoustic Lexicon & Four-Pillar Soft Budgets

This lexicon provides curated bilingual (English / Chinese) acoustic terms to replace vague filler (such as “nice voice,” “rich effects,” or “good background music”) with concrete, audible detail for SeedAudio.

> **Core boundaries**:
> - **When an audio reference (`@音频X`) is bound, never use the inherent voice-profile terms below to guess age, gender, register, texture, or accent**, so reference timbre is not overridden.
> - **When there is no audio reference (pure T2A)**, retain all user-supplied voice traits first; for omitted traits, conservatively choose 3–5 fitting, non-extreme physical voice traits supported by role title, relationship, and genre, and place them inside the character's first-appearance parentheses.
> - Only apply physical materials and spatial reflections supported by source actions or settings; never invent unmentioned materials or unrelated sound sources.

---

## 1. Four-Pillar Soft Length Budgets & Slot Order

Budgets are practical guidance against over-writing or under-specification; explicit user requirements always take priority.

| Pillar / Slot | Where it goes | Soft target & slot order | Guardrails |
| --- | --- | --- | --- |
| **First-appearance speaker profile** | Inside parentheses `(...)` on first utterance | **~15–30 CN chars / 10–25 EN words (3–5 traits)**: `age & gender → register & body → vocal texture/grain → stable demeanor → accent / @音频X` | Avoid >38 CN chars; never place clothing/appearance, transient emotion, or phone/door channel filters inside parentheses |
| **Current-line delivery** | Outside parentheses, before the colon/quote | **~4–20 CN chars / 3–14 EN words (1–3 cues)**: channel feel / breath cue / tone & pace + precise vocal verb | Keep plain dialogue concise (“says” / “asks softly”); avoid synonym stacks |
| **First full score / new cue** | Front-loaded global block or cue-switch point | **~45–85 CN chars / 30–65 EN words (4 items)**: `genre & mood → 1–3 lead/pad instruments & techniques → approx. BPM/meter/mode → vocal ducking & ending` | Avoid >130 CN char psychological essays; **never write “no voices / 无人声” when the piece has speech**—write “purely instrumental, no singing or lyrics” |
| **Same-cue continuation / exit** | Mid-piece changes or ending | **~5–15 CN chars / 4–12 EN words**: local shift, dropout/resumption, abrupt stop, or fade-out | Do not repeat full BPM/key/instrumentation for the same continuous cue |
| **Single transient foley / SFX** | Anchored before/during/after lines or in its interval | **~12–35 CN chars / 8–25 EN words**: `relational timing connector → physical material & action → attack texture → distance & clean decay` | Focus on 1–2 key actions per window; for close-up contacts state crisp onset and clean stop on release |
| **Opening space & ambience bed** | Beginning of prompt or real scene switch | **~20–50 CN chars / 12–35 EN words**: `specific physical space → reverb wet/dry & proximity → continuous bed → duration scope` | State one unchanged space only once; never front-load an ending-only ambience across the whole piece |

---

## 2. Stable Vocal Profile Terms (Pure T2A Without `@音频X` Only)

### Age & Gender Baseline
- `young adult male (20s)` / `青年男性`
- `young adult female (20s)` / `青年女性`
- `late-20s to 30s male` / `中青年男性`
- `late-20s to 30s female` / `中青年女性`
- `middle-aged male (35-50)` / `中年男性`
- `middle-aged female (35-50)` / `中年女性`
- `late-50s older male` / `中老年男性`
- `elderly male (65+)` / `老年男性`
- `elderly female (65+)` / `老年女性`
- `teenage boy (13-18)` / `少年男性`
- `teenage girl (13-18)` / `少女 / 少年女性`
- `young boy / little girl (6-11)` / `男童 / 女童`
- `toddler / babyish child voice` / `幼童 / 软糯奶音`
- `androgynous neutral voice` / `中性声线`

### Pitch Register & Body
- `deep low-pitched voice` / `嗓音低沉`
- `slightly low register` / `嗓音偏低`
- `slightly high register` / `音调偏高`
- `rich full-bodied voice` / `嗓音浑厚`
- `mellow resonant voice` / `嗓音醇厚`
- `clear ringing voice` / `声线清亮`
- `bright vibrant voice` / `嗓音明亮`
- `soft gentle / warm velvety timbre` / `嗓音柔和 / 温润`
- `crisp transparent timbre` / `清脆通透`
- `thick broad / slender thin / light thin voice` / `嗓音偏粗 / 偏细 / 单薄`
- `strong chest resonance` / `胸腔共鸣明显`

### Vocal Texture & Grain
- `slightly husky / lightly raspy` / `轻微沙哑 / 略带沙哑`
- `gravelly smoky rasp` / `嗓音粗粝沙哑 / 烟嗓`
- `slight nasal resonance` / `轻微鼻音`
- `magnetic captivating timbre` / `富有磁性`
- `subtle vocal fry` / `轻微气泡音`
- `dry tight throat with raw breath grain` / `喉咙干涩发紧 / 呼吸颗粒感`

### Stable Demeanor
- `calm composed and restrained` / `沉稳克制`
- `warm and kindly` / `温和慈祥`
- `warm approachable / relaxed and poised` / `亲和自然 / 松弛`
- `intellectual and poised` / `知性优雅`
- `crisp professional and brisk` / `职业干练利落`
- `cool stoic and detached` / `清冷疏离`
- `brisk lively and expressive` / `爽利活泼`
- `flat synthetic robotic tone` / `平滑机械无起伏` (only when AI/robotic/terminal voice is explicitly requested)

---

## 3. Vocal Action Verbs & Paralinguistic Cues (Outside Parentheses)

### Precise Vocal Action Verbs
Choose action verbs that carry intonation naturally rather than piling adverbs onto “says”:
- Conversation: `says / replies / responds softly / explains / adds` (`说道 / 回应道 / 轻声应道 / 解释道 / 补充道`)
- Questioning: `asks / presses / retorts / questions sharply / demands` (`问道 / 追问道 / 反问道 / 质问道 / 逼问道`)
- Narration: `narrates steadily / recounts slowly / reads / announces / recites` (`平稳地讲述道 / 缓缓叙述道 / 朗读道 / 播报道 / 吟诵道`)
- Emotion & hush: `speaks softly / mutters / exclaims / barks sharply` (`轻声说道 / 低声自语道 / 惊呼道 / 厉声喝道`)
- Singing: `sings / hums softly` (`唱道 / 轻声哼唱道`)

### Paralinguistic & Breath Cues
- `lets out a soft sigh first` / `先轻叹一口气`
- `exhales a long weary breath` / `长吐一口浊气`
- `audible natural breaths between phrases` / `句间带自然轻微吸气声`
- `gasps sharply` / `倒吸一口凉气`
- `rapid panting / shaky breathing` / `急促喘息 / 呼吸微颤`
- `a brief soft chuckle / wry laugh` / `短促轻笑 / 苦笑一声`
- `a subtle swallow / soft scoff` / `轻吞咽一口 / 喉间轻哼`

---

## 4. Physical Space, Dry-Voice Anchor & Channel Filters

### Acoustic Space & Dry-Voice Baseline
- **Dry podcast / voiceover / audiobook anchor**: `quiet treated studio, ultra-low studio noise floor, dry close-mic transparent soundstage with no obvious room reverb` / `安静室内录音棚，极低电平录音室底噪，声场干净通透贴耳，无明显空间混响`
- `small wooden room/study, dry intimate close acoustics` / `狭窄木质卧室/书房，人声干涩贴耳`
- `cozy living room with soft short reverb` / `温馨客厅，柔和短混响`
- `tiled bathroom with bright slapback wet reverb` / `瓷砖浴室，高频明亮反射湿混响`
- `cavernous concrete underground garage with long cold reflective echo` / `空旷水泥地下车库，绵长冰冷反射回声`
- `enclosed metallic control cabin with tight metallic reflection` / `密闭金属控制舱，紧致金属短共鸣`
- `open outdoor space with clear foreground and natural distance decay` / `开阔户外自然空间，近景清晰、远景自然衰减`
- **Scene-switch contrast**: `acoustics shift abruptly through the opening door from a dry quiet interior into open outdoor wind` / `环境从安静室内推门转向开阔室外，混响骤然打开、风声放大`

### Channel & Obstruction Filters (Always Outside Parentheses)
- `through a telephone receiver with slight narrow-band distortion` / `透过电话听筒传来，带窄带电子微失真`
- `smartphone speakerphone playback with thin speaker resonance` / `手机免提外放声，带轻微扬声器单薄共鸣`
- `over a walkie-talkie radio with faint static and squelch click` / `无线电对讲机传声，伴随轻微电流杂音与按键静噪`
- `vintage AM radio / vinyl warm crackle and narrow-band filter` / `老式收音机/黑胶温暖沙沙底噪与窄频滤波`
- `muffled off-screen voice through a closed heavy door` / `隔着厚重房门传来的画外闷响，带有明显隔挡感`
- `tightly enclosed spacesuit helmet acoustics with subtle narrow-band comms filter` / `宇航服头盔内部极度密闭闷响，叠加轻微通讯窄带滤波`

---

## 5. Foley Relational Connectors & Physical Materials

### Six Relational Connectors (Avoid Isolated “A sound of X. A sound of Y.” Lists)
- `right at the start of the line, accompanied by...` / `句首伴随着……`
- `accompanied beneath speech by...` / `说话期间伴随着…… / 对话中夹杂着……`
- `during the brief mid-sentence pause...` / `句中停顿间隙里传来……`
- `right as the final syllable lands...` / `在话音落下的瞬间响起……`
- `immediately as the line ends...` / `句尾紧接着出现…… / 话音刚落响起……`
- `shortly after / followed closely by...` / `随后…… / 紧跟着……`
- **Close-up contact termination**: `crisp contact onset stopping cleanly upon release with no lingering tail` / `接触时给出清晰干脆的起音/钝实压声，离开时立即收住不拖尾`

### Footstep Matrix (Sole × Surface — Use Only When Supported)
- `crisp leather dress shoes on marble/tile floor` / `皮鞋踩踏大理石/瓷砖地面，清脆响亮`
- `sharp high-heel clicks on hard floor` / `高跟鞋踩踏硬质地面，节奏分明咔哒声`
- `heavy slow footsteps creaking wooden floorboards` / `木地板沉重缓慢脚步声与轻微地板吱呀`
- `frantic running footsteps on concrete pavement` / `水泥地急促奔跑脚步声`
- `sneakers jogging with slight sole squeak` / `运动鞋小跑与鞋底轻微摩擦`
- `boots crunching dry gravel and fallen leaves` / `靴底踩踏干燥碎石与枯枝落叶的咔嚓沙沙声`

### Everyday Micro-Actions & Objects (When Supported)
- `subtle clothing fabric rustle` / `轻微衣物布料摩擦声`
- `leather chair creak / swivel chair caster roll` / `皮质座椅受压摩擦声 / 转椅滚轮轻响`
- `crisp metallic latch click / old wooden door creaking open / heavy door slam` / `金属门锁咔哒转动声 / 老旧木门合页悠长吱呀声 / 房门沉重摔合闷响`
- `rapid page rustle / crisp pen strokes on paper` / `纸页快速翻动摩挲声 / 钢笔尖利落签字沙沙声`
- `ceramic mug set lightly on table / rich liquid pour / ice cubes clinking in glass` / `陶瓷杯轻放桌面的短促咔哒声 / 液体倾倒咕嘟声 / 冰块落杯叮当声`
- `rising tension whoosh peaking into a deep sub-bass boom impact then dropping to silence` / `反向爬升特效音（Riser）接低频重击（Boom）后归静`

---

## 6. Instrumentation Techniques & Mix Balance

### Western & Contemporary Instruments
- `soft flowing piano arpeggios` / `钢琴轻柔分解和弦铺陈` (safest dialogue underscore)
- `sparse delicate high-register piano notes` / `钢琴高音区稀疏清冷单音点缀`
- `warm sustained legato string section bed` / `弦乐群柔和绵长连弓长音铺底`
- `light crisp string pizzicato` / `弦乐轻快短促拨奏（pizzicato）`
- `deep sustained solo cello legato / pedal bass` / `低音大提琴深沉连弓独奏 / 长音托底`
- `warm fingerpicked / brisk strummed acoustic guitar` / `原声木吉他温暖指弹分解 / 明快扫弦`
- `atmospheric sustained synth pad drone` / `空灵合成器长音铺底（synth pad）`
- `crisp rhythmic synth pluck pulse` / `清脆弹性合成器短促拨奏（synth pluck）`
- `soft jazz drum brushes groove` / `轻巧爵士鼓刷律动`

### Traditional Chinese Instruments
- `crisp guzheng harmonics and flowing glissandos` / `古筝清脆泛音点缀与流水刮奏`
- `expressive mournful erhu solo bowing` / `二胡婉转悲怆的独奏拉弦`
- `rapid crisp pipa tremolos and strums` / `琵琶急促清脆的轮指与扫拂`
- `clear soaring dizi bamboo flute melody` / `竹笛清越悠长的旋律吹奏`
- `deep breathy xiao vertical flute` / `洞箫低沉幽咽的气声吹奏`
- `sparse meditative guqin open and harmonic plucked notes` / `古琴苍古克制的散音与泛音单音`
- `staggered syncopated booming tanggu war drums` / `堂鼓错落切分的沉浑重击`

### Tempo, Mode & Vocal-Ducking Templates
- Slow narrative / suspense: `~60–72 BPM, 4/4, D minor / A minor`
- Warm mid-tempo everyday: `~85–100 BPM, 4/4, C major / G major`
- Upbeat commercial / action: `~110–128 BPM, 4/4`
- Chinese pentatonic: `D gong / D yu pentatonic mode`
- Free ambient: `free rubato with no fixed meter or BPM, sustained tones unfolding gently`
- **Mandatory wording whenever the piece includes speech (never write “no voices / 无人声”)**: `purely instrumental score with no lyrics or singing, mixed low beneath dialogue with clear midrange space` / `无歌词、无演唱的纯器乐配乐，音量压低铺在对白下方、主动避让中频不抢人声`
- **Dialogue-free lift**: `rises prominently into the foreground during speech-free action, then ducks smoothly or cuts cleanly before the next line`
