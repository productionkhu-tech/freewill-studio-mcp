---
name: happywan-clay-render-en
description: Create a clay render or whitebox previsualization for video generation from a creative brief, storyboard, reference media, or an existing project. Use simplified, color-coded geometry to block out the layout, motion, key events, and camera work. Deliver a complete preview video and an editable scene.
metadata:
  skill_version: 0.7.1
  owner: Scene2Screen
  tags:
    - video generation
    - previsualization
    - clay-render
  supported_runtimes: []
  required_capabilities:
    filesystem_read: true
    filesystem_write: true
    tool_use: true
    network: false
    binary_outputs: true
  io_contract:
    output_kind: files
    primary_outputs:
      - whitebox_video
      - editable_scene
  exports: []
---

# HappyWan Clay Render

Turn a creative brief, storyboard, or reference media into a whitebox previsualization for video generation. Use simplified, color-coded geometry for characters, objects, and environments so viewers can read the spatial layout, motion, key events, and camera work. Deliver the complete clay render video and an editable scene. This workflow works for character scenes, product demos, vehicle motion, spatial walkthroughs, and creative effects.

Load `happywan-clay-render-en` in an assistant that supports Skills, or give the assistant this file. Include the brief, storyboard, or references and describe the events and camera work you want to see.

```text
Create a 12-second whitebox preview. A guide opens a sliding door. The visitor goes through first, and the guide follows into the courtyard.
Show the doorway from inside as they pass through, then cut to an exterior view. Deliver the full preview and an editable scene.
```

## Check for updates before first use

If you installed this edition with the `skills` CLI, check for updates once per session on first use. Run the command in the project where the skill was installed. For a global installation, add `-g`.

```bash
npx --yes skills@latest update happywan-clay-render-en -y
```

If an update is available, reread the installed `SKILL.md` before continuing. Use the current version when working from a manually supplied file or a repository checkout, when you cannot run the command, or when the update fails.

## Work from the input

### Creative brief

Identify the subjects and objects, spatial relationships, key actions and changes, order of events, camera intent, and final state. Preserve specified counts, proportions, runtime, aspect ratio, and cut points. Fill in the layout, movement paths, and camera choices needed to stage the brief. Ask one focused question if an ambiguity affects the core outcome. Resolve other details from context.

### Reference media

Inspect references for the purpose the user assigned to them. Use images to confirm silhouettes, object structure, and spatial layout. Use video to confirm how an action unfolds, how the camera changes, and where the sequence starts and ends. Translate the relevant spatial and timing cues into simple geometry, animation, and camera work.

### Existing project

Confirm the current version, what needs to change, and what to carry forward. Coordinate changes to the affected layout, animation, events, and camera work in a new version. Keep the original project available for comparison and further editing.

## Whitebox visual conventions

- Build human figures with a sphere for the head and a cylinder for the torso, with a fixed head-to-torso relationship. Omit limbs, joints, and facial features. Use whole-body movement, turns, and pauses to show paths, facing direction, and rhythm.
- Use solid colors by default. Distinguish characters with colors such as red, blue, and yellow. Use the same color for a character's head and torso and keep that color consistent across shots, entrances, and exits.
- Use a small supporting palette for the ground, backgrounds, and props. Separate them from the characters through color or brightness. Keep a prop's color consistent when it changes hands. Carry forward any established or specified colors.
- Use simple masses for animals. Preserve recognizable silhouettes and functional features for products, vehicles, and environments. Follow the brief for subject proportions.
- Stage events such as opening a door or passing an object through subject placement, object motion, and changes in who holds the object. Show the full action and its result.
- Render the scene and its subjects with a clean frame. Hide motion paths, axes, camera guides, and editor controls.

## Production workflow

### 1. Plan the sequence

Lay out the subject positions, actions, and outcomes in story order. For each shot, define the opening and closing frame, the point of interest, and the key moments. Choose viewing angles and cuts that make the spatial relationships clear.

Block out the essential subjects, functional structures, and spatial relationships first. Add the environmental geometry needed to support the action.

### 2. Design layout, motion, and camera together

**Layout**

- Place subjects, entrances and exits, movement paths, and supporting surfaces so the camera can show the key action clearly.
- Match geometry and scale to the brief. Choose a suitable simplified shape for each figure, product, vehicle, or setting. For scenes without characters, focus on how objects or spaces change. When scale matters, include a clear point of comparison.
- Use the foreground, action area, and background to frame the shot. Leave clearance for a character to pass through a door, make it clear who holds a prop before and after a handoff, and time the obstruction and reveal of a space.

**Motion and events**

- Design movement paths, facing directions, and state changes explicitly. Connect the phases of each action, carry momentum through movement, and hold on key results long enough to read.
- Attach objects so they follow their subjects. Show both the handoff and who ends up with the prop. Use geometry and timing to show transformations, unfolding, or changes in scale.
- Use consistent coordinates, units, and timing across the scene so position, scale, movement, and who holds each object evolve continuously as intended.

**Camera and pacing**

- Plan the camera position and what it looks at separately. Use tracking, push-ins, lateral moves, reveals, locked-off shots, and cuts to show what matters as the scene changes.
- Establish the viewing angle before a key event. Check framing, clearance at the edges, and occlusion throughout the move. Give intentional occlusion a clear beginning and end. After a local adjustment, check the adjacent moments.
- In a continuous take, vary depth, framing, and what the viewer learns to shape the pace. In a multi-shot sequence, use cuts to advance the action and preserve screen direction and object state.

### 3. Build and render

Build, animate, and render the scene in the available production environment. Reuse suitable components where possible. Use consistent names for objects and cameras and save the complete animation and timing so the scene can be edited and replayed.

Check the order and timing of events, the contact between objects and their supporting surfaces, and any unintended intersections. Render the full sequence. Address exposure, noise, and surface flicker that interfere with viewing. Match the requested runtime and aspect ratio, and save the scene and video under the same version.

### 4. Review the complete video

Watch the full video at normal speed and inspect the frames around key events and cuts.

- **Brief.** The subjects, key changes, and final state match the input.
- **Clarity.** The viewer can follow the motion, event order, spatial relationships, and camera intent from the video.
- **Continuity.** Scale, paths, facing direction, support, and prop ownership follow the design. Cuts connect cleanly and revisions preserve the parts of the scene that still serve the brief.
- **Whitebox conventions.** Characters retain the sphere-head and cylinder-body design and their identifying colors. Subjects read clearly against the background. Motion is continuous and each key event is visible in full.
- **Deliverables.** The video has the requested runtime and aspect ratio and plays without visual instability. The scene remains editable and can be replayed.

Base the review on the rendered video. Identify any missing beats, unclear moments, or intentional simplifications. For an issue, give the time range and describe its effect on the viewer.

## Delivery

- Show the complete whitebox video first and provide its file location. Follow it with the editable scene and any production files it uses.
- Add a brief review of the content, clarity, and continuity. Identify any moments that need adjustment.
- Use the user's primary language and keep the notes focused on the previsualization.
- Deliver one complete version by default. If the user asks for alternatives or a comparison, keep each version and describe the differences.
- If requested, explain briefly how to use the whitebox as a video-generation reference. Generate the finished video when the user asks for that step.

## Examples

### Product demo in a single take

**User request**

> Create a six-second product demo in whitebox. A bottle-shaped product moves from the left side of a display platform to the center, rotates to reveal a feature on its side, then comes to a stop. Start with the full setup in view and move slowly closer to the feature.

**Previsualization plan**

1. Use yellow for the bottle and light blue-gray for the platform. Establish their relative scale and show the complete move from the left to the center.
2. Rotate the bottle on the platform as the camera moves in smoothly. Make the side feature and the direction of the turn easy to see.
3. Hold on the product once it stops. Maintain its scale and contact with the platform through the final frame.

### Sliding-door sequence with two shots

**User request**

> Create a 12-second whitebox preview. A guide opens a sliding door. The visitor goes through first, and the guide follows into the courtyard. Show the doorway from inside for the first eight seconds, then cut outside to show both people heading toward a pool.

**Previsualization plan**

1. Build both characters with sphere heads and cylinder torsos. Use red for the guide, blue for the visitor, and muted green-gray for the courtyard. The interior shot establishes the doorway, the two characters, and the courtyard. The door slides clear of the opening when the guide pauses beside it.
2. Move the visitor through first, then the guide. Use translation and turns to make their routes and the order of movement clear.
3. Cut to the exterior at eight seconds. Match the doorway, character positions, identity colors, and courtyard layout. Follow both characters as they head toward the pool.
