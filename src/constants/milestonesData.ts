import type { MilestoneCategory, MilestoneDefinition } from '../types';

export const AGE_TIERS = [
  { months: 2, label: '2 Months' },
  { months: 4, label: '4 Months' },
  { months: 6, label: '6 Months' },
  { months: 9, label: '9 Months' },
  { months: 12, label: '12 Months' },
  { months: 15, label: '15 Months' },
  { months: 18, label: '18 Months' },
  { months: 24, label: '2 Years' },
  { months: 30, label: '30 Months' },
  { months: 36, label: '3 Years' },
  { months: 48, label: '4 Years' },
  { months: 60, label: '5 Years' },
];

const TIER_LABEL: Record<number, string> = Object.fromEntries(
  AGE_TIERS.map((t) => [t.months, t.label]),
);

type MilestoneRow = [
  id: string,
  months: number,
  category: MilestoneCategory,
  title: string,
  description: string,
  redFlagWarning?: string,
];

// Official CDC & AAP 2022 developmental milestones (written in everyday parent language)
const RAW_MILESTONES: MilestoneRow[] = [
  // 2 Months
  ['m-2m-soc-1', 2, 'social', 'Calms down when spoken to or picked up', 'Responds to your voice or gentle touch.'],
  ['m-2m-soc-2', 2, 'social', 'Looks at your face', 'Makes eye contact and watches you closely.'],
  ['m-2m-soc-3', 2, 'social', 'Smiles when you talk or smile', 'First real social smiles in response to you.', 'Check with your doctor if baby does not smile at people by 2 months.'],
  ['m-2m-lang-1', 2, 'language', 'Makes sounds other than crying', 'Starts cooing with soft sounds like "ooh" and "aah".'],
  ['m-2m-lang-2', 2, 'language', 'Reacts to loud sounds', 'Startles, blinks, or turns toward sudden noises.', 'Check with your doctor if baby does not react to loud sounds.'],
  ['m-2m-cog-1', 2, 'cognitive', 'Watches you as you move', 'Follows your face smoothly with both eyes.', 'Check with your doctor if baby does not follow moving things.'],
  ['m-2m-cog-2', 2, 'cognitive', 'Looks at a toy for several seconds', 'Focuses on bright or high-contrast toys.'],
  ['m-2m-mot-1', 2, 'motor', 'Holds head up during tummy time', 'Lifts head up while lying on their tummy.', 'Check with your doctor if baby cannot lift their head during tummy time.'],
  ['m-2m-mot-2', 2, 'motor', 'Moves both arms and both legs', 'Kicks and moves arms evenly on both sides.'],
  ['m-2m-mot-3', 2, 'motor', 'Opens hands briefly', 'Begins relaxing tightly closed fists.'],

  // 4 Months
  ['m-4m-soc-1', 4, 'social', 'Smiles on their own to get your attention', 'Smiles spontaneously to start interacting with you.'],
  ['m-4m-soc-2', 4, 'social', 'Chuckles when you try to make them laugh', 'Early giggles and happy sounds during play.'],
  ['m-4m-lang-1', 4, 'language', 'Makes sounds like "oooo" and "aahh"', 'Coos back when you talk to them.', 'Check with your doctor if baby makes no cooing sounds by 4 months.'],
  ['m-4m-lang-2', 4, 'language', 'Turns head toward your voice', 'Looks toward familiar voices across the room.'],
  ['m-4m-cog-1', 4, 'cognitive', 'Opens mouth when seeing breast or bottle', 'Knows feeding time is starting.'],
  ['m-4m-cog-2', 4, 'cognitive', 'Looks at their hands with interest', 'Discovers and watches their own hands.'],
  ['m-4m-mot-1', 4, 'motor', 'Holds head steady without support', 'Keeps head steady when held upright.', 'Check with your doctor if head still flops when held upright.'],
  ['m-4m-mot-2', 4, 'motor', 'Holds a toy placed in their hand', 'Grasps and shakes a light rattle or toy.'],
  ['m-4m-mot-3', 4, 'motor', 'Pushes up onto elbows on tummy', 'Lifts chest off the floor during tummy time.'],

  // 6 Months
  ['m-6m-soc-1', 6, 'social', 'Knows familiar people', 'Recognizes parents and close family members.'],
  ['m-6m-soc-2', 6, 'social', 'Likes looking at themselves in a mirror', 'Smiles and reacts to their reflection.'],
  ['m-6m-lang-1', 6, 'language', 'Takes turns making sounds with you', 'Early back-and-forth babbling play.'],
  ['m-6m-lang-2', 6, 'language', 'Squeals and blows raspberries', 'Plays with different sounds and pitches.'],
  ['m-6m-cog-1', 6, 'cognitive', 'Puts toys in mouth to explore', 'Explores safe objects with their mouth.'],
  ['m-6m-cog-2', 6, 'cognitive', 'Reaches to grab a toy they want', 'Purposefully reaches out for nearby toys.', 'Check with your doctor if baby does not reach for objects by 6 months.'],
  ['m-6m-mot-1', 6, 'motor', 'Rolls from tummy to back', 'Starts rolling over during floor time.', 'Check with your doctor if baby feels very stiff or very floppy.'],
  ['m-6m-mot-2', 6, 'motor', 'Pushes up with straight arms on tummy', 'Strong upper body push-ups during tummy time.'],
  ['m-6m-mot-3', 6, 'motor', 'Leans on hands to sit up', 'Uses hands for balance while sitting.'],

  // 9 Months
  ['m-9m-soc-1', 9, 'social', 'May be shy or clingy with strangers', 'Shows healthy attachment to familiar caregivers.'],
  ['m-9m-soc-2', 9, 'social', 'Looks when you call their name', 'Turns to look at you when they hear their name.', 'Check with your doctor if baby does not respond to their name by 9 months.'],
  ['m-9m-soc-3', 9, 'social', 'Smiles or laughs during peek-a-boo', 'Enjoys simple social games with you.'],
  ['m-9m-lang-1', 9, 'language', 'Babbles "mamamama" or "babababa"', 'Strings repeated sounds together.', 'Check with your doctor if baby is not babbling by 9 months.'],
  ['m-9m-lang-2', 9, 'language', 'Lifts arms up to be picked up', 'Uses gestures to tell you what they want.'],
  ['m-9m-cog-1', 9, 'cognitive', 'Looks for dropped objects', 'Looks down when a spoon or toy falls.'],
  ['m-9m-cog-2', 9, 'cognitive', 'Bangs two toys together', 'Plays with both hands at the same time.'],
  ['m-9m-mot-1', 9, 'motor', 'Gets into a sitting position alone', 'Moves from lying down to sitting up on their own.'],
  ['m-9m-mot-2', 9, 'motor', 'Sits without support', 'Sits steadily without needing pillows or hands.', 'Check with your doctor if baby cannot sit without support by 9 months.'],
  ['m-9m-mot-3', 9, 'motor', 'Passes toys from one hand to the other', 'Smoothly switches objects between hands.'],

  // 12 Months
  ['m-12m-soc-1', 12, 'social', 'Plays games like pat-a-cake', 'Joins in fun turn-taking games with you.'],
  ['m-12m-lang-1', 12, 'language', 'Waves "bye-bye"', 'Uses everyday gestures meaningfully.', 'Check with your doctor if child uses no gestures (waving, pointing) by 12 months.'],
  ['m-12m-lang-2', 12, 'language', 'Calls a parent "mama" or "dada"', 'Uses a specific word for a parent.'],
  ['m-12m-lang-3', 12, 'language', 'Understands "no"', 'Pauses briefly when you say "no".'],
  ['m-12m-cog-1', 12, 'cognitive', 'Puts things into a container', 'Drops blocks into a cup or bucket.'],
  ['m-12m-cog-2', 12, 'cognitive', 'Finds hidden toys', 'Looks under a blanket for a toy they saw you hide.'],
  ['m-12m-mot-1', 12, 'motor', 'Pulls up to stand', 'Uses a couch or table to pull up onto their feet.'],
  ['m-12m-mot-2', 12, 'motor', 'Walks while holding onto furniture', 'Cruises along the sofa or coffee table.'],
  ['m-12m-mot-3', 12, 'motor', 'Picks up small foods with thumb and finger', 'Uses a neat finger pinch for snacks like puffs.'],

  // 15 Months
  ['m-15m-soc-1', 15, 'social', 'Copies other children while playing', 'Watches and imitates other kids.'],
  ['m-15m-soc-2', 15, 'social', 'Shows you an object they like', 'Holds up a toy to share their excitement with you.', 'Check with your doctor if child rarely shares interest or eye contact.'],
  ['m-15m-lang-1', 15, 'language', 'Tries to say 1 or 2 words besides mama/dada', 'Uses word sounds like "ba" for ball.'],
  ['m-15m-lang-2', 15, 'language', 'Points to ask for something or get help', 'Points toward a snack or toy they want.'],
  ['m-15m-cog-1', 15, 'cognitive', 'Uses everyday items the right way', 'Holds a toy phone to ear or drinks from a cup.'],
  ['m-15m-cog-2', 15, 'cognitive', 'Stacks at least two small blocks', 'Begins building tiny towers.'],
  ['m-15m-mot-1', 15, 'motor', 'Takes a few steps on their own', 'Starts walking independently without holding on.'],
  ['m-15m-mot-2', 15, 'motor', 'Feeds themselves finger foods', 'Picks up and eats small bites on their own.'],

  // 18 Months
  ['m-18m-soc-1', 18, 'social', 'Explores nearby and checks back with you', 'Feels safe wandering a bit while keeping you in sight.'],
  ['m-18m-soc-2', 18, 'social', 'Points to show you something interesting', 'Points at a dog or airplane so you look too.', 'Check with your doctor if child does not point to show things by 18 months.'],
  ['m-18m-lang-1', 18, 'language', 'Tries to say 3 or more words besides mama/dada', 'Growing list of everyday words.', 'Check with your doctor if child has fewer than 3 words by 18 months.'],
  ['m-18m-lang-2', 18, 'language', 'Follows simple 1-step directions', 'Understands requests like "Give me the toy" without pointing.'],
  ['m-18m-cog-1', 18, 'cognitive', 'Copies you doing simple chores', 'Pretends to sweep or wipe a table like you.'],
  ['m-18m-cog-2', 18, 'cognitive', 'Plays with toys in a simple way', 'Pushes a toy car or rocks a doll.'],
  ['m-18m-mot-1', 18, 'motor', 'Walks without holding onto anything', 'Walks steadily on their own.', 'Check with your doctor if child is not walking alone by 18 months.'],
  ['m-18m-mot-2', 18, 'motor', 'Scribbles & drinks from an open cup', 'Holds a crayon to scribble and practices open cups.'],

  // 2 Years (24 Months)
  ['m-24m-soc-1', 24, 'social', 'Notices when others are hurt or upset', 'Pauses or looks concerned when someone cries.'],
  ['m-24m-soc-2', 24, 'social', 'Looks at your face to see how to react', 'Checks your expression in a new situation.'],
  ['m-24m-lang-1', 24, 'language', 'Puts 2 words together ("More milk")', 'Combines two words to express a thought.', 'Check with your doctor if child is not combining two words by age 2.'],
  ['m-24m-lang-2', 24, 'language', 'Points to pictures in a book when asked', 'Finds familiar animals or objects on a page.'],
  ['m-24m-cog-1', 24, 'cognitive', 'Uses both hands for a task', 'Holds a jar with one hand while taking off the lid.'],
  ['m-24m-cog-2', 24, 'cognitive', 'Plays with more than one toy together', 'Puts pretend food on a plate or drives a car into a garage.'],
  ['m-24m-mot-1', 24, 'motor', 'Kicks a ball and runs', 'Active running and kicking during play.'],
  ['m-24m-mot-2', 24, 'motor', 'Walks up a few stairs with or without help', 'Climbs steps while holding a hand or rail.'],

  // 30 Months
  ['m-30m-soc-1', 30, 'social', 'Plays next to other kids and sometimes with them', 'Enjoys being around other toddlers.'],
  ['m-30m-soc-2', 30, 'social', 'Follows simple routines when asked', 'Helps put toys away when it is clean-up time.'],
  ['m-30m-lang-1', 30, 'language', 'Says about 50 words', 'Uses many words for people, toys, and foods.', 'Check with your doctor if child says fewer than 50 words at 30 months.'],
  ['m-30m-lang-2', 30, 'language', 'Uses action words in short phrases', 'Says things like "Doggie run" or "Baby sleep".'],
  ['m-30m-cog-1', 30, 'cognitive', 'Uses imagination in pretend play', 'Pretends a block is food for a doll.'],
  ['m-30m-cog-2', 30, 'cognitive', 'Follows 2-step directions', 'e.g. "Put the toy down and close the door".'],
  ['m-30m-mot-1', 30, 'motor', 'Twists doorknobs or unscrews lids', 'Uses wrist twisting motions.'],
  ['m-30m-mot-2', 30, 'motor', 'Jumps off the ground with both feet', 'Hops with both feet leaving the floor together.'],

  // 3 Years (36 Months)
  ['m-36m-soc-1', 36, 'social', 'Calms down within 10 minutes after drop-off', 'Adjusts well when you leave them at daycare or with family.'],
  ['m-36m-soc-2', 36, 'social', 'Joins other children to play', 'Actively plays alongside and with friends.'],
  ['m-36m-lang-1', 36, 'language', 'Has short back-and-forth conversations', 'Chats with you for at least two exchanges.', 'Check with your doctor if speech is hard for family to understand by age 3.'],
  ['m-36m-lang-2', 36, 'language', 'Asks "who", "what", "where", or "why"', 'Curious about everything around them.'],
  ['m-36m-cog-1', 36, 'cognitive', 'Draws a circle when shown how', 'Copies simple shapes with a crayon.'],
  ['m-36m-cog-2', 36, 'cognitive', 'Avoids hot things when warned', 'Understands basic safety warnings.'],
  ['m-36m-mot-1', 36, 'motor', 'Strings large beads or pasta', 'Good finger control and hand-eye coordination.'],
  ['m-36m-mot-2', 36, 'motor', 'Puts on some clothes by themselves', 'Pulls on loose pants or a jacket.'],

  // 4 Years (48 Months)
  ['m-48m-soc-1', 48, 'social', 'Pretends to be someone else during play', 'Plays teacher, superhero, or animal characters.'],
  ['m-48m-soc-2', 48, 'social', 'Comforts others who are hurt or sad', 'Hugs or helps a crying friend.'],
  ['m-48m-lang-1', 48, 'language', 'Speaks in sentences of 4 or more words', 'Tells you about their day in full sentences.'],
  ['m-48m-lang-2', 48, 'language', 'Answers simple questions', 'Answers things like "What is a coat for?"'],
  ['m-48m-cog-1', 48, 'cognitive', 'Names a few colors', 'Knows basic colors like red, blue, and yellow.'],
  ['m-48m-cog-2', 48, 'cognitive', 'Draws a person with 3 or more body parts', 'Draws head, body, arms, or legs.'],
  ['m-48m-mot-1', 48, 'motor', 'Catches a large ball most of the time', 'Catches a tossed playground ball.'],
  ['m-48m-mot-2', 48, 'motor', 'Holds a crayon with fingers and thumb', 'No longer grips crayons in a closed fist.'],

  // 5 Years (60 Months)
  ['m-60m-soc-1', 60, 'social', 'Follows rules and takes turns in games', 'Plays simple board or group games fairly.'],
  ['m-60m-soc-2', 60, 'social', 'Helps with simple chores at home', 'Clears their plate or puts away shoes.'],
  ['m-60m-lang-1', 60, 'language', 'Tells a story with at least 2 events', 'Explains what happened first and next.'],
  ['m-60m-lang-2', 60, 'language', 'Recognizes or makes simple rhymes', 'Knows words like cat and hat rhyme.'],
  ['m-60m-cog-1', 60, 'cognitive', 'Counts to 10 and recognizes some numbers', 'Counts everyday objects up to 10.'],
  ['m-60m-cog-2', 60, 'cognitive', 'Writes some letters in their name', 'Starts practicing writing letters.'],
  ['m-60m-mot-1', 60, 'motor', 'Buttons some buttons and hops on one foot', 'Ready for kindergarten motor activities.'],
];

export const MILESTONES_CATALOG: MilestoneDefinition[] = RAW_MILESTONES.map(
  ([id, ageMonthTier, category, title, description, redFlagWarning]) => ({
    id,
    ageMonthTier,
    ageTierLabel: TIER_LABEL[ageMonthTier] || `${ageMonthTier} Months`,
    category,
    title,
    description,
    redFlagWarning,
  }),
);
