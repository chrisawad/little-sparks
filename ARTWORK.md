# Little Sparks artwork

Little Sparks ships with original illustrations generated with the built-in image generation tool. There are no stock image links, external image calls or runtime generation. The star in `public/spark.svg` is an original vector mark.

The menu and sheets 1–5 each supplied four transparent 627 × 627 WebP files. Sheets 6 and 7 each supplied twelve pictures in reading order. Sheet 8 supplied sixteen more for both picture naming and reading. Their square WebP files retain the native resolution of the individual illustrations with transparent padding. The picture files use quality 93 and lossless alpha. The separate meadow is a 1672 × 941 WebP at quality 90. All files used by the game are in [public/art](public/art). The original PNG sheets are kept locally in the ignored `.codex-attachments/art/` folder and are unnecessary to run the game. The mapping from opaque picture IDs to words and prompts lives only in [the phone deck](src/deck.ts).

| Source | Files in public/art | Contents in order |
| --- | --- | --- |
| homeAtlas.png | name.webp, read.webp, make.webp, add.webp | Puppy, book, blocks, apple addition |
| sheet1.png | p01.webp through p04.webp | Cat, dog, fish, elephant |
| sheet2.png | p05.webp through p08.webp | Cup, ball, hat, map |
| sheet3.png | p09.webp through p12.webp | Sun, bus, pig, hen |
| sheet4.png | p13.webp through p16.webp | Ship, shell, dish, brush |
| sheet5.png | p17.webp through p20.webp | Bat, pot, pen, fan |
| sheet6.png | p21.webp through p32.webp | Duck, cow, horse, rabbit, frog, turtle, monkey, lion, apple, banana, strawberry, carrot |
| sheet7.png | p33.webp through p44.webp | Bread, egg, cheese, pizza, car, train, airplane, truck, shoe, sock, teddy, book |
| sheet8.png | p45.webp through p60.webp | Bag, jam, bed, net, bib, pin, log, mop, bug, rug, tub, van, bell, hill, lock, rock |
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

### Extra Name It pictures

Both sheets used this opening paragraph followed by the corresponding rows.

    Use case: scientific-educational. One high resolution landscape 4:3 transparent PNG sprite atlas for toddler picture flashcards. Exactly TWELVE independent cutouts in a perfectly regular grid of FOUR columns and THREE rows, no text anywhere. Each object entirely centered within its own square cell. The centers are at x=12.5%,37.5%,62.5%,87.5% and y=16.7%,50%,83.3% of the canvas. Each object shown ENTIRE, occupies about 76% of its cell. Generous empty transparent gutters on every side of each figure, including between the rows and columns. Each will be shown individually. No overlap, framing boxes, dividing lines, shadows on the ground, scenery or other props. True transparent alpha background. Beautifully art-directed contemporary children's picture book with a softly textured gouache and colored pencil finish. Simple bold forms, tactile painted shading, warm light on the upper left, bright natural colors, clean silhouettes, friendly recognizable anatomy. No harsh black outlines. Avoid letters, numerals, words, emojis, stickers, icons or watermarks. Animals are sweet and friendly with big warm eyes and natural poses. Food and objects have no faces.

#### Sheet 6

    Top row, from left to right: one yellow duck with orange beak and orange webbed feet, one black-and-white dairy cow with a pink nose standing on four legs, one chestnut horse with a dark flowing mane and tail standing on four legs, one soft cream-colored rabbit sitting with two long upright pink-lined ears.
    Middle row, from left to right: one bright green frog crouching with webbed feet, one green turtle with domed patterned shell and four short legs, one brown monkey sitting with long curling tail, one golden lion sitting with a big fluffy russet mane around its face.
    Bottom row, from left to right: one shiny red apple with a small green leaf, one single unpeeled curved yellow banana, one single ripe red strawberry with leafy green top, one orange carrot with fresh green tops leaning diagonally.

#### Sheet 7

    Top row, from left to right: one plump golden-brown loaf of bread with three diagonal cuts on top, one half of a hard-boiled egg standing at a slight angle with white oval and bright yellow round yolk facing us, one triangular wedge of golden Swiss cheese with holes, one triangular slice of tomato and cheese pizza with a few round pepperoni and a golden crust.
    Middle row, from left to right: one compact friendly red passenger car with two visible wheels, one blue toy steam locomotive with a smokestack and red wheels (no extra cars), one blue and white passenger airplane with swept wings and tail in three-quarter view pointing diagonally up, one yellow dump truck with a chunky raised orange tipping bed, no cargo.
    Bottom row, from left to right: one blue sneaker shoe with a white sole and white laces seen in profile, one single green and cream striped sock with coral heel and toe, one cuddly caramel brown stuffed teddy bear sitting with a red bow and stitched paws, one open book with a purple cover, cream pages with no writing and a small red ribbon bookmark. No letters, symbols, numbers or logos anywhere.

### Sheet 8 for Read It and Name It

    Use case: scientific-educational. ONE high-resolution SQUARE transparent PNG SPRITE SHEET for toddler picture cards in a reading game. This is a perfectly even 4 by 4 grid of SIXTEEN distinct cutout illustrations. Four rows and four columns of separate individual objects, each centered in one square with clear transparent margins at all edges. The objects will be separated and displayed individually. Each full silhouette fills approximately 76 percent of its own cell, each completely isolated on true transparent alpha. Keep generous horizontal and vertical gutters. No boxes, no lines between cells, no text anywhere. No ground shadows, scenery, decorative backgrounds, circles, props, logos or labels. Beautifully art-directed contemporary children's picture book with softly textured gouache and a colored pencil finish. Simple bold forms, tactile painted shading, warm light on the upper left, bright natural colors, clean edges. No harsh outlines. No faces except the ladybug. No letters, numerals, words, emojis, stickers, or watermarks.
    First row, from left to right: one red school backpack with a blue front pocket and a carrying handle; one little clear glass jar of bright red strawberry jam with red gingham lid and one strawberry picture on the front; one small wooden child's bed with a puffy blue blanket and white pillow shown in three-quarter view; one butterfly net with a blue round hoop, open white mesh bag and a wooden handle shown diagonally.
    Second row, from left to right: one mint green baby bib seen from the front with a yellow star on it and neck opening at top; one red round-headed sewing pin with a single straight silver shaft diagonally down to the left; one chunky brown cut tree log with bark and circular tree rings visible on one end; one classic string floor mop with a teal handle angled diagonally and a thick white cotton mop head, no bucket.
    Third row, from left to right: one adorable red ladybug with black spots and antennae; one colorful rectangular woven floor rug with horizontal teal, orange and yellow stripes and short white fringe on the ends; one white clawfoot bathtub with a silver faucet and a few blue bubbles inside; one bright yellow delivery van with a tall boxy body, blue windshield and black wheels seen in three-quarter view.
    Fourth row, from left to right: one golden handbell with a short red handle and little hanging clapper; one simple rounded grassy green hill with a winding tan path up the slope and a single tiny tree on top, no sky; one chunky closed blue padlock with a silver arched shackle and a single keyhole; one single irregular slate gray stone rock with a few broad softly shaded facets, no gems or crystals.

### Blue van

The built-in image generator edited the van from sheet 8 so children can distinguish it from the yellow school bus. The new 627 × 627 cutout replaces `public/art/p56.webp` in both picture and reading cards.

    Edit the attached Little Sparks flashcard illustration. Repaint only the yellow body of this small delivery van in a cheerful, saturated medium cobalt blue. Keep the pale sky-blue glass visibly lighter than the body. Preserve the exact van silhouette, plain solid cargo side panel, wheels, dark bumpers, white headlights, mirrors, three-quarter angle, size, position, and softly textured gouache and colored pencil shading. Keep the square canvas with transparent margins around the whole vehicle. True transparent background, clean edges, no stray marks, no ground, no text, no logo.

### Meadow

    Use case: illustration-story. A professional original children's picture book background painted all the way to the edges, a landscape panorama 16:9 for a cheerful game, with the most important requirement being generous open sky in the entire upper 78 percent of the canvas. Delicate gouache with a hint of grain, simple inviting rounded shapes, intentional bright colors, very clean, calm, sunny and airy. Pale clear sky blue at the very top fading to the palest warm ivory near the horizon. A few puffy cream white clouds cropped by just the far left and right edges of the sky. Keep the entire middle open empty pale light blue with no shapes or texture other than subtle grain. At the BOTTOM EDGE only, shallow layered rolling mint and spring-green meadow hills, overlapping blue-green distant hills and a few very small clusters of round leafy bushes. In the extreme lower left and extreme lower right foreground only, a few simple yellow and white wildflowers and blades of grass. Bottom center a small grassy clearing. Like a delightful midcentury painted picture book. Do not paint a sun, animals, people, buildings, any words, UI, letters, frames, borders, logo or watermark. No busy details.
