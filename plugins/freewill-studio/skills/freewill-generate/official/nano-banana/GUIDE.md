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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateStr(
        "A photorealistic wide-angle shot of a vibrant coral reef teeming with tropical fish. Crystal-clear turquoise water with sunbeams filtering down from the surface, illuminating a sea turtle gliding gracefully over the coral. Shot from a low perspective with a wide-angle lens. Aspect ratio 16:9."),
    ResponseFormat = CreateModelInteractionResponseFormat.CreateArrayOfResponseFormat(
        new List<ResponseFormat>
        {
            ResponseFormat.CreateImageResponseFormat(new ImageResponseFormat
            {
                MimeType = ImageResponseFormatMimeType.ImageJpeg,
                AspectRatio = ImageResponseFormatAspectRatio.Of("16:9"),
            }),
        }),
});

Console.WriteLine(response.Interaction?.OutputText);

var data = response.Interaction?.OutputImage?.Data;
if (data != null)
{
    await File.WriteAllBytesAsync("coral_reef.png", Convert.FromBase64String(data));
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateStr(
        "A kawaii-style sticker of a happy red panda wearing a tiny bamboo hat. It's munching on a green bamboo leaf. The design features bold, clean outlines, simple cel-shading, and a vibrant color palette. The background must be white."),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "red_panda_sticker.png",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateStr(
        "Create a modern, minimalist logo for a coffee shop called 'The Daily Grind'. The text should be in a clean, bold, sans-serif font. The color scheme is black and white. Put the logo in a circle. Use a coffee bean in a clever way."),
    ResponseFormat = CreateModelInteractionResponseFormat.CreateResponseFormat(
        ResponseFormat.CreateImageResponseFormat(new ImageResponseFormat
        {
            AspectRatio = ImageResponseFormatAspectRatio.Of("1:1"),
        })),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "logo_example.jpg",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateStr(
        "A high-resolution, studio-lit product photograph of a minimalist ceramic coffee mug in matte black, presented on a polished concrete surface. The lighting is a three-point softbox setup designed to create soft, diffused highlights and eliminate harsh shadows. The camera angle is a slightly elevated 45-degree shot to showcase its clean lines. Ultra-realistic, with sharp focus on the steam rising from the coffee. Square image."),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "product_mockup.png",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateStr(
        "A minimalist composition featuring a single, delicate red maple leaf positioned in the bottom-right of the frame. The background is a vast, empty off-white canvas, creating significant negative space for text. Soft, diffused lighting from the top left. Square image."),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "minimalist_design.png",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var imageBytes = await File.ReadAllBytesAsync("/path/to/your/man_in_white_glasses.jpg");
var base64Image = Convert.ToBase64String(imageBytes);
var textInput =
    "Make a 3 panel comic in a gritty, noir art style with high-contrast black and white inks. Put the character in a humurous scene.";

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateArrayOfContent(new List<Content>
    {
        Content.CreateText(new TextContent { Text = textInput }),
        Content.CreateImage(new ImageContent
        {
            Data = base64Image,
            MimeType = ImageContentMimeType.ImageJpeg,
        }),
    }),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "comic_panel.jpg",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var imageBytes = await File.ReadAllBytesAsync("/path/to/your/cat_photo.png");
var base64Image = Convert.ToBase64String(imageBytes);
var textInput =
    "Using the provided image of my cat, please add a small, knitted wizard hat on its head. Make it look like it's sitting comfortably and not falling off.";

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateArrayOfContent(new List<Content>
    {
        Content.CreateText(new TextContent { Text = textInput }),
        Content.CreateImage(new ImageContent
        {
            Data = base64Image,
            MimeType = ImageContentMimeType.ImagePng,
        }),
    }),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "cat_with_hat.png",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var imageBytes = await File.ReadAllBytesAsync("/path/to/your/living_room.png");
var base64Image = Convert.ToBase64String(imageBytes);
var textInput =
    "Using the provided image of a living room, change only the blue sofa to be a vintage, brown leather chesterfield sofa. Keep the rest of the room, including the pillows on the sofa and the lighting, unchanged.";

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateArrayOfContent(new List<Content>
    {
        Content.CreateImage(new ImageContent
        {
            Data = base64Image,
            MimeType = ImageContentMimeType.ImagePng,
        }),
        Content.CreateText(new TextContent { Text = textInput }),
    }),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "living_room_edited.png",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var imageBytes = await File.ReadAllBytesAsync("/path/to/your/city.png");
var base64Image = Convert.ToBase64String(imageBytes);
var textInput =
    "Transform the provided photograph of a modern city street at night into the artistic style of Vincent van Gogh's 'Starry Night'. Preserve the original composition of buildings and cars, but render all elements with swirling, impasto brushstrokes and a dramatic palette of deep blues and bright yellows.";

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateArrayOfContent(new List<Content>
    {
        Content.CreateImage(new ImageContent
        {
            Data = base64Image,
            MimeType = ImageContentMimeType.ImagePng,
        }),
        Content.CreateText(new TextContent { Text = textInput }),
    }),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "city_style_transfer.png",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var dressBytes = await File.ReadAllBytesAsync("/path/to/your/dress.png");
var modelBytes = await File.ReadAllBytesAsync("/path/to/your/model.png");
var textInput =
    "Create a professional e-commerce fashion photo. Take the blue floral dress from the first image and let the woman from the second image wear it. Generate a realistic, full-body shot of the woman wearing the dress, with the lighting and shadows adjusted to match the outdoor environment.";

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateArrayOfContent(new List<Content>
    {
        Content.CreateImage(new ImageContent
        {
            Data = Convert.ToBase64String(dressBytes),
            MimeType = ImageContentMimeType.ImagePng,
        }),
        Content.CreateImage(new ImageContent
        {
            Data = Convert.ToBase64String(modelBytes),
            MimeType = ImageContentMimeType.ImagePng,
        }),
        Content.CreateText(new TextContent { Text = textInput }),
    }),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "fashion_ecommerce_shot.png",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var womanBytes = await File.ReadAllBytesAsync("/path/to/your/woman.png");
var logoBytes = await File.ReadAllBytesAsync("/path/to/your/logo.png");
var textInput =
    "Take the first image of the woman with brown hair, blue eyes, and a neutral expression. Add the logo from the second image onto her black t-shirt. Ensure the woman's face and features remain completely unchanged. The logo should look like it's naturally printed on the fabric, following the folds of the shirt.";

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateArrayOfContent(new List<Content>
    {
        Content.CreateImage(new ImageContent
        {
            Data = Convert.ToBase64String(womanBytes),
            MimeType = ImageContentMimeType.ImagePng,
        }),
        Content.CreateImage(new ImageContent
        {
            Data = Convert.ToBase64String(logoBytes),
            MimeType = ImageContentMimeType.ImagePng,
        }),
        Content.CreateText(new TextContent { Text = textInput }),
    }),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "woman_with_logo.png",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var sketchBytes = await File.ReadAllBytesAsync("/path/to/your/car_sketch.png");
var textInput =
    "Turn this rough pencil sketch of a futuristic car into a polished photo of the finished concept car in a showroom. Keep the sleek lines and low profile from the sketch but add metallic blue paint and neon rim lighting.";

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateArrayOfContent(new List<Content>
    {
        Content.CreateImage(new ImageContent
        {
            Data = Convert.ToBase64String(sketchBytes),
            MimeType = ImageContentMimeType.ImagePng,
        }),
        Content.CreateText(new TextContent { Text = textInput }),
    }),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "car_photo.png",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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

C#

```csharp
using Google.GenAI;
using Google.GenAI.Interactions.Models.Interactions;

var client = new Client();

var imageBytes = await File.ReadAllBytesAsync("/path/to/your/man_in_white_glasses.jpg");
var textInput = "A studio portrait of this man against white, in profile looking right";

var response = await client.Interactions.CreateAsync(new CreateModelInteraction
{
    Model = "gemini-nano-banana-3",
    Input = InteractionsInput.CreateArrayOfContent(new List<Content>
    {
        Content.CreateText(new TextContent { Text = textInput }),
        Content.CreateImage(new ImageContent
        {
            Data = Convert.ToBase64String(imageBytes),
            MimeType = ImageContentMimeType.ImagePng,
        }),
    }),
});

foreach (var step in response.Interaction?.Steps ?? [])
{
    if (step.Type.Equals(StepType.ModelOutput) && step.ModelOutputStep?.Content != null)
    {
        foreach (var contentBlock in step.ModelOutputStep.Content)
        {
            if (contentBlock.TextContent != null)
            {
                Console.WriteLine(contentBlock.TextContent.Text);
            }
            else if (contentBlock.ImageContent?.Data != null)
            {
                await File.WriteAllBytesAsync(
                    "man_right_profile.png",
                    Convert.FromBase64String(contentBlock.ImageContent.Data));
            }
        }
    }
}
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
