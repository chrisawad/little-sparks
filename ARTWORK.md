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
| sheet9.png | p61.webp through p80.webp | sheep, goat, donkey, rooster, chick, mouse, squirrel, fox, bear, deer, zebra, giraffe, tiger, panda, kangaroo, penguin, owl, parrot, bee, butterfly |
| sheet10.png | p81.webp through p100.webp | pear, orange, grapes, peach, cherries, lemon, pineapple, watermelon, tomato, corn, peas, broccoli, potato, cucumber, cookie, pancake, sandwich, donut, milk, yogurt |
| sheet11.png | p101.webp through p120.webp | chair, table, sofa, lamp, clock, door, window, pillow, blanket, key, spoon, fork, bowl, bottle, kettle, soap, towel, toothbrush, comb, broom |
| sheet12.png | p121.webp through p140.webp | bicycle, scooter, tractor, taxi, ambulance, helicopter, rocket, boat, wagon, motorcycle, tree, flower, leaf, mushroom, cloud, moon, star, rainbow, snowman, kite |
| sheet13.png | p141.webp through p160.webp | shirt, pants, dress, skirt, coat, boots, mittens, scarf, glasses, shorts, drum, guitar, piano, trumpet, blocks, doll, puzzle, crayon, balloon, robot |
| sheet14.png | p161.webp through p180.webp | whale, dolphin, shark, octopus, crab, lobster, jellyfish, seal, seahorse, starfish, nest, spider, snail, ant, worm, bird, cactus, acorn, tent, shovel |
| abc.png | p181.webp through p184.webp and abc.webp | Igloo, queen, umbrella, xylophone and menu letters. The spare quilt is unused. |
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

### Name It sheets 9–14

The built-in image generator made six transparent sheets of 20 pictures. The game uses individually centered WebP cutouts with transparent padding in `public/art`. Each sheet used this shared prompt followed by its five rows.

    Create a PORTRAIT 4:5 transparent PNG sprite sheet with EXACTLY 20 different flashcard cutouts for the preschool game Little Sparks. Strict grid: FOUR columns across, FIVE horizontal rows down. Each cell is an equal square, and each object is entire and centered at x = 12.5%,37.5%,62.5%,87.5% of image width and y = 10%,30%,50%,70%,90% of image height. Use about 74% of each cell's width or height. Keep wide clear transparent gutters around every object and generous margins on all edges. All 20 individual cutouts are separate on TRUE transparent alpha. No boxes, grid lines, backgrounds, scenery, text, labels, letters, numbers, logos or ground shadows. Match a beautifully illustrated contemporary children's picture book in soft textured gouache and colored pencil. Rounded sculptural shapes, warm light from upper left, tactile painted shading, vibrant natural candy colors, crisp silhouettes, no heavy outlines. Friendly expressive eyes on animals only. No extra objects. Strict reading order, each row contains four subjects from left to right.

#### Sheet 9 (`p61` through `p80`)

    Row 1: fluffy white lamb-like sheep with a dark face; small white goat with short curved horns and beard; gray donkey with long ears and a dark mane; proud rooster with a red comb and colorful tail feathers.
    Row 2: tiny fluffy yellow chick; small gray mouse with pink ears and a curled thin tail; brown squirrel with a big bushy tail; red fox with white-tipped tail.
    Row 3: sitting brown bear cub; tan spotted deer fawn; black and white striped zebra; friendly giraffe with a long neck and patches.
    Row 4: orange tiger with black stripes; cuddly black and white giant panda; kangaroo with a long tail and visible pouch; black and white penguin with orange feet.
    Row 5: round brown owl with big eyes; colorful red and blue parrot; friendly round yellow and black striped bee with wings; bright orange and turquoise butterfly with spread wings.

#### Sheet 10 (`p81` through `p100`)

    Row 1: single green pear; one round orange citrus fruit with dimpled skin and a green leaf; a bunch of purple grapes; one fuzzy pink peach with central crease and leaf.
    Row 2: two red cherries joined at the stems; one yellow lemon; one pineapple with a green crown; a juicy triangular red watermelon slice with green rind and black seeds.
    Row 3: one bright red tomato; yellow corn on the cob partly peeled; open green pea pod with round green peas; one head of broccoli.
    Row 4: one brown potato with a few eyes; one long green cucumber with a freshly sliced end; one round chocolate chip cookie; one round golden pancake with a little melting butter and syrup.
    Row 5: one triangular layered sandwich; single pink frosted ring donut with sprinkles; a clear glass full of white milk; small open pot of pink yogurt with a spoon sticking out.

#### Sheet 11 (`p101` through `p120`)

    Row 1: a wooden kitchen chair; small wooden table with four legs and empty top; soft teal sofa; a lit yellow bedside lamp.
    Row 2: round analog wall clock with two hands and simple dots without numbers; blue wooden front door with a small gold knob in white frame; four pane sky-blue window with white frame and sill; a puffy white pillow with blue piping.
    Row 3: folded pink blanket with a fringed edge; golden house key; shiny silver spoon; silver fork with four tines.
    Row 4: empty turquoise cereal bowl; a clear baby bottle with a peach cap and nipple; a round red whistling kettle with a short spout and big handle; a pink bar of soap with a few bubbles.
    Row 5: a fluffy rolled blue bath towel; a single blue toothbrush with white bristles; a red hair comb with evenly spaced teeth; a straw broom with a long wooden handle.

#### Sheet 12 (`p121` through `p140`)

    Row 1: a red pedal bicycle with two wheels; a blue kick scooter with handlebar and two small wheels; a green farm tractor with giant back tire; a yellow taxi cab with a black checkered stripe and plain roof light.
    Row 2: white ambulance with blue medical star symbol, red side stripe and emergency lights; orange helicopter with a main rotor and a tail rotor; red and white space rocket blasting upward; a little sailboat with white sails on a blue hull.
    Row 3: red pull wagon with four black wheels and handle; a blue motorcycle; a leafy green tree with a brown trunk; single pink daisy flower with a stem and leaves.
    Row 4: one bright green maple leaf; one round red mushroom with white spots and cream stalk; one fluffy puffy white cloud edged in light blue; golden crescent moon.
    Row 5: gold five-pointed star; a single arched colorful rainbow; snowman with carrot nose and scarf; a multicolor diamond kite with a short ribbon tail.

#### Sheet 13 (`p141` through `p160`)

    Row 1: red short sleeve T-shirt; blue denim long pants; pink short sleeved dress with a full skirt; yellow pleated skirt.
    Row 2: green warm hooded winter coat with zipper; pair of yellow rain boots; pair of cozy red knitted mittens with thumbs; striped blue scarf with a short fringe.
    Row 3: blue eyeglasses with clear lenses; green shorts; toy drum with two drumsticks across its top; brown acoustic guitar.
    Row 4: small black grand piano showing ivory and black keys; a shiny brass trumpet; a small pile of colorful cube wooden building blocks with no markings; a smiling cloth rag doll with brown yarn braids wearing a dress.
    Row 5: four colorful interlocking assembled jigsaw puzzle pieces; one thick red wax crayon angled diagonally in a blank wrapper; one round red inflated balloon with a tied end and a short string; friendly toy robot with square head, short arms and legs.

#### Sheet 14 (`p161` through `p180`)

    Row 1: a friendly blue whale with a little spout of water; a leaping gray dolphin with clear bottlenose; a gray shark with a tall dorsal fin and a few small white triangle teeth; a happy purple octopus with curled arms.
    Row 2: a red crab with two large raised pincers and a wide body; an orange lobster with a long segmented tail and two claws; a pink jellyfish with short wavy tentacles; a sitting silvery gray harbor seal with flippers and whiskers.
    Row 3: one golden seahorse with curled tail; one textured coral orange five-armed starfish; a woven twig bird nest with three small blue eggs; a friendly dark spider with eight legs.
    Row 4: a little snail with a big spiral shell; a small dark brown ant with three body sections and six legs; pink curved earthworm; a small blue songbird with orange beak and yellow breast.
    Row 5: a green saguaro cactus with raised arms; a brown acorn with a cap; orange triangular camping tent with open door; a red sand shovel with a D-shaped handle.

### Revised household pictures

The built-in image generator edited the original dish, mop and rug. Both games share the revised pictures in `public/art`.

#### Round dish (`p15.webp`)

    Edit this Little Sparks flashcard into a familiar perfectly ROUND dinner plate seen DIRECTLY from straight above. The outline is a true circle, equal width and height. Make it look like an everyday flat white ceramic dinner plate: a broad decorated raised rim with a bright blue painted border and a few tiny matching blue leaf motifs, a very shallow inner bevel and a large empty flat white center. Keep it clearly distinct from a deep bowl. Make the silhouette clear on a warm white screen. Keep the friendly hand-painted gouache and pencil shading with soft highlights. One plate only, centered in a square image with 8% transparent margins. True transparent background. No food, no utensils, no text, no other objects. No ground shadow.

#### Mop (`p52.webp`)

The final edit used an upright mop as its reference.

    Make a small natural adjustment to this exact Little Sparks cotton string mop illustration. Keep the mop HEAD sitting flat with a horizontal base as if resting on a floor. Keep this handle length and thickness. Gently lean only the straight rigid teal pole about 16 degrees to the RIGHT of vertical, as a person might hold the mop at rest. Top of grip at x=61% y=10%, pivot center at x=44% y=65%. The socket turns slightly with the pole and connects naturally to the big soft cotton head, well balanced, no bend or kink. Keep the big cream string mop head about 45% of canvas width. The whole mop centered on the square canvas with generous transparent margins. Preserve the soft gouache texture, colors and all other details. Transparent background. No person, no text, no visible floor, no shadow or other objects.

#### Rug (`p54.webp`)

    Rework this toddler flashcard to show a very recognizable Persian-style living room AREA RUG lying flat on the floor, seen from above at a gentle perspective. Replace all the simple horizontal stripes with a rich red carpet field, one big centered ornate gold and ivory diamond medallion, matching floral corners and a navy patterned border all around. The rug is wide horizontally, about 1.55 times as wide as it appears tall. Short cream fringe on the left and right short ends ONLY. Keep the design bold and simple enough to read at small size. Show its short thick pile and bound edge. A complete single rug in a square image, fills 85% of width with transparent margins. Same friendly soft gouache and colored pencil texture. Isolated on TRUE TRANSPARENT background. No visible floor, no other items, no shadows or furniture, no text, no logos, no face.

### ABC illustrations

The built-in image generator supplied four new ABC examples and the menu illustration. The other 22 examples use existing pictures. Number Blocks uses the existing `p155.webp` on the menu. The game draws individual blocks and die faces to match the current number.

    Create a crisp transparent PNG sprite sheet with exactly 6 completely independent cutout illustrations for the Little Sparks preschool picture-book game in a strict THREE columns by TWO rows landscape 3:2 grid. Equal square cells. Each whole illustration is centered inside its own cell with about 12% clear margin on all edges of that cell. Total transparency between objects, absolutely no panels or grid lines, background, cast shadows, ground or scenery. Bright natural colors, softly painted gouache and colored pencil texture, simple friendly rounded shapes with tactile shading, warm light from upper left, clean edges. The six separate illustrations, in reading order, are as follows.
    Top left: one small domed white snow block igloo with an arched entry passage, soft powder blue shading between individual ice bricks and a dark blue entrance. Top center: one friendly smiling adult storybook queen with warm brown skin, brown curly hair, a clearly visible large gold crown, and a full purple gown, entire figure. Original design, no existing character. Top right: one open bright scarlet and yellow curved umbrella with a blue hooked handle, no rain.
    Bottom left: one colorful classic wooden toy XYLOPHONE with a graduated rainbow row of 8 colored bars, two small wooden mallets resting on it, at a slight angle. Bottom center: a single lively grouped illustration of the three large clearly legible chunky freestanding uppercase letters 'ABC' together in this exact order on a gentle upward arc with a coral A, sunny yellow B, and sky-blue C. Each like a painted wooden toy, thick rounded bevels. Bottom right: one folded square patchwork quilt made with small colorful fabric squares and a stitched blue hem. No text except the requested ABC, no numbers or symbols, no faces on inanimate objects. Make the margins between all six images generous even if that requires slightly smaller objects. Each is centered separately on true transparent alpha.

### Meadow

    Use case: illustration-story. A professional original children's picture book background painted all the way to the edges, a landscape panorama 16:9 for a cheerful game, with the most important requirement being generous open sky in the entire upper 78 percent of the canvas. Delicate gouache with a hint of grain, simple inviting rounded shapes, intentional bright colors, very clean, calm, sunny and airy. Pale clear sky blue at the very top fading to the palest warm ivory near the horizon. A few puffy cream white clouds cropped by just the far left and right edges of the sky. Keep the entire middle open empty pale light blue with no shapes or texture other than subtle grain. At the BOTTOM EDGE only, shallow layered rolling mint and spring-green meadow hills, overlapping blue-green distant hills and a few very small clusters of round leafy bushes. In the extreme lower left and extreme lower right foreground only, a few simple yellow and white wildflowers and blades of grass. Bottom center a small grassy clearing. Like a delightful midcentury painted picture book. Do not paint a sun, animals, people, buildings, any words, UI, letters, frames, borders, logo or watermark. No busy details.
