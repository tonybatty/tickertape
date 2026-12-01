# Story candidates

Research for the story library, stage 4. Written 1 December 2026 for the spec in `.kiro/specs/story-library/`. Nothing here is an approved story. Tony reads every story before it ships.

## Result, in plain terms

- **Ghost stories are scarce.** Only **1** story from the five named editions fits any shelf and is a ghost story: Poe's "Shadow, a Parable" (1,008 words, 5-minute shelf). The 1-minute shelf and the 3-minute shelf have **no ghost story at all**. Under Tony's Stage 5 answer, with the ghost switch on, those two buttons will always say there is no ghost story that short.
- **Plenty of stories fit, so 12 is not at risk.** 359 stories from the named editions fit a shelf: 303 on the 1-minute shelf, 22 on the 3-minute shelf (21 once "Fat and Thin" is left out) and 34 on the 5-minute shelf.
- **The 1-minute shelf is all Aesop.** No Grimm, Andersen, Chekhov or Poe story is under 250 words. The 303 fables on it run from 34 to 241 words, and 164 of them are under 100.
- **Near misses.** Poe's "The Oval Portrait" is 1289 words, "Silence, a Fable" is 1354 and "The Power of Words" is 1387. The last is two spirits talking after death, so it is the nearest longer ghost story. All three stay out, because the limit is 1,250 and a story is never trimmed.
- **A decision for Tony.** If poems may be added, the ghost shelf grows at once. See "Ghost poems that fit" below. This research does not pick them, because Tony's rules say stories.

## Shelf counts (stories that fit)

| Author, edition | 1 min (up to 250) | 3 min (251 to 750) | 5 min (751 to 1,250) | Ghost stories |
| --- | --- | --- | --- | --- |
| Aesop, Townsend (313 fables) | 303 | 10 | 0 | 0 |
| Grimm, Lucy Crane (52 tales) | 0 | 5 | 14 | 0 |
| Andersen, Dulcken | 0 | 3 | 6 | 0 |
| Chekhov, Garnett | 0 | 4 | 13 | 0 |
| Poe, Raven Edition | 0 | 0 | 1 | 1 |
| **All** | **303** | **22** | **34** | **1** |

Ghost stories by shelf: 1 minute: 0. 3 minutes: 0. 5 minutes: 1.

## How the candidates were found

- Each text is a Project Gutenberg plain-text file of the named edition (the file is in the "Public domain facts" table). Stories were split at the book's own title lines. A candidate is everything between its title line and the next title line, with `[Illustration ...]` blocks removed.
- **Word count method.** Split the story text on spaces, line breaks, em dashes and en dashes. Count the pieces that hold at least one letter or digit. This counts "stylus-of-iron" as one word and "it—and" as two. It gives a slightly higher count than counting spaces only, so it is the safe way to measure against a limit. The library will use this same rule (`countWords`). Titles are not counted. Morals, epigraphs and the editor's lines that sit inside a story are counted.
- **Shelf rule.** A story goes on the shortest shelf it fits: up to 250 words is shelf 1, up to 750 is shelf 3, up to 1,250 is shelf 5. Over 1,250 is left out.
- **Not counted as stories.** Poems, essays, Poe's novel "Pym", forewords, footnotes and indexes. "Fat and Thin" is left out by Tony's rule. It is on the 3-minute shelf (745 words) and is marked "no (excluded)".
- **Trailing notes checked.** The Poe stories in the picks and near-miss tables were checked for editor's notes after the last line. "Shadow, a Parable" is the last story in ebook 2150 and ends on its last line of text, one blank line before the `*** END OF THE PROJECT GUTENBERG EBOOK 2150 ***` line. The near misses (Oval Portrait, Silence, The Power of Words, Duc de l'Omelette, The Sphinx, Tell-Tale Heart, Masque of the Red Death) end on their last line of text too. No count changed.
- **Printable characters.** Every picked story was checked against the body font's character set (`bodyFont.characters` in `@tickertape/core`). No picked story has a character the font lacks. Curly quotes, em dashes and accented letters are all in the font.
- **Not checked yet.** The slur screen is built in the spec and has not been run, so the picks are not yet screened. Tony has not read any story.
- **Public domain.** The roadmap's test: author and translator both died before 1956, and the edition came out before 1931. Every pick passes. The facts and sources are in "Public domain facts".

## Picks: 12 first choice and 6 reserve

Four first choice and two reserve on each shelf. Within a shelf, ghost stories come first. There is only one ghost story, so it leads the 5-minute shelf. Stories that deal with death, shadows, graves and disguises come next, because the Morning Paper and the dispenser have a Halloween look. They are not ghost stories, and the ghost column says so.


| id | title | author | translator; edition | Gutenberg | words | shelf | ghost, and why | pick |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `aesop-the-dog-and-the-shadow` | The Dog and the Shadow | Aesop | George Fyler Townsend; Three Hundred Aesop’s Fables, Routledge, 1867 | 21 | 87 | 1 (1 min) | No. A dog drops his meat for the shadow in the water. A shadow, not a ghost. | first |
| `aesop-the-wolf-in-sheeps-clothing` | The Wolf in Sheep’s Clothing | Aesop | George Fyler Townsend; Three Hundred Aesop’s Fables, Routledge, 1867 | 21 | 93 | 1 (1 min) | No. A wolf wears a sheep’s skin and is caught. A disguise, no ghost. | first |
| `aesop-the-old-man-and-death` | The Old Man and Death | Aesop | George Fyler Townsend; Three Hundred Aesop’s Fables, Routledge, 1867 | 21 | 80 | 1 (1 min) | No. Death comes for an old man and is sent away. Death is a character, not a ghost. | first |
| `aesop-the-ass-in-the-lions-skin` | The Ass in the Lion’s Skin | Aesop | George Fyler Townsend; Three Hundred Aesop’s Fables, Routledge, 1867 | 21 | 67 | 1 (1 min) | No. An ass wears a lion’s skin and is found out. A disguise, no ghost. | first |
| `andersen-the-dumb-book` | The Dumb Book | Hans Christian Andersen | H. W. Dulcken; What the Moon Saw, Routledge, 1866 | 27000 | 699 | 3 (3 min) | No. A dead man lies in a coffin with his book of flowers. A corpse, but no ghost appears. | first |
| `chekhov-joy` | Joy | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13412 | 666 | 3 (3 min) | No. A young clerk is thrilled to see his name in a newspaper. Comic, no ghost. | first |
| `grimm-the-death-of-the-hen` | The Death of the Hen | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 629 | 3 (3 min) | No. Animals bury a hen. A funeral, but no one returns and nothing haunts. | first |
| `grimm-mr-korbes` | Mr. Korbes | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 377 | 3 (3 min) | No. Animals and household objects take revenge on a man. Sinister, but no ghost. | first |
| `poe-shadow-a-parable` | Shadow—A Parable | Edgar Allan Poe | none; Works, Raven Edition, Collier, 1903 | 2150 | 1008 | 5 (5 min) | Yes. The dead speak. A shadow rises in a plague-year chamber beside a corpse and answers seven mourners in the voices of many thousand departed friends. | first |
| `andersen-a-leaf-from-the-sky` | A Leaf from the Sky | Hans Christian Andersen | H. W. Dulcken; What the Moon Saw, Routledge, 1866 | 27000 | 994 | 5 (5 min) | No. An angel drops a leaf from heaven and it grows in a wood. An angel is not a ghost. | first |
| `chekhov-the-death-of-a-government-clerk` | The Death of a Government Clerk | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13414 | 950 | 5 (5 min) | No. A clerk sneezes on a general and worries himself to death. A death, but no ghost. | first |
| `grimm-the-wolf-and-the-seven-little-goats` | The Wolf and the Seven Little Goats | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 1043 | 5 (5 min) | No. A wolf tricks seven kids. Menace, but no ghost. | first |
| `aesop-the-lamp` | The Lamp | Aesop | George Fyler Townsend; Three Hundred Aesop’s Fables, Routledge, 1867 | 21 | 62 | 1 (1 min) | No. A lamp boasts of its light and the wind puts it out. No ghost. | reserve |
| `aesop-the-lark-burying-her-father` | The Lark Burying Her Father | Aesop | George Fyler Townsend; Three Hundred Aesop’s Fables, Routledge, 1867 | 21 | 79 | 1 (1 min) | No. A lark buries her father in her own head. A burial, no ghost. | reserve |
| `andersen-in-a-thousand-years` | In a Thousand Years | Hans Christian Andersen | H. W. Dulcken; What the Moon Saw, Routledge, 1866 | 27000 | 728 | 3 (3 min) | No. A look at the world a thousand years on. No ghost. | reserve |
| `grimm-the-mouse-the-bird-and-the-sausage` | The Mouse, the Bird, and the Sausage | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 624 | 3 (3 min) | No. Three housemates swap jobs and one dies. No ghost returns. | reserve |
| `grimm-mother-hulda` | Mother Hulda | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 1184 | 5 (5 min) | No. A girl serves a snow-making woman beneath a well. Magic, not a ghost. | reserve |
| `grimm-the-elves` | The Elves | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 1200 | 5 (5 min) | No. A shoemaker, a servant and a changeling. Elves are not the dead. | reserve |

Why these four per shelf:

- **1 minute.** All four are Aesop. They are the shortest with a dark or masked turn: Death at the door, a wolf in a sheep's skin, an ass in a lion's skin, a dog and his shadow. They are all under 100 words, so they print as a few lines, not a full minute of reading. Aesop is the only source for this shelf.
- **3 minutes.** Two Grimm tales with a macabre turn (Mr. Korbes, the Death of the Hen), Andersen's "The Dumb Book" (a corpse, a coffin and a book of flowers) and Chekhov's "Joy". The reserves are one more Grimm tale and Andersen's "In a Thousand Years".
- **5 minutes.** Poe's "Shadow" leads, as the one ghost story. Then Grimm's wolf tale, Chekhov's clerk who dies of a sneeze and Andersen's "A Leaf from the Sky". The reserves are two more Grimm tales.
- Every edition has at least one first-choice story: Aesop 4, Grimm 3, Andersen 2, Chekhov 2, Poe 1.

## Other candidates that fit a shelf

These fit, are in the named editions, and are not picked. They are the pool Tony swaps from. Aesop is not repeated here: 307 more fables fit and are in `docs/research/story-candidates.csv` with the same columns.


| id | title | author | translator; edition | Gutenberg | words | shelf | ghost, and why | pick |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `andersen-two-maidens` | Two Maidens | Hans Christian Andersen | H. W. Dulcken; What the Moon Saw, Routledge, 1866 | 27000 | 664 | 3 (3 min) | No. Two paving rammers talk in a shed. No ghost. | no |
| `andersen-in-the-uttermost-parts-of-the-sea` | In the Uttermost Parts of the Sea | Hans Christian Andersen | H. W. Dulcken; What the Moon Saw, Routledge, 1866 | 27000 | 880 | 5 (5 min) | No. A sea sketch. No ghost. | no |
| `andersen-the-butterfly` | The Butterfly | Hans Christian Andersen | H. W. Dulcken; What the Moon Saw, Routledge, 1866 | 27000 | 920 | 5 (5 min) | No. A butterfly looks for a bride. No ghost. | no |
| `andersen-the-farmyard-cock-and-the-weathercock` | The Farmyard Cock and the Weathercock | Hans Christian Andersen | H. W. Dulcken; What the Moon Saw, Routledge, 1866 | 27000 | 872 | 5 (5 min) | No. Two cocks quarrel. No ghost. | no |
| `andersen-the-pen-and-inkstand` | The Pen and Inkstand | Hans Christian Andersen | H. W. Dulcken; What the Moon Saw, Routledge, 1866 | 27000 | 857 | 5 (5 min) | No. A pen and an inkstand talk. No ghost. | no |
| `andersen-the-pigs` | The Pigs | Hans Christian Andersen | H. W. Dulcken; What the Moon Saw, Routledge, 1866 | 27000 | 1032 | 5 (5 min) | No. A pig-sty by a road and a carriage. Comic, no ghost. | no |
| `chekhov-a-blunder` | A Blunder | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13414 | 640 | 3 (3 min) | No. Parents mishear a love scene. No ghost. | no |
| `chekhov-a-country-cottage` | A Country Cottage | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13414 | 661 | 3 (3 min) | No. A town man rents a dacha. No ghost. | no |
| `chekhov-fat-and-thin` | Fat and Thin | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13414 | 745 | 3 (3 min) | No. Two old friends meet at a station. Left out by Tony’s rule. | no (excluded) |
| `chekhov-a-classical-student` | A Classical Student | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13417 | 1083 | 5 (5 min) | No. A schoolboy and his Greek. No ghost. | no |
| `chekhov-after-the-theatre` | After the Theatre | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 1732 | 1135 | 5 (5 min) | No. A girl daydreams about a play. No ghost. | no |
| `chekhov-an-enigmatic-nature` | An Enigmatic Nature | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13409 | 780 | 5 (5 min) | No. A woman on a train. No ghost. | no |
| `chekhov-an-inquiry` | An Inquiry | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13414 | 886 | 5 (5 min) | No. A landowner at a government office. No ghost. | no |
| `chekhov-at-the-barbers` | At the Barber's | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13412 | 1224 | 5 (5 min) | No. A talkative barber shop. No ghost. | no |
| `chekhov-grisha` | Grisha | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13417 | 1196 | 5 (5 min) | No. A baby’s first walk. No ghost. | no |
| `chekhov-hush` | Hush! | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13412 | 1104 | 5 (5 min) | No. A noisy evening at home. No ghost. | no |
| `chekhov-in-an-hotel` | In an Hotel | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13412 | 1007 | 5 (5 min) | No. A guest complains about a noisy neighbour. No ghost. | no |
| `chekhov-in-the-graveyard` | In the Graveyard | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13412 | 879 | 5 (5 min) | No. A comic walk among graves. No ghost appears. | no |
| `chekhov-oh-the-public` | Oh! the Public | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13412 | 1221 | 5 (5 min) | No. A quarrel on a train platform. No ghost. | no |
| `chekhov-the-album` | The Album | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13412 | 762 | 5 (5 min) | No. A man writes in a lady’s album. No ghost. | no |
| `chekhov-the-orator` | The Orator | Anton Chekhov | Constance Garnett; The Tales of Chekhov, Macmillan, 1916 to 1922 | 13412 | 1250 | 5 (5 min) | No. A funeral speech that will not end. A burial, not a haunting. | no |
| `grimm-the-rabbits-bride` | The Rabbit's Bride | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 433 | 3 (3 min) | No. A rabbit takes a straw figure for his bride. No dead, no spirit. | no |
| `grimm-the-straw-the-coal-and-the-bean` | The Straw, the Coal, and the Bean | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 520 | 3 (3 min) | No. Three objects cross a brook. No spirit. | no |
| `grimm-cat-and-mouse-in-partnership` | Cat and Mouse in Partnership | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 949 | 5 (5 min) | No. A cat eats a shared jar of fat. No spirit. | no |
| `grimm-clever-grethel` | Clever Grethel | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 954 | 5 (5 min) | No. A cook eats the roast fowl she was told to serve. Comic, nothing supernatural. | no |
| `grimm-how-mrs-fox-married-again` | How Mrs. Fox Married Again | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 769 | 5 (5 min) | No. A fox tests her suitors by playing dead. She is not a ghost. | no |
| `grimm-old-sultan` | Old Sultan | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 868 | 5 (5 min) | No. A dog and a wolf. No spirit. | no |
| `grimm-prudent-hans` | Prudent Hans | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 1037 | 5 (5 min) | No. A fool takes advice too literally. Comic, no spirit. | no |
| `grimm-rumpelstiltskin` | Rumpelstiltskin | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 1124 | 5 (5 min) | No. A gnome spins gold and wants a child. Magic, not a ghost. | no |
| `grimm-the-dog-and-the-sparrow` | The Dog and the Sparrow | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 1159 | 5 (5 min) | No. A sparrow avenges a dog. No supernatural dead. | no |
| `grimm-the-queen-bee` | The Queen Bee | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 847 | 5 (5 min) | No. Three brothers and the animals they spare. No ghost. | no |
| `grimm-the-three-spinsters` | The Three Spinsters | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 949 | 5 (5 min) | No. Three odd spinners help a bride. Fairy tale, no ghost. | no |
| `grimm-the-vagabonds` | The Vagabonds | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 805 | 5 (5 min) | No. Two rogues, a cock and a hen. No spirit. | no |
| `grimm-the-wonderful-musician` | The Wonderful Musician | Jacob and Wilhelm Grimm | Lucy Crane; Household Stories, Macmillan, 1886 | 19068 | 1049 | 5 (5 min) | No. A fiddler charms a wolf, a fox and a hare. No supernatural dead. | no |

## Near misses: the closest dark stories that are too long

These are over 1,250 words by the count method, so they are left out. The count is for the story text alone. The ghost column is the agent's call.

| id | title | author | Gutenberg | words | ghost, and why |
| --- | --- | --- | --- | --- | --- |
| `poe-the-oval-portrait` | The Oval Portrait | Poe | 2147 | 1289 | No. A wounded man reads of a painter whose wife died as her portrait came alive. Gothic and uncanny, but no ghost walks. |
| `poe-silence-a-fable` | Silence, a Fable | Poe | 2148 | 1354 | No. A demon tells of a tomb in Libya and a lynx that lives in it. A demon and a tomb, but no dead person appears. |
| `poe-the-power-of-words` | The Power of Words | Poe | 2150 | 1387 | Yes. Two spirits talk after death. It is a dialogue between souls, the nearest longer ghost story. |
| `andersen-the-bell-deep` | The Bell-deep | Andersen | 27000 | 1294 | No. A water-sprite and a bell under a river. A sprite is not a ghost. |
| `andersen-the-old-gravestone` | The Old Gravestone | Andersen | 27000 | 1275 | No. A tombstone and its owners across centuries. A grave, no ghost. |
| `poe-the-duc-de-lomelette` | The Duc de l’Omelette | Poe | 2150 | 1274 | No. A duke dies and plays cards with the Devil. The Devil is a character, so a supernatural comedy, not a ghost story. |
| `andersen-the-child-in-the-grave` | The Child in the Grave | Andersen | 27000 | 1757 | No. Parents grieve at a child’s grave. The comfort comes in a dream, with no ghost. |
| `poe-the-sphinx` | The Sphinx | Poe | 2151 | 1845 | No. A monster that proves to be an insect. A fright, not a ghost. |
| `poe-the-tell-tale-heart` | The Tell-Tale Heart | Poe | 2148 | 2146 | No. A killer hears a heart beat under the floor. A guilty mind, no ghost. |
| `poe-the-masque-of-the-red-death` | The Masque of the Red Death | Poe | 2148 | 2414 | No. A figure in a death robe walks into the ball. Death in a mask, not a ghost. |

## Ghost poems that fit

Poe's poems are in the Raven Edition and fit the shelves. The spec does not include poems, because Tony's rules are about stories. Word counts include the editor's notes where a poem has them, so they are close but not exact. If Tony allows poems, the shelf gaps close at once:

| poem | words, about | shelf |
| --- | --- | --- |
| The Raven. A dead love is mourned by a man visited by a raven. | 1090 | 5 |
| Ulalume. A walk by a tomb on the night of a lost love’s burial. | 661 | 3 |
| Lenore. A funeral song for a dead girl. | 309 | 3 |
| Spirits of the Dead. The dead keep watch over the living. | 181 | 1 |
| The Haunted Palace. A palace of the mind overrun by phantoms. | 251 | 3 |

Spirits of the Dead (181 words) would give the 1-minute shelf a ghost. The Haunted Palace, Lenore and Ulalume would give the 3-minute shelf one, and The Raven the 5-minute shelf. This is Tony's call.

## Public domain facts

The roadmap test: author and translator both died before 1956, and the edition came out before 1931. Each line gives the fact and where it came from.

| Edition | Author (died) | Translator (died) | Edition year | Gutenberg ebook, URL read |
| --- | --- | --- | --- | --- |
| Aesop, Townsend, "Three Hundred Æsop's Fables" | Aesop, traditionally 6th century BC. [Wikipedia: Aesop](https://en.wikipedia.org/wiki/Aesop) | George Fyler Townsend, 1900. [Wikipedia: George Fyler Townsend](https://en.wikipedia.org/wiki/George_Fyler_Townsend), and "Townsend, George Fyler, 1814-1900" on [archive.org](https://archive.org/details/threehundredaeso00weir_0) | 1867, Routledge. [archive.org record](https://archive.org/details/threehundredaeso00weir_0) | #21. https://mirror.csclub.uwaterloo.ca/gutenberg/2/21/21-0.txt |
| Grimm, Crane, "Household Stories" | Jacob Grimm, 1863. [Wikipedia: Jacob Grimm](https://en.wikipedia.org/wiki/Jacob_Grimm). Wilhelm Grimm, 1859. [Wikipedia: Wilhelm Grimm](https://en.wikipedia.org/wiki/Wilhelm_Grimm) | Lucy Crane, 1882. [Wikipedia: Lucy Crane](https://en.wikipedia.org/wiki/Lucy_Crane) | 1886, Macmillan. The Gutenberg file is the 1963 Dover reprint, which its own front matter calls an unabridged republication of the 1886 Macmillan book. | #19068. https://mirror.csclub.uwaterloo.ca/gutenberg/1/9/0/6/19068/19068.txt |
| Andersen, Dulcken, "What the Moon Saw, and Other Tales" | Hans Christian Andersen, 1875. [Wikipedia: Hans Christian Andersen](https://en.wikipedia.org/wiki/Hans_Christian_Andersen) | H. W. Dulcken, 1894. [Wikipedia: Henry William Dulcken](https://en.wikipedia.org/wiki/Henry_William_Dulcken) | 1866, Routledge, from the title page in the file. | #27000. https://mirror.csclub.uwaterloo.ca/gutenberg/2/7/0/0/27000/27000.txt |
| Chekhov, Garnett, "The Tales of Chekhov" | Anton Chekhov, 1904. [Wikipedia: Anton Chekhov](https://en.wikipedia.org/wiki/Anton_Chekhov) | Constance Garnett, 1946. [Wikipedia: Constance Garnett](https://en.wikipedia.org/wiki/Constance_Garnett) | The 13 volumes came out 1916 to 1922. Volume 1 was published in October 1916 and volume 6 in April 1918 ([Wikisource, volume 1](https://en.wikisource.org/wiki/The_Tales_of_Chekhov/Volume_1), [volume 6](https://en.wikisource.org/wiki/The_Tales_of_Chekhov/Volume_6)). Volume 10 is dated 1921 ([Wikisource, volume 10](https://en.wikisource.org/wiki/The_Tales_of_Chekhov/Volume_10)). Volume 12 is dated 1922 ([Wikisource, volume 12](https://en.wikisource.org/wiki/The_Tales_of_Chekhov/Volume_12)), and volume 13, "Love and Other Stories", is dated 1922 on the page of [The Death of a Government Clerk](https://en.wikisource.org/wiki/The_Tales_of_Chekhov/Volume_13/The_Death_of_a_Government_Clerk). Volume 11 (the one that holds "Joy") has no year on Wikisource, so the spec uses the upper bound 1922, which volume 12 gives. The spec's source for the edition year is the volume 12 page. | #13412 (volume 11), #13414 (volume 13). https://mirror.csclub.uwaterloo.ca/gutenberg/1/3/4/1/13412/13412-0.txt and .../13414/13414-0.txt |
| Poe, Raven Edition | Edgar Allan Poe, 1849. [Wikipedia: Edgar Allan Poe](https://en.wikipedia.org/wiki/Edgar_Allan_Poe) | None | 1903, P. F. Collier and Son. [archive.org record of the five-volume set](https://archive.org/details/worksedgarallan00unkngoog) (date 1903, publisher P.F. Collier); the file itself carries no year. | #2150 (volume 4). https://mirror.csclub.uwaterloo.ca/gutenberg/2/1/5/2150/2150-0.txt |

Things to check or know:

- **Gutenberg was down on 1 December.** The site returned 503 all evening, so every file was read from the University of Waterloo mirror, which serves the same ebook numbers. The spec pins the extracted text, not the file, so another mirror gives the same story if the markers still match.
- **Grimm edition year.** The Gutenberg file is a 1963 Dover reprint. The text is the 1886 Macmillan text, which is before 1931. The reprint's own front matter says so. Tony may want to know this before it goes on a receipt as "1886".
- **Aesop's death.** Aesop is a traditional figure from the 6th century BC. No death year exists, so the spec stores none: the author fact is marked `ancient` with a note, and only the translator's death year (Townsend, 1900) and the edition year decide whether the story is in the public domain.
- **Two Grimm authors.** The Grimm file has two authors. The spec stores one author fact for each: Jacob Grimm, 1863, and Wilhelm Grimm, 1859. Both must be before 1956.
- **Chekhov edition year.** The Gutenberg files do not carry a year. The 1916 to 1922 range comes from Wikisource, and volumes 12 and 13 are both dated 1922 there. The spec records "1922" as the upper bound, which is before 1931, with the volume 12 page as its source. It assumes volume 11 was not published after volume 12. A library record would give the exact year of volume 11.
- **Poe edition year.** The 1903 date comes from the archive.org record of the five-volume P.F. Collier set (https://archive.org/details/worksedgarallan00unkngoog), and the file has no year. The spec stores 1903 with that record as its source.

## Extraction markers and hashes for the 18 picks

The spec says how the build extracts each story by exact marker lines. These are the markers read from the files, the word count the extraction gives, and the SHA-256 of the extracted text after the join-lines step in the design. A builder should reproduce every row exactly. "Line" is the exact text of the whole line, "n" is which matching line counts (1 is the first).

| id | ebook | Gutenberg file SHA-256 (first 12) | start line, n | end line, n | words | text SHA-256 (first 12) |
| --- | --- | --- | --- | --- | --- | --- |
| `aesop-the-ass-in-the-lions-skin` | 21 | 444d101edd13 | `The Ass in the Lion’s Skin`, 1 | `The Sparrow and the Hare`, 1 | 67 | 5ba5c7276c91 |
| `aesop-the-dog-and-the-shadow` | 21 | 444d101edd13 | `The Dog and the Shadow`, 1 | `Hercules and the Wagoner`, 1 | 87 | e24a05de9571 |
| `aesop-the-lamp` | 21 | 444d101edd13 | `The Lamp`, 1 | `The Camel and the Arab`, 1 | 62 | 8b8b324fae93 |
| `aesop-the-lark-burying-her-father` | 21 | 444d101edd13 | `The Lark Burying Her Father`, 1 | `The Gnat and the Bull`, 1 | 79 | 1308cd51a4fc |
| `aesop-the-old-man-and-death` | 21 | 444d101edd13 | `The Old Man and Death`, 1 | `The Fir-Tree and the Bramble`, 1 | 80 | 25d816bfcdaa |
| `aesop-the-wolf-in-sheeps-clothing` | 21 | 444d101edd13 | `The Wolf in Sheep’s Clothing`, 1 | `The Goat and the Goatherd`, 1 | 93 | 7aa97cf38d38 |
| `andersen-a-leaf-from-the-sky` | 27000 | 00b9ae0845c1 | `A LEAF FROM THE SKY.`, 1 | `THE DUMB BOOK.`, 1 | 994 | ec7bd2a31397 |
| `andersen-in-a-thousand-years` | 27000 | 00b9ae0845c1 | `IN A THOUSAND YEARS.`, 1 | `THE BOND OF FRIENDSHIP.`, 1 | 728 | 8d0a2bfb8d6b |
| `andersen-the-dumb-book` | 27000 | 00b9ae0845c1 | `THE DUMB BOOK.`, 1 | `THE JEWISH GIRL.`, 1 | 699 | 494c0786c0c9 |
| `chekhov-joy` | 13412 | 0eded13a0f87 | `JOY`, 1 | `LADIES`, 1 | 666 | d8bb16a74305 |
| `chekhov-the-death-of-a-government-clerk` | 13414 | 450c0f1344d7 | `THE DEATH OF A GOVERNMENT CLERK`, 1 | `A PINK STOCKING`, 1 | 950 | a16837006d5a |
| `grimm-mother-hulda` | 19068 | 6d98c2a81a89 | `MOTHER HULDA`, 1 | `LITTLE RED CAP`, 1 | 1184 | d0d687bcfa3c |
| `grimm-mr-korbes` | 19068 | 6d98c2a81a89 | `MR KORBES`, 1 | `TOM THUMB'S TRAVELS`, 1 | 377 | a7a03858b874 |
| `grimm-the-death-of-the-hen` | 19068 | 6d98c2a81a89 | `The DEATH of the HEN`, 1 | `HANS IN LUCK`, 1 | 629 | a300449eddea |
| `grimm-the-elves` | 19068 | 6d98c2a81a89 | `THE ELVES`, 1 | `THE ROBBER BRIDEGROOM`, 1 | 1200 | 39e377269c5f |
| `grimm-the-mouse-the-bird-and-the-sausage` | 19068 | 6d98c2a81a89 | `The MOUSE, the BIRD, and the SAUSAGE`, 1 | `MOTHER HULDA`, 1 | 624 | c51d024daf5a |
| `grimm-the-wolf-and-the-seven-little-goats` | 19068 | 6d98c2a81a89 | `The WOLF and the SEVEN LITTLE GOATS.`, 1 | `FAITHFUL JOHN`, 1 | 1043 | 6d03a519fd25 |
| `poe-shadow-a-parable` | 2150 | f4b344729ba1 | `SHADOW—A PARABLE`, 1 | `*** END OF THE PROJECT GUTENBERG EBOOK 2150 ***`, 1 | 1008 | 1fbc9cb58f09 |

The URL read for each ebook is in the `urlRead` field of `docs/research/story-candidates.markers.json`, with the full hashes. The Gutenberg cache URL, `https://www.gutenberg.org/cache/epub/<n>/pg<n>.txt`, is the fallback.

## What was not done

- No story has been read by Tony or screened against a slur list. Both come later.
- All 13 Garnett volumes on Gutenberg were scanned (ebooks 13416, 13505, 13415, 13413, 1883, 1944, 13419, 13418, 1732, 13409, 13412, 13417 and 13414), as were the whole of the Aesop, Grimm, Andersen and Poe files. Two Chekhov titles that start with long novellas, "Ward No. 6" and "The Man in a Case", were not split out, and both are far over the limit.
- The title-line splitter missed three Andersen and Poe titles: "Jack the Dullard" (about 1,600 words), "The Last Dream of the Old Oak Tree" (about 2,300) and "William Wilson" (long). All are over 1,250 by hand count, so they do not change the shelves.
- The ghost call is the agent's, one line each. Tony confirms each line when he reviews a story.
