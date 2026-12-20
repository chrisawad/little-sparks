# Little Sparks artwork

Little Sparks ships with original illustrations generated with the built-in image generation tool. There are no stock image links, external image calls or runtime generation. The star in `public/spark.svg` is an original vector mark.

Each square sheet was unpacked in reading order into four transparent 627 × 627 WebP resources at quality 93 with lossless alpha. The separate meadow is a 1672 × 941 WebP at quality 90. All files used by the game are in [public/art](public/art). The original PNG sheets are kept locally in the ignored `.codex-attachments/art/` folder and are unnecessary to run the game. The mapping from opaque picture IDs to words and prompts lives only in [the phone deck](src/deck.ts).

| Source | Files in public/art | Contents in order |
| --- | --- | --- |
| homeAtlas.png | name.webp, read.webp, make.webp, add.webp | Puppy, book, blocks, apple addition |
| sheet1.png | p01.webp through p04.webp | Cat, dog, fish, elephant |
| sheet2.png | p05.webp through p08.webp | Cup, ball, hat, map |
| sheet3.png | p09.webp through p12.webp | Sun, bus, pig, hen |
| sheet4.png | p13.webp through p16.webp | Ship, shell, dish, brush |
| sheet5.png | p17.webp through p20.webp | Bat, pot, pen, fan |
| scenery.png | meadow.webp | Sky and meadow |

Fredoka and Nunito variable Latin fonts and Andika Bold Latin come from Fontsource 5.3.1. The WOFF2 files and their SIL Open Font License texts are in [public/fonts](public/fonts). Icons on the controller come from lucide-react.

## Generation prompts

### Menu sheet

    Use case: illustration-story. Produce one high-resolution SQUARE transparent PNG sprite sheet for the main menu of an original preschool game. A perfectly regular 2 by 2 atlas, four separate cutout illustrations, each centered within one equal square quadrant, completely isolated against true alpha. Leave at least 10% breathing room between each silhouette and all edges of its quadrant. No frames, dividing lines, tile backgrounds or decorations outside the objects.
    Art direction: beautifully art-directed modern children's picture book with a soft gouache and colored pencil finish, charming rounded sculptural forms, tactile painterly soft shading, tiny highlights, warm light from upper left, bright harmonious candy colors, clean edges. No heavy outlines. Big simple silhouettes readable at app-icon size.
    Top left at 25% 25%: One adorable sitting honey-gold puppy with floppy cinnamon ears, soft white muzzle and chest, two shiny dark eyes, little pink tongue, teal bandana and a raised paw waving.
    Top right at 75% 25%: A chunky open storybook with a purple hardcover, ivory fanned pages, a little red ribbon bookmark. A big raised blue lowercase 'a' and orange lowercase 'b' float directly above it and a tiny gold twinkle.
    Bottom left at 25% 75%: A neat pyramid of exactly THREE chunky toy blocks with rounded corners. One coral-red block on top bearing cream numeral '1', on the bottom one sky-blue block on left bearing cream '2', and one golden yellow block on right bearing cream '3'. No other letters or numbers.
    Bottom right at 75% 75%: Two cute red apples with green leaves, glossy highlights, a little smile each, flanking a chunky floating teal plus symbol. Plus BETWEEN the apples.
    No other words, labels, ground plane, cast shadows or watermark. Each artwork is compact with similar visual weight and scale and stays in its own quadrant.

### Picture sheets

Each of the following five calls used this first paragraph followed by the corresponding subject paragraph on a new line.

    Use case: scientific-educational. One square, high-resolution, completely transparent 2x2 sprite atlas for toddler picture flashcards. Exactly four separate images on true alpha with no text anywhere. One cutout in the center of each equal square quadrant. Each object shown ENTIRE, fills about 80% of its own quadrant, no cropping. Keep a generous completely transparent gutter left to right through the middle, and top to bottom through the middle. These will be shown individually. No framing boxes, no dividing lines, no shadows on the ground, no scenery or other props. Beautifully art-directed contemporary children's picture book with a softly textured gouache and colored pencil finish. Simple bold forms, tactile painted shading, warm light on the upper left, bright natural colors, clean silhouettes, friendly recognizable anatomy. No harsh black outlines. Avoid letters, numerals, words, emojis, stickers, icons or watermarks.

#### Sheet 1

    Top left at (25%,25%): one cute sitting orange striped tabby cat with white chest, triangular ears, big friendly eyes, happy expression and curling tail. Top right at (75%,25%): a sitting golden brown puppy dog with floppy ears, white chest, a small bright blue collar, glistening brown eyes and pink tongue. Bottom left at (25%,75%): one coral orange goldfish facing left with sunny yellow fins, fan-shaped tail and smiling eyes. Bottom right at (75%,75%): one sweet baby blue-gray elephant with pink inside its big ears, in three-quarter view with a trunk curling up, all four feet on the ground.

#### Sheet 2

    Top left at (25%,25%): a single small bright sky-blue toddler drinking cup with one large round handle, visible empty cream inside. Top right at (75%,25%): a single bright red rubber playground ball, glossy highlight, two narrow cream stripes. Bottom left at (25%,75%): a single brimmed yellow sun hat with a coral ribbon. Bottom right at (75%,75%): a single folded-out treasure map with accordion folds, green islands and paths, a red dashed trail and a small red location pin. No faces on the objects. No stray details anywhere beyond the four isolated objects.

#### Sheet 3

    Top left at (25%,25%): warm golden sun with a friendly smiling face and a ring of many distinct stubby orange sun rays, no sky or clouds. Top right at (75%,25%): a bright golden yellow school bus seen from a slight front angle with dark wheels and blue windows, no writing. Bottom left at (25%,75%): one sweet happy pink farm pig with a snout and curled tail in three-quarter view. Bottom right at (75%,75%): a plump grown-up rust-red hen with small red comb and golden feathers and two orange feet, no eggs, no chicks.

#### Sheet 4

    Top left at (25%,25%): a single big ocean passenger ship with blue hull and red stripe, cream decks, red funnels, no water. Top right at (75%,25%): a beautiful single pink fan-shaped ridged scallop seashell. Bottom left at (25%,75%): a single empty white shallow round ceramic dinner dish with wide blue rim and small simple blue details on the rim, on its own, viewed from slightly above. Bottom right at (75%,75%): a single white wooden hairbrush with rounded purple back, purple bristles, handle pointing down at a diagonal. No faces on the objects. Keep all four objects away from the center and outer edges.

#### Sheet 5

    Top left at (25%,25%): a single cute small dark gray flying fruit bat with pointed ears and big friendly brown eyes, wings spread. Top right at (75%,25%): a single red metal cooking pot with two short handles, with its matching lid. Bottom left at (25%,75%): a single blue ballpoint pen, metal tip pointed diagonally down left. Bottom right at (75%,75%): a single green household electric desk fan with three rounded green blades, a circular safety grille, short stem and base. No faces except the bat.

### Meadow

    Use case: illustration-story. A professional original children's picture book background painted all the way to the edges, a landscape panorama 16:9 for a cheerful game, with the most important requirement being generous open sky in the entire upper 78 percent of the canvas. Delicate gouache with a hint of grain, simple inviting rounded shapes, intentional bright colors, very clean, calm, sunny and airy. Pale clear sky blue at the very top fading to the palest warm ivory near the horizon. A few puffy cream white clouds cropped by just the far left and right edges of the sky. Keep the entire middle open empty pale light blue with no shapes or texture other than subtle grain. At the BOTTOM EDGE only, shallow layered rolling mint and spring-green meadow hills, overlapping blue-green distant hills and a few very small clusters of round leafy bushes. In the extreme lower left and extreme lower right foreground only, a few simple yellow and white wildflowers and blades of grass. Bottom center a small grassy clearing. Like a delightful midcentury painted picture book. Do not paint a sun, animals, people, buildings, any words, UI, letters, frames, borders, logo or watermark. No busy details.
