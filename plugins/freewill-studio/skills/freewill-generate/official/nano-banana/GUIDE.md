<!-- 원본: https://aistudio.google.com/docs/image-generation.md · Google · CC BY 4.0 (Google AI Studio 문서 — https://aistudio.google.com/docs/documentation-policy) — sync/sync.mjs 가 매일 받아 프롬프트 절만 뽑은 것. 손으로 고치지 말 것. -->

## Model selection

Nano Banana refers to the following models available in the Gemini API:

* **Nano Banana 3**: The [Gemini Nano Banana 3](/docs/models/gemini-nano-banana-3)
  model (`gemini-nano-banana-3`). The latest high-efficiency image generation
  and editing model. It adds native alpha transparency, layer decomposition,
  object segmentation, and promptable dense visual perception alongside
  configurable visual thinking and Google Search grounding across 1K, 2K, 4K,
  and 8K resolutions.

* **Nano Banana 2.1**: The [Gemini Nano Banana 2.1](/docs/models/gemini-nano-banana-2.1)
  model (`gemini-nano-banana-2.1`). An update to Nano Banana 2 for
  high-efficiency image generation and conversational editing. It remains
  available with Flash-level speed and cost efficiency, strong visual quality,
  text rendering, multi-turn consistency, and Google Search grounding across
  1K, 2K, and 4K resolutions.

* **Nano Banana 2 Lite**: The [Gemini 3.1 Flash Lite Image](/docs/models/gemini-3.1-flash-lite-image)
  model (`gemini-3.1-flash-lite-image`). The fastest and cheapest Gemini image
  model, engineered for velocity and scale where speed and cost are primary
  constraints. Not optimized for multiple reference inputs or multi-turn
  sequential editing.

* **Nano Banana 2**: The [Gemini 3.1 Flash Image](/docs/models/gemini-3.1-flash-image)
  model (`gemini-3.1-flash-image`). The previous-generation high-efficiency
  workhorse model, optimized for speed, 4K generation, and multiple reference
  image consistency. Use Nano Banana 3 for new projects.

* **Nano Banana Pro**: The [Gemini 3 Pro Image](/docs/models/gemini-3-pro-image) model
  (`gemini-3-pro-image`). The premium choice for complex visual tasks,
  utilizing advanced reasoning ("Thinking") to follow complex instructions,
  maintain brand consistency, and render high-fidelity text.

* **Nano Banana**: The [Gemini 2.5 Flash Image](/docs/models/gemini-2.5-flash-image) model
  (`gemini-2.5-flash-image`). The legacy model of the Nano Banana series. Recommended
  migration path is Nano Banana 2 Lite for higher quality, faster speeds,
  and lower pricing.

All generated images include a [SynthID watermark](https://deepmind.google/technologies/synthid/).

## Features of Nano Banana

Nano Banana models provide native image generation and editing. Gemini Nano
Banana 3, Gemini Nano Banana 2.1, and Gemini 3.1 Flash Image are optimized for
speed and high-volume use cases, and Gemini 3 Pro Image is optimized for
professional asset production.
Designed for multi-turn creation and modification tasks, they combine visual
reasoning with fine-grained control over output format and composition.

- **Native alpha transparency**: Generate true RGBA PNG assets and edit existing transparent PNGs while preserving the alpha channel on Gemini Nano Banana 3. See [Native alpha transparency](/docs/image-generation#native-alpha-transparency).

- **Layer decomposition**: Split an image into 3 to 6 full-canvas raster PNG layers in one request on Gemini Nano Banana 3, separating the inpainted background from transparent foreground elements. See [Layer decomposition](/docs/image-generation#layer-decomposition).

- **Object segmentation**: Isolate one or more objects onto transparent RGBA PNGs on Gemini Nano Banana 3, with optional visual markup for crowded scenes. See [Object segmentation](/docs/image-generation#object-segmentation).

- **Promptable dense visual perception**: Generate pixel-aligned RGB maps for segmentation, monocular metric depth, and 3D surface normals on Gemini Nano Banana 3, steered with natural language. See [Promptable dense visual perception](/docs/image-generation#promptable-dense-visual-perception).

- **Direct upsampling**: Upscale 1 to 14 images (or images from a prior turn) to 2K, 4K, or 8K on Gemini Nano Banana 3 while preserving composition and aspect ratio. See [Direct upsampling](/docs/image-generation#direct-upsampling).

- **Layered SVG generation**: Generate a self-contained, editable layered SVG (`image/svg+xml`) alongside a flattened PNG preview on Gemini Nano Banana 3. See [Layered SVG generation](/docs/image-generation#svg-layering).

- **Hard mask-based editing**: Constrain edits to white pixels of a binary PNG mask while keeping unmasked pixels preserved on Gemini Nano Banana 3. See [Hard mask-based editing](/docs/image-generation#hard-mask-editing).

- **High-resolution output**: Built-in generation capabilities for 1K, 2K, and 4K visuals across Nano Banana models.

  - **Gemini Nano Banana 3** adds 8K resolution output.
  - **Gemini 3.1 Flash Image** adds the smaller 512px (0.5K) resolution (not supported on Gemini Nano Banana 3 or Gemini Nano Banana 2.1).

- **Advanced text rendering**: Generate legible, stylized text for infographics, menus, diagrams, and marketing assets.

- **Grounding with Google Search**: Use Google Search as a tool to verify facts and generate imagery based on real-time data (for example, current weather maps, stock charts, or recent events).

  - **Gemini Nano Banana 3, Gemini Nano Banana 2.1, and Gemini 3.1 Flash Image** add Google Image Search grounding alongside Web Search.

- **Thinking mode**: Use a reasoning process ("Thinking") for complex prompts. The model generates interim "thought images" (visible in the backend and not charged) to refine the composition before producing the final output.

- **Up to 14 reference images**: Mix up to 14 reference images to produce the final image.

- **New aspect ratios**: Gemini Nano Banana 3, Gemini Nano Banana 2.1, and Gemini 3.1 Flash Image add 1:4, 4:1, 1:8, and 8:1 [aspect ratios](/docs/image-generation#aspect-ratios-and-image-size).

### Native alpha transparency

Available only on Gemini Nano Banana 3 (`gemini-nano-banana-3`) using the
`v1beta` API version (`http_options={"api_version": "v1beta"}` in Python or
`{ httpOptions: { apiVersion: "v1beta" } }` in JavaScript), use
`response_format.background` (with `"type": "image"`) to generate true RGBA PNG
images with an alpha channel, enforce an opaque background, or let the model
choose based on your prompt and input image.

The following table shows how `response_format.background` interacts with
`response_format.mime_type`:

| `response_format.background` | Behavior | Default MIME type (when `mime_type` is unset) | Allowed `response_format.mime_type` |
| :--- | :--- | :--- | :--- |
| `"auto"` (default) | Chooses a transparent or opaque background based on the prompt and input alpha channel | `image/png` (transparent) or `image/jpeg` (opaque) | `"image/png"`, `"image/jpeg"`, or unset |
| `"transparent"` | Forces a transparent RGBA PNG background | `image/png` | `"image/png"` or unset (`"image/jpeg"` returns `400 INVALID_ARGUMENT`) |
| `"opaque"` | Forces an opaque background, even when editing an RGBA input | `image/jpeg` | `"image/png"`, `"image/jpeg"`, or unset |

#### Generate a transparent RGBA asset

Pass `"type": "image"` and `"background": "transparent"` in `response_format`.
Setting `mime_type` to `"image/png"` is optional. When `background` is
`"transparent"` and you omit `mime_type`, the API defaults to `image/png`.

#### Edit an existing transparent PNG

When you pass an RGBA PNG in `input`, Gemini Nano Banana 3 preserves the alpha
channel across material, color, lighting, and style edits. To keep a transparent
output, set `"background": "transparent"`. To place the asset onto a new scene
background, set `"background": "opaque"`.

To iterate on an asset from an earlier interaction without re-uploading the
image, pass the previous interaction ID in `previous_interaction_id`.

#### Prompting tips for alpha transparency

Conflicting background cues in your prompt can reduce edge quality even when you
set `"background": "transparent"`:

* **Avoid mentioning `"checkerboard"`:** The model can paint gray-and-white
  squares into the RGB pixels.
* **Avoid `"white background"`, `"black background"`, or `"solid background"`:**
  Mixed instructions can leave light or dark fringes along the silhouette, even
  for light-colored subjects. Instead, describe only the subject and omit
  background descriptions (or write `"isolated on a transparent background"`
  with `"background": "transparent"` set in config).
* **Describe partial alpha for glass, smoke, and soft shadows:** Specify both
  the material and its alpha behavior (for example, `"a crystal goblet,
  semi-transparent in the alpha channel"`). Alpha stores coverage rather than
  refraction, so composite semi-transparent assets onto backgrounds with
  matching lighting.
* **Threshold empty pixels at `alpha < 16`:** Empty areas can contain trace
  pixels with alpha values between `1` and `5`. When computing tight bounding
  boxes or slicing sprite sheets, treat `alpha < 16` as empty.
* **Inspect minimum and maximum alpha values:** An opaque PNG can still use RGBA
  mode with `255` in every alpha pixel. Inspect the minimum and maximum alpha
  range rather than checking PNG color mode alone.

### Object segmentation

Available only on Gemini Nano Banana 3 (`gemini-nano-banana-3`) on `v1beta`,
object segmentation extracts one or more subjects from a scene onto clean
transparent RGBA PNGs while preserving fine edges such as hair, fur, foliage,
and glass.

#### Extract a single object

Pair a specific target description with `"background": "transparent"` to output
a transparent RGBA PNG cutout. Specify whether you want canvas-aligned placement
(for re-compositing onto the original image) or a centered standalone cutout
(for product catalogs, stickers, or UI icons).

For a standalone catalog or icon cutout instead of in-place compositing, replace
the placement instruction with `"Center the isolated object on the canvas with
even transparent margins and preserve all fine details."`

#### Extract multiple objects in one call

Request one transparent cutout per target object in a single call. Setting
`"background": "transparent"` applies to every image returned in that response.

#### Disambiguate crowded scenes with visual markup

When a scene contains similar objects (such as shelves of bottles or a row of
chairs), text descriptions alone can select the wrong item. To isolate a
specific object:

1. Draw a bold red box, circle, or arrow around the target on a copy of the
   image.
2. Send both the clean original (Image 1) and the annotated copy (Image 2).
3. Ask the model to extract the marked object from Image 1 without the markup.

Passing the clean original as Image 1 prevents red pixels from bleeding onto the
extracted object's edges.

### Use up to 14 reference images

Nano Banana models allow you to mix up to 14 reference images. These 14 images
can include the following:

| Gemini Nano Banana 3, Gemini Nano Banana 2.1, and Gemini 3.1 Flash Image | Gemini 3 Pro Image |
| :--- | :--- |
| Up to 10 images of objects with high-fidelity to include in the final image | Up to 6 images of objects with high-fidelity to include in the final image |
| Up to 4 images of characters to maintain character consistency | Up to 5 images of characters to maintain character consistency |
| Not applicable | Up to 3 images to be used as style references |

## Prompting guide and strategies

This section provides prompt examples and templates for common image generation
and editing workflows. Each example includes a re-usable template and a
sample prompt for the Interactions API.

### Prompts for generating images

The following examples show how to use text prompts to generate various types of
images.

#### 1. Photorealistic scenes

Describe a scene in rich detail. The more specific you are, the more control you
have over the results.

Template

```none
A photorealistic [type of shot] of a [subject description] in a [setting
description]. [Description of the light]. Shot from a [camera angle]
with a [lens type].
```

Prompt

```none
A photorealistic wide-angle shot of a vibrant coral reef teeming with tropical fish. Crystal-clear turquoise water with sunbeams filtering down from the surface, illuminating a sea turtle gliding gracefully over the coral. Shot from a low perspective with a wide-angle lens. Aspect ratio 16:9.
```

#### 2. Stylized illustrations & stickers

Describe the artistic style, subject, and medium. Be specific about the visual
detail (bold lines, colors, etc.) for consistent results. To generate stickers
with a transparent background instead of a white background, set
`response_format.background` to `"transparent"` on `gemini-nano-banana-3` (see
[Native alpha transparency](/docs/image-generation#native-alpha-transparency)).

Template

```none
A [style] of a [subject, with details about accessories or actions]
doing [activity]. The design features [visual qualities, e.g., bold outlines,
cel-shading, etc.] and [color/background preference].
```

Prompt

```none
A kawaii-style sticker of a happy red panda wearing a tiny bamboo hat. It's munching on a green bamboo leaf. The design features bold, clean outlines, simple cel-shading, and a vibrant color palette. The background must be white.
```

#### 3. Accurate text in images

Gemini excels at rendering text. Be clear about the text, the font style
(descriptively), and the overall design. Use Gemini 3 Pro Image for
professional asset production.

Template

```none
Create a [image type] for [brand/concept] with the text "[text to render]"
in a [font style]. The design should be [style description], with a
[color scheme].
```

Prompt

```none
Create a modern, minimalist logo for a coffee shop called 'The Daily Grind'. The text should be in a clean, bold, sans-serif font. The color scheme is black and white. Put the logo in a circle. Use a coffee bean in a clever way.
```

'The Daily Grind'...](https://www.gstatic.com/cloud-cms/f501e05c7e3dbb96395eb156fa3faeb4.jpg)

#### 4. Product mockups & commercial photography

Perfect for creating clean, professional product shots for ecommerce,
advertising, or branding.

Template

```none
A high-resolution, studio-lit product photograph of a [product description]
on a [background surface/description]. The lighting is a [lighting setup,
e.g., three-point softbox setup] to [lighting purpose]. The camera angle is
a [angle type] to showcase [specific feature]. Ultra-realistic, with sharp
focus on [key detail]. [Aspect ratio].
```

Prompt

```none
A high-resolution, studio-lit product photograph of a minimalist ceramic
coffee mug in matte black, presented on a polished concrete surface. The
lighting is a three-point softbox setup designed to create soft, diffused
highlights and eliminate harsh shadows. The camera angle is a slightly
elevated 45-degree shot to showcase its clean lines. Ultra-realistic, with
sharp focus on the steam rising from the coffee. Square image.
```

ceramic coffee mug...](https://www.gstatic.com/cloud-cms/4c77e8a2b3655d5d94b134b073b976c2.png)

#### 5. Minimalist & negative space design

Excellent for creating backgrounds for websites, presentations, or marketing
materials where text will be overlaid.

Template

```none
A minimalist composition featuring a single [subject] positioned in the
[bottom-right/top-left/etc.] of the frame. The background is a vast, empty
[color] canvas, creating significant negative space. Soft, subtle lighting.
[Aspect ratio].
```

Prompt

```none
A minimalist composition featuring a single, delicate red maple leaf
positioned in the bottom-right of the frame. The background is a vast, empty
off-white canvas, creating significant negative space for text. Soft,
diffused lighting from the top left. Square image.
```

#### 6. Sequential art (Comic panel / Storyboard)

Builds on character consistency and scene description to create panels for
visual storytelling. For accuracy with text and storytelling ability, these
prompts work best with Gemini 3 Pro and Gemini 3.1 Flash Image.

Template

```none
Make a 3 panel comic in a [style]. Put the character in a [type of scene].
```

Prompt

```none
Make a 3 panel comic in a gritty, noir art style with high-contrast black and white inks. Put the character in a humurous scene.
```

<table>
<thead>
<tr>
<th>

Input

</th>
<th>

Output

</th>
</tr>
</thead>
<tbody>
<tr>
<th>

Input image

</th>
<th>

Make a 3 panel comic in a gritty, noir art style...

</th>
</tr>
</tbody>
</table>

### Prompts for editing images

These examples show how to provide images alongside your text prompts for
editing, composition, and style transfer.

#### 1. Adding and removing elements

Provide an image and describe your change. The model will match the original
image's style, lighting, and perspective.

Template

```none
Using the provided image of [subject], please [add/remove/modify] [element]
to/from the scene. Ensure the change is [description of how the change should
integrate].
```

Prompt

```none
"Using the provided image of my cat, please add a small, knitted wizard hat
on its head. Make it look like it's sitting comfortably and matches the soft
lighting of the photo."
```

<table>
<thead>
<tr>
<th>

Input

</th>
<th>

Output

</th>
</tr>
</thead>
<tbody>
<tr>
<th>

A photorealistic picture of a fluffy ginger cat...

</th>
<th>

Using the provided image of my cat, please add a small, knitted wizard
hat...

</th>
</tr>
</tbody>
</table>

#### 2. Inpainting (Semantic masking)

Conversationally define a "mask" to edit a specific part of an image while
leaving the rest untouched.

Template

```none
Using the provided image, change only the [specific element] to [new
element/description]. Keep everything else in the image exactly the same,
preserving the original style, lighting, and composition.
```

Prompt

```none
"Using the provided image of a living room, change only the blue sofa to be
a vintage, brown leather chesterfield sofa. Keep the rest of the room,
including the pillows on the sofa and the lighting, unchanged."
```

<table>
<thead>
<tr>
<th>

Input

</th>
<th>

Output

</th>
</tr>
</thead>
<tbody>
<tr>
<th>

A wide shot of a modern, well-lit living room...

</th>
<th>

Using the provided image of a living room, change only the blue sofa to be a
vintage, brown leather chesterfield sofa...

</th>
</tr>
</tbody>
</table>

#### 3. Style transfer

Provide an image and ask the model to recreate its content in a different
artistic style.

Template

```none
Transform the provided photograph of [subject] into the artistic style of [artist/art style]. Preserve the original composition but render it with [description of stylistic elements].
```

Prompt

```none
"Transform the provided photograph of a modern city street at night into the artistic style of Vincent van Gogh's 'Starry Night'. Preserve the original composition of buildings and cars, but render all elements with swirling, impasto brushstrokes and a dramatic palette of deep blues and bright yellows."
```

<table>
<thead>
<tr>
<th>

Input

</th>
<th>

Output

</th>
</tr>
</thead>
<tbody>
<tr>
<th>

A photorealistic, high-resolution photograph of a busy city street...

</th>
<th>

Transform the provided photograph of a modern city street at night...

</th>
</tr>
</tbody>
</table>

#### 4. Advanced composition: Combining multiple images

Provide multiple images as context to create a new, composite scene. This is
perfect for product mockups or creative collages.

Template

```none
Create a new image by combining the elements from the provided images. Take
the [element from image 1] and place it with/on the [element from image 2].
The final image should be a [description of the final scene].
```

Prompt

```none
"Create a professional e-commerce fashion photo. Take the blue floral dress
from the first image and let the woman from the second image wear it.
Generate a realistic, full-body shot of the woman wearing the dress, with
the lighting and shadows adjusted to match the outdoor environment."
```

<table>
<thead>
<tr>
<th>

Input 1

</th>
<th>

Input 2

</th>
<th>

Output

</th>
</tr>
</thead>
<tbody>
<tr>
<th>

A blue floral summer dress on a neutral background

</th>
<th>

Full-body shot of a woman with her hair in a bun...

</th>
<th>

A woman wearing a blue floral summer dress in an outdoor setting

</th>
</tr>
</tbody>
</table>

#### 5. High-fidelity detail preservation

To ensure critical details (like a face or logo) are preserved during an edit,
describe them in great detail along with your edit request.

Template

```none
Using the provided images, place [element from image 2] onto [element from
image 1]. Ensure that the features of [element from image 1] remain
completely unchanged. The added element should [description of how the
element should integrate].
```

Prompt

```none
"Take the first image of the woman with brown hair, blue eyes, and a neutral
expression. Add the logo from the second image onto her black t-shirt.
Ensure the woman's face and features remain completely unchanged. The logo
should look like it's naturally printed on the fabric, following the folds
of the shirt."
```

<table>
<thead>
<tr>
<th>

Input 1

</th>
<th>

Input 2

</th>
<th>

Output

</th>
</tr>
</thead>
<tbody>
<tr>
<th>

A professional headshot of a woman with brown hair and blue eyes...

</th>
<th>

Modern brand identifier with letters G and A

</th>
<th>

Take the first image of the woman with brown hair, blue eyes, and a neutral
expression...

</th>
</tr>
</tbody>
</table>

#### 6. Bring something to life

Upload a rough sketch or drawing and ask the model to refine it into a
finished image.

Template

```none
Turn this rough [medium] sketch of a [subject] into a [style description]
photo. Keep the [specific features] from the sketch but add [new details/materials].
```

Prompt

```none
"Turn this rough pencil sketch of a futuristic car into a polished photo of the finished concept car in a showroom. Keep the sleek lines and low profile from the sketch but add metallic blue paint and neon rim lighting."
```

<table>
<thead>
<tr>
<th>

Input

</th>
<th>

Output

</th>
</tr>
</thead>
<tbody>
<tr>
<th>

Rough sketch of a car

</th>
<th>

Polished photo of a car

</th>
</tr>
</tbody>
</table>

#### 7. Character consistency: 360 view

You can generate 360-degree views of a character by iteratively prompting for
different angles. For best results, include previously generated images in
subsequent prompts to maintain consistency. For complex poses, include a
reference image of the selected pose.

Template

```none
A studio portrait of [person] against [background], [looking forward/in profile looking right/etc.]
```

Prompt

```none
A studio portrait of this man against white, in profile looking right
```

<table>
<thead>
<tr>
<th>

Input

</th>
<th>

Output 1

</th>
<th>

Output 2

</th>
</tr>
</thead>
<tbody>
<tr>
<th>

Original image

</th>
<th>

Man in white glasses looking right

</th>
<th>

Man in white glasses looking forward

</th>
</tr>
</tbody>
</table>

### Best Practices

To elevate your results from good to great, incorporate these professional
strategies into your workflow.

* **Be Hyper-Specific:** The more detail you provide, the more control you
  have. Instead of "fantasy armor," describe it: "ornate elven plate armor, etched
  with silver leaf patterns, with a high collar and pauldrons shaped like falcon
  wings."

* **Provide Context and Intent:** Explain the *purpose* of the image. The
  model's understanding of context will influence the final output. For example,
  "Create a logo for a high-end, minimalist skincare brand" will yield better
  results than just "Create a logo."

* **Iterate and Refine:** Don't expect a perfect image on the first try. Use
  the conversational nature of the model to make small changes. Follow up with
  prompts like, "That's great, but can you make the lighting a bit warmer?" or
  "Keep everything the same, but change the character's expression to be more
  serious."

* **Use Step-by-Step Instructions:** For complex scenes with many elements,
  break your prompt into steps. "First, create a background of a serene, misty
  forest at dawn. Then, in the foreground, add a moss-covered ancient stone altar.
  Finally, place a single, glowing sword on top of the altar."

* **Use "Semantic Negative Prompts":** Instead of saying "no cars," describe
  the intended scene positively: "an empty, deserted street with no signs of
  traffic."

* **Control the Camera:** Use photographic and cinematic language to control
  the composition. Terms like `wide-angle shot`, `macro shot`, `low-angle
  perspective`.

## Limitations

* For best performance, use the following languages: EN, ar-EG, de-DE, es-MX,
  fr-FR, hi-IN, id-ID, it-IT, ja-JP, ko-KR, pt-BR, ru-RU, ua-UA, vi-VN, zh-CN.

* Image generation doesn't support audio inputs. Only Gemini Nano Banana 3, Gemini Nano Banana 2.1, Gemini 3.1 Flash Image, and Gemini 3.1 Flash Lite Image support video inputs.

* The model won't always follow the exact number of image outputs that the
  user explicitly asks for.

* `gemini-2.5-flash-image` works best with up to 3 images as input, while
  `gemini-3-pro-image` supports 5 images with high fidelity, and up to
  14 images in total. `gemini-nano-banana-3`, `gemini-nano-banana-2.1`, and
  `gemini-3.1-flash-image` support character resemblance of up to 4
  characters and the fidelity of up to 10 objects in a single workflow.

* When generating text for an image, Gemini works best if you first generate
  the text and then ask for an image with the text.

* Grounding with Google Search on `gemini-nano-banana-3`, `gemini-nano-banana-2.1`, and `gemini-3.1-flash-image` doesn't support using real-world images of people from web search.

* On `gemini-nano-banana-3`, transparent background outputs require PNG format. Combining `response_format.background: "transparent"` with `response_format.mime_type: "image/jpeg"` returns a `400 INVALID_ARGUMENT` error.

* On `gemini-nano-banana-3`, `generation_config.temperature` and `generation_config.top_p` are deprecated in the Interactions API and apply only to the text model rather than image diffusion sampling. To tune quality and latency, use `generation_config.thinking_level`.

* Nano Banana image generation models don't support `generation_config.max_output_tokens`, so omit it from image generation requests. This parameter doesn't cap image tokens or billed output, and setting it can cause incomplete or failed requests. On supported models, adjust [`thinking_level`](/docs/image-generation#thinking-levels) and [`image_size`](/docs/image-generation#aspect-ratios-and-image-size) to control latency and output tokens.

* Complex multi-layer decompositions, as well as `4K` and `8K` outputs at the `high` thinking level, can take several minutes. Configure a client timeout of 300 seconds or higher.

* All generated images include a [SynthID watermark](https://deepmind.google/technologies/synthid/).
