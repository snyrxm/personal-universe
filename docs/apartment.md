# Apartment scene

The 37-second reference opens inside a study looking at a powered CRT. The change in framing near 7.8–8.5 s informed the 730 ms approach. The gallery interaction around 18.8–20.9 s informed the window layout, expand and restore controls. Only the user's project appears here.

The camera in `src/apartment/camera.ts` projects the monitor and screen controls together. Travel from the desktop reverses the approach before moving toward the window. The room plane has a cutout at the lit opening. The distant outdoor plane moves independently until the window edges pass out of view. This is a layered composition with a fixed path. It supports neither free look nor arbitrary room geometry. Reduced motion skips travel and drifting characters. Keep the sky opening and monitor coordinates aligned if replacing the room.

The three outdoor JPEGs in `public/scenes` are the supplied files in order (computers, ruins, garden). Existing binary markings are baked into the files. Additional animated characters sit on a separate layer. Wide screens fill the viewport with a center crop. Portrait screens retain the full outdoor image over a blurred extension.

## Player

One iframe remains visible across the room, desktop and landscape while a track is selected. Opening the playlist alone makes no media request. Stop removes the iframe. The simulator is a separate document. Provider restrictions, cookies and regional availability can affect playback. The title links to the original provider. No audio is bundled.

- [Desert Flower](https://www.youtube.com/watch?v=KojTdZPtq-o) and [Bajo las Estrellas](https://www.youtube.com/watch?v=v4Heu4XMN-g) by Guitarra Azul
- [Aranjuez](https://www.youtube.com/watch?v=YYVvEM2XFeU) and [Playa Del Sol](https://www.youtube.com/watch?v=tbaPoOgpauY) by Robert Michaels
- [Rain](https://music.apple.com/us/album/rain/1815285414?i=1815285448) by Jesse Cook, [Barcelona Nights](https://music.apple.com/us/album/barcelona-nights/712872790?i=712872796) and [After the Rain](https://music.apple.com/us/album/after-the-rain/712769932?i=712770121) by Ottmar Liebert use Apple Music previews. Press Play inside the provider after selecting a preview.

## Interior asset

Original apartment.png generated with the built-in image generator. Final prompt follows.

Wide 16:9 cinematic photoreal still, straight-on at screen height, nostalgic late afternoon in a lived-in 1990s apartment study. The single hero is a huge authentic beige CRT PC monitor, centered perfectly head-on, horizontal level, almost fills frame vertically. Its shell spans from 22% to 78% of frame width and from 10% to 91% of frame height, on short stand. Large empty black curved smoked glass screen 4:3 with gently rounded corners, no images at all on screen, almost black, faint vertical reflection along right edge. Chunky cream ABS casing, beveled molding, small power switch and glowing green LED in lower right. Dramatic warm sunlight rakes across the right edge of the CRT casting narrow diagonal stripes of light and shadow. Left of monitor: softly shadowed olive plaster wall with framed paper print behind, floating wood shelf with books, dark task lamp shade just entering frame, coffee mug, pencils on wood desk. Right of monitor: stack of ochre books on a vintage beige PC tower at bottom right and a small succulent. Crucial: above those books to the RIGHT of the monitor, in the top right fifth of the composition, there is a clearly visible real open apartment window with a wooden frame facing camera, a single large unobstructed rectangular opening onto sunlit soft-focus pale sky and distant green countryside, no bars across the opening. Intimate atmospheric film photography, rich deep brown shadows, tactile fine textures, slightly dusty air. Furniture extends to all edges. No people, no logos, no visible writing, no UI, no text, no keyboard in foreground. Tight symmetrical framing of the monitor, never angled.
