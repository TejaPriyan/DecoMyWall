import {
  DEFAULT_MEMORY_PROMPT,
  DEFAULT_WALL_SUBTITLE,
  DEFAULT_WISH_PROMPT,
  MEMORY_YEAR,
} from "@/config/brand";
import type {
  MessageFontKey,
  OrnamentVariant,
  PaperStyleKey,
  PublicContributionDTO,
  PublicWallDTO,
  WallAccessResponse,
} from "@/types/yearwoven";

export const SAMPLE_WALL_ID = "00000000-0000-4000-8000-202600000001";
export const SAMPLE_WALL_SLUG = "sample-maya-lin-2026";

export const SAMPLE_WALL: PublicWallDTO = {
  id: SAMPLE_WALL_ID,
  recipient_display_name: "Maya Lin",
  title: "Maya's 2026 Wish Tree",
  relationship_note: DEFAULT_WALL_SUBTITLE,
  campaign_year: MEMORY_YEAR,
  theme_key: "warm-paper",
  layout_key: "wish_tree",
  cover_key: "woven-ribbon",
  topper_key: "ribbon-bow",
  prompt_memory: DEFAULT_MEMORY_PROMPT,
  prompt_wish: DEFAULT_WISH_PROMPT,
  random_slug: SAMPLE_WALL_SLUG,
  visibility_mode: "gifts_only",
  approval_mode: "immediate",
  allow_photos: true,
  allow_anonymous: true,
  has_pin: false,
  reveal_at: null,
  submissions_close_at: null,
  status: "active",
  is_accepting_contributions: true,
  is_revealed: true,
  created_at: "2026-12-01T15:00:00.000Z",
};

export const SAMPLE_CONTRIBUTIONS: PublicContributionDTO[] = [
  {
    id: "00000000-0000-4000-8000-202600000101",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Hannah",
    is_anonymous: false,
    contribution_type: "both",
    memory_text:
      "The rainy Tuesday in January when the cafe lights flickered and we stayed an extra hour by the window trading book picks over warm tea. You made an ordinary grey afternoon feel like the coziest corner of winter.",
    wish_text:
      "May 2027 bring you slower mornings, sunny kitchen windows, and plenty of quiet hours to finish the essays in your notebook.",
    shared_plan_text:
      "Walk to the Saturday bakery on Elm Street and split a cardamom bun on the park bench.",
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 1,
    memory_date_label: "Mid-January",
    ornament_variant: "crystal-bunny",
    message_font: "handwritten",
    paper_style: "strawberry-polka",
    media: [],
    created_at: "2026-12-02T10:15:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000102",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Devon",
    is_anonymous: false,
    contribution_type: "both",
    memory_text:
      "Your calm hallway pep talk ten minutes before my March presentation. You reminded me to speak to one real friend in the room instead of the whole crowd, and I kept that advice all year.",
    wish_text:
      "I hope 2027 returns twice the steady encouragement you hand out so effortlessly to everyone around you.",
    shared_plan_text:
      "Take the late-afternoon ferry across the bay and sketch the skyline before dinner.",
    open_when_prompt: "Open this when you need a reminder",
    open_when_text:
      "You make every room warmer just by paying attention. Whenever you doubt whether your small thoughtful habits are noticed, come back to this note: they stay with people long after the day ends.",
    open_when_reveal_at: "2026-12-01T00:00:00.000Z",
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 3,
    memory_date_label: "March 18",
    ornament_variant: "sparkle-bear",
    message_font: "diary",
    paper_style: "cream-lined",
    media: [],
    created_at: "2026-12-03T18:40:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000103",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Priya",
    is_anonymous: false,
    contribution_type: "both",
    memory_text:
      "Planting basil and cherry tomatoes on your windowsill in May with potting soil scattered across newspaper. Watching them actually bloom through August felt like our tiny neighborhood victory.",
    wish_text:
      "Wishing you a 2027 full of green windowsills, unhurried dinners, and at least one spontaneous weekend trip.",
    shared_plan_text:
      "Spend a Sunday morning at the conservatory and pick two new herbs for your balcony.",
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 5,
    memory_date_label: "Early May",
    ornament_variant: "golden-heart",
    message_font: "rounded",
    paper_style: "mint-grid",
    media: [],
    created_at: "2026-12-04T09:05:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000104",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Ari",
    is_anonymous: false,
    contribution_type: "both",
    memory_text:
      "Staying up way too late in February building a blanket fort to watch old animated films while eating two mugs of marshmallows with a tiny bit of cocoa underneath.",
    wish_text:
      "May 2027 keep our silly traditions alive and bring you extra cozy nights off.",
    shared_plan_text:
      "Host a winter movie marathon with homemade hot chocolate and cinnamon toast.",
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 2,
    memory_date_label: "February",
    ornament_variant: "hot-cocoa",
    message_font: "handwritten",
    paper_style: "peach-gingham",
    media: [],
    created_at: "2026-12-04T15:10:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000105",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Sam & Tessa",
    is_anonymous: false,
    contribution_type: "memory",
    memory_text:
      "The July meadow picnic where you brought chilled noodles in glass jars and somehow packed cloth napkins and a tiny knife for the peaches. That sunset is still our favorite photo of summer.",
    wish_text:
      "Here is to another bright summer of long evenings outdoors and easy laughter.",
    shared_plan_text:
      "Throw a June potluck where everyone brings one favorite family dish.",
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 7,
    memory_date_label: "Late July",
    ornament_variant: "strawberry-cupcake",
    message_font: "storybook",
    paper_style: "strawberry-polka",
    media: [],
    created_at: "2026-12-04T20:20:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000106",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Mina",
    is_anonymous: false,
    contribution_type: "both",
    memory_text:
      "Finding the tiny neighborhood chocolatier in June right before closing and tasting every single lavender and pistachio box on the walk home.",
    wish_text:
      "Sweet surprises around every corner in 2027, and joy that sneaks up on ordinary weekdays.",
    shared_plan_text:
      "Try a new pastry shop together on the first Sunday of spring.",
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 6,
    memory_date_label: "June",
    ornament_variant: "velvet-choco-box",
    message_font: "rounded",
    paper_style: "cream-lined",
    media: [],
    created_at: "2026-12-05T09:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000107",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Claire",
    is_anonymous: false,
    contribution_type: "open_when",
    memory_text:
      "Wandering the secondhand bookshop in September and leaving with tall stacks we promised to swap before winter.",
    wish_text:
      "May 2027 reward your curiosity with gentle adventures and deep rest.",
    shared_plan_text:
      "Swap three favorite books from 2026 with handwritten notes tucked inside.",
    open_when_prompt: "Open when you are starting something new",
    open_when_text:
      "You never have to map out the whole chapter before turning page one. Remember how quickly you found your rhythm this year once you let yourself begin. Take a breath, trust your taste, and keep going.",
    open_when_reveal_at: "2026-12-01T00:00:00.000Z",
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 9,
    memory_date_label: "September",
    ornament_variant: "plush-teddy",
    message_font: "diary",
    paper_style: "peach-gingham",
    media: [],
    created_at: "2026-12-05T14:12:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000108",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Owen",
    is_anonymous: false,
    contribution_type: "both",
    memory_text:
      "Driving out past the ridge in October to see the autumn leaves, taking a scenic wrong turn, and discovering that little cider stand right before dusk.",
    wish_text:
      "I hope 2027 brings you happy detours, clear trails, and weekends with your phone tucked in your coat pocket.",
    shared_plan_text:
      "Plan an autumn cabin night and simmer soup from scratch.",
    open_when_prompt: "Open on a quiet Sunday in 2027",
    open_when_text: null,
    open_when_reveal_at: "2027-06-15T09:00:00.000Z",
    is_open_when_locked: true,
    is_sealed: false,
    memory_month: 10,
    memory_date_label: "October 12",
    ornament_variant: "fairy-jar",
    message_font: "storybook",
    paper_style: "starry-night",
    media: [],
    created_at: "2026-12-06T11:30:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000109",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Noor",
    is_anonymous: false,
    contribution_type: "plan",
    memory_text:
      "Our long April phone call while you paced your apartment sorting out summer plans. Hearing you laugh again by the end is still one of my favorite memories of 2026.",
    wish_text:
      "May 2027 feel spacious, bright, and full of small celebrations worth pausing for.",
    shared_plan_text:
      "Fold handmade dumplings together on a cozy Friday evening in February.",
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 4,
    memory_date_label: "April",
    ornament_variant: "strawberry-choco",
    message_font: "neat",
    paper_style: "mint-grid",
    media: [],
    created_at: "2026-12-07T08:50:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000110",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Leo",
    is_anonymous: false,
    contribution_type: "both",
    memory_text:
      "Taking instant Polaroids at the August boardwalk fair right as the twilight lights switched on. You taped mine right beside your desk lamp.",
    wish_text:
      "More golden-hour snapshots and lighthearted adventures all through 2027.",
    shared_plan_text:
      "Walk through the night market in August with a fresh pack of instant film.",
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 8,
    memory_date_label: "August",
    ornament_variant: "mini-polaroid",
    message_font: "handwritten",
    paper_style: "starry-night",
    media: [],
    created_at: "2026-12-07T19:15:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000111",
    wall_id: SAMPLE_WALL_ID,
    display_name: null,
    is_anonymous: true,
    contribution_type: "wish",
    memory_text:
      "In November you stayed after the community workshop to help stack chairs and pack supplies when everyone else had already hurried out into the chill. It meant more than you knew.",
    wish_text:
      "Wishing you a gentle, steady 2027 surrounded by people who show up for you the way you show up for others.",
    shared_plan_text: null,
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 11,
    memory_date_label: "November",
    ornament_variant: "love-letter",
    message_font: "diary",
    paper_style: "cream-lined",
    media: [],
    created_at: "2026-12-08T12:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000112",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Uncle Martin",
    is_anonymous: false,
    contribution_type: "both",
    memory_text:
      "Watching you teach your younger cousin how to fold tiny paper stars at the December dinner table until we had an entire glass bowl glowing by midnight.",
    wish_text:
      "Good health, warm rooms, and curiosity that keeps opening sweet new doors in 2027.",
    shared_plan_text:
      "Visit the botanic garden lantern walk together next winter.",
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 12,
    memory_date_label: "Early December",
    ornament_variant: "shooting-star",
    message_font: "storybook",
    paper_style: "peach-gingham",
    media: [],
    created_at: "2026-12-08T21:10:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000113",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Chloe",
    is_anonymous: false,
    contribution_type: "both",
    memory_text:
      "Sharing a box of dark cherry truffles on the train ride back from the coastal market while sketching tiny doodles in the margins of our tickets.",
    wish_text:
      "May 2027 bring sweet train rides, sea air, and bright moments with your favorite people.",
    shared_plan_text:
      "Ride the coastal morning train for iced coffee and thrift-shop treasure hunting.",
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 8,
    memory_date_label: "Late August",
    ornament_variant: "truffle-box",
    message_font: "rounded",
    paper_style: "strawberry-polka",
    media: [],
    created_at: "2026-12-09T10:25:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-202600000114",
    wall_id: SAMPLE_WALL_ID,
    display_name: "Mateo",
    is_anonymous: false,
    contribution_type: "both",
    memory_text:
      "You dropped off a surprise care package with lemon tea and freshly baked cookies when I caught a cold in December. Still the sweetest gesture of my whole year.",
    wish_text:
      "Wishing you a sparkling, joyful 2027 filled with warmth that comes right back to you.",
    shared_plan_text:
      "Bake a giant batch of cinnamon rolls together on New Year's weekend.",
    open_when_prompt: null,
    open_when_text: null,
    open_when_reveal_at: null,
    is_open_when_locked: false,
    is_sealed: false,
    memory_month: 12,
    memory_date_label: "December",
    ornament_variant: "ribbon-gift-box",
    message_font: "handwritten",
    paper_style: "cream-lined",
    media: [],
    created_at: "2026-12-09T16:40:00.000Z",
  },
];

export const SAMPLE_WALL_RESPONSE: WallAccessResponse = {
  access: "ok",
  requiresPin: false,
  isCreator: false,
  isRecipientRevealView: false,
  isRevealed: true,
  revealAt: null,
  wall: SAMPLE_WALL,
  contributions: SAMPLE_CONTRIBUTIONS,
  counts: {
    total: SAMPLE_CONTRIBUTIONS.length,
    memories: SAMPLE_CONTRIBUTIONS.filter((c) => Boolean(c.memory_text)).length,
    wishes: SAMPLE_CONTRIBUTIONS.filter((c) => Boolean(c.wish_text)).length,
    plans: SAMPLE_CONTRIBUTIONS.filter((c) => Boolean(c.shared_plan_text)).length,
    openWhen: SAMPLE_CONTRIBUTIONS.filter((c) => Boolean(c.open_when_prompt)).length,
    photos: 0,
  },
};

export interface LandingPreviewNote {
  id: string;
  author: string;
  monthLabel: string;
  memory: string;
  wish: string;
  plan?: string;
  openWhenPrompt?: string;
  ornament: OrnamentVariant;
  messageFont: MessageFontKey;
  paperStyle: PaperStyleKey;
}

export const LANDING_PREVIEW_NOTES: readonly LandingPreviewNote[] = [
  {
    id: "preview-1",
    author: "Hannah",
    monthLabel: "Jan 2026",
    memory:
      "Trading book picks by the rainy cafe window over warm tea until the afternoon felt calm again.",
    wish: "Slower mornings and sunny light in your kitchen all through 2027.",
    plan: "Saturday cardamom buns on the park bench.",
    ornament: "crystal-bunny",
    messageFont: "handwritten",
    paperStyle: "strawberry-polka",
  },
  {
    id: "preview-2",
    author: "Devon",
    monthLabel: "Mar 2026",
    memory:
      "Your quiet hallway pep talk ten minutes before my spring presentation.",
    wish: "May 2027 return all the steady kindness you share.",
    openWhenPrompt: "Open this when you need a reminder",
    ornament: "sparkle-bear",
    messageFont: "diary",
    paperStyle: "cream-lined",
  },
  {
    id: "preview-3",
    author: "Priya",
    monthLabel: "May 2026",
    memory:
      "Planting basil and cherry tomatoes on the windowsill with soil all over the table.",
    wish: "Green windowsills and one joyful weekend trip somewhere new.",
    ornament: "golden-heart",
    messageFont: "rounded",
    paperStyle: "mint-grid",
  },
  {
    id: "preview-4",
    author: "Ari",
    monthLabel: "Feb 2026",
    memory:
      "Late-night movie marathon with way too many marshmallows in our hot cocoa.",
    wish: "Extra cozy nights off and warm laughter in 2027.",
    ornament: "hot-cocoa",
    messageFont: "handwritten",
    paperStyle: "peach-gingham",
  },
  {
    id: "preview-5",
    author: "Mina",
    monthLabel: "Jun 2026",
    memory:
      "Tasting lavender and pistachio truffles on the walk home from the neighborhood chocolatier.",
    wish: "Sweet surprises sneaking up on ordinary weekdays in 2027.",
    ornament: "velvet-choco-box",
    messageFont: "rounded",
    paperStyle: "cream-lined",
  },
  {
    id: "preview-6",
    author: "Claire",
    monthLabel: "Sep 2026",
    memory:
      "Leaving the secondhand bookshop with stacks we promised to trade before winter.",
    wish: "Curiosity, good stories, and peaceful weekends ahead.",
    ornament: "plush-teddy",
    messageFont: "storybook",
    paperStyle: "peach-gingham",
  },
  {
    id: "preview-7",
    author: "Owen",
    monthLabel: "Oct 2026",
    memory:
      "Finding that tiny cider stand right before dusk after taking the scenic wrong turn.",
    wish: "Clear trails and happy detours all through 2027.",
    plan: "Autumn cabin soup night.",
    ornament: "fairy-jar",
    messageFont: "storybook",
    paperStyle: "starry-night",
  },
  {
    id: "preview-8",
    author: "Noor",
    monthLabel: "Apr 2026",
    memory:
      "Our long April phone call that ended with both of us laughing until dinner.",
    wish: "Spacious days and small celebrations worth pausing for.",
    ornament: "strawberry-choco",
    messageFont: "neat",
    paperStyle: "mint-grid",
  },
  {
    id: "preview-9",
    author: "Sam",
    monthLabel: "Jul 2026",
    memory:
      "Chilled noodles and summer peaches at our July meadow sunset picnic.",
    wish: "Another bright summer of easy outdoor evenings.",
    ornament: "strawberry-cupcake",
    messageFont: "storybook",
    paperStyle: "strawberry-polka",
  },
  {
    id: "preview-10",
    author: "Leo",
    monthLabel: "Aug 2026",
    memory:
      "Snapping instant Polaroids at the boardwalk fair right as twilight switched on.",
    wish: "More golden-hour snapshots and lighthearted trips in 2027.",
    ornament: "mini-polaroid",
    messageFont: "handwritten",
    paperStyle: "starry-night",
  },
  {
    id: "preview-11",
    author: "Secret",
    monthLabel: "Nov 2026",
    memory:
      "Staying after the community workshop to stack chairs and pack supplies in the chill.",
    wish: "A gentle, steady 2027 surrounded by friends who show up for you.",
    ornament: "love-letter",
    messageFont: "diary",
    paperStyle: "cream-lined",
  },
  {
    id: "preview-12",
    author: "Martin",
    monthLabel: "Dec 2026",
    memory:
      "Teaching your cousin to fold paper stars until we filled an entire glowing bowl.",
    wish: "Warm rooms and sweet new doors opening all through 2027.",
    ornament: "shooting-star",
    messageFont: "storybook",
    paperStyle: "peach-gingham",
  },
];
