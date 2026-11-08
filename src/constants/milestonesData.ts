import type { MilestoneDefinition } from '../types';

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

export const MILESTONES_CATALOG: MilestoneDefinition[] = [
  // =========================================================================
  // 2 MONTHS (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-2m-soc-1',
    ageMonthTier: 2,
    ageTierLabel: '2 Months',
    category: 'social',
    title: 'Calms when spoken to or picked up',
    description: 'Baby responds to parent voice or soothing touch.',
  },
  {
    id: 'm-2m-soc-2',
    ageMonthTier: 2,
    ageTierLabel: '2 Months',
    category: 'social',
    title: 'Looks at your face',
    description: 'Directs gaze at caregiver face with visual interest.',
  },
  {
    id: 'm-2m-soc-3',
    ageMonthTier: 2,
    ageTierLabel: '2 Months',
    category: 'social',
    title: 'Smiles when you talk or smile at them',
    description:
      'First responsive social smiles appear in response to human engagement.',
    redFlagWarning:
      'Consult pediatrician if baby does not smile at people by 2 months.',
  },
  {
    id: 'm-2m-lang-1',
    ageMonthTier: 2,
    ageTierLabel: '2 Months',
    category: 'language',
    title: 'Makes sounds other than crying',
    description:
      'Begins cooing with pleasant vowel sounds like "ooh" and "aah".',
  },
  {
    id: 'm-2m-lang-2',
    ageMonthTier: 2,
    ageTierLabel: '2 Months',
    category: 'language',
    title: 'Reacts to loud sounds',
    description:
      'Startles, blinks, cries, or turns slightly toward sudden noises.',
    redFlagWarning: 'Consult doctor if baby does not react to loud noises.',
  },
  {
    id: 'm-2m-cog-1',
    ageMonthTier: 2,
    ageTierLabel: '2 Months',
    category: 'cognitive',
    title: 'Watches you as you move',
    description:
      'Tracks moving human faces smoothly with both eyes across midline.',
    redFlagWarning:
      'Consult doctor if baby cannot visually follow moving objects.',
  },
  {
    id: 'm-2m-cog-2',
    ageMonthTier: 2,
    ageTierLabel: '2 Months',
    category: 'cognitive',
    title: 'Looks at a toy for several seconds',
    description:
      'Maintains sustained visual attention on high-contrast objects.',
  },
  {
    id: 'm-2m-mot-1',
    ageMonthTier: 2,
    ageTierLabel: '2 Months',
    category: 'motor',
    title: 'Holds head up when on tummy',
    description: 'Lifts head 45 degrees during tummy time.',
    redFlagWarning:
      'Consult pediatrician if head lags completely with no tummy push-up.',
  },
  {
    id: 'm-2m-mot-2',
    ageMonthTier: 2,
    ageTierLabel: '2 Months',
    category: 'motor',
    title: 'Moves both arms and both legs',
    description: 'Bilateral symmetrical limb movements when lying on back.',
    redFlagWarning:
      'Consult doctor if baby consistently favors one side of body.',
  },
  {
    id: 'm-2m-mot-3',
    ageMonthTier: 2,
    ageTierLabel: '2 Months',
    category: 'motor',
    title: 'Opens hands briefly',
    description: 'Fists relax out of tight neonatal grasp reflex periodically.',
  },

  // =========================================================================
  // 4 MONTHS (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-4m-soc-1',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'social',
    title: 'Smiles on own to get attention',
    description:
      'Spontaneously initiates smile to draw caregivers into interaction.',
  },
  {
    id: 'm-4m-soc-2',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'social',
    title: 'Chuckles or laughs',
    description: 'Baby chuckles when tickled or played with playfully.',
  },
  {
    id: 'm-4m-soc-3',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'social',
    title: 'Looks at you, moves or sounds to get/keep attention',
    description:
      'Uses active vocalizations and body wiggles to sustain contact.',
  },
  {
    id: 'm-4m-lang-1',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'language',
    title: 'Makes sounds back when talked to',
    description: 'Vocal turn-taking in responsive "conversations".',
  },
  {
    id: 'm-4m-lang-2',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'language',
    title: 'Turns head toward the sound of your voice',
    description: 'Auditory localization to familiar voices across the room.',
    redFlagWarning:
      'Consult pediatrician if infant does not turn toward voices.',
  },
  {
    id: 'm-4m-cog-1',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'cognitive',
    title: 'Opens mouth for breast or bottle when hungry',
    description: 'Anticipates feeding when seeing familiar bottle or breast.',
  },
  {
    id: 'm-4m-cog-2',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'cognitive',
    title: 'Looks at own hands with interest',
    description: 'Discovers and inspects own fingers in midline play.',
  },
  {
    id: 'm-4m-mot-1',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'motor',
    title: 'Holds head steady without support when held',
    description:
      'Stable vertical head control with no bobbing when held upright.',
    redFlagWarning:
      'Consult doctor if head remains floppy or unstable at 4 months.',
  },
  {
    id: 'm-4m-mot-2',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'motor',
    title: 'Holds a toy when put in hand',
    description: 'Retains rattle or toy placed in palm for several seconds.',
  },
  {
    id: 'm-4m-mot-3',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'motor',
    title: 'Pushes up onto forearms on tummy',
    description: 'Propped weight-bearing on elbows during tummy time.',
  },
  {
    id: 'm-4m-mot-4',
    ageMonthTier: 4,
    ageTierLabel: '4 Months',
    category: 'motor',
    title: 'Brings hands to mouth',
    description: 'Coordinated hand-to-mouth exploration in midline.',
  },

  // =========================================================================
  // 6 MONTHS (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-6m-soc-1',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'social',
    title: 'Knows familiar people',
    description:
      'Differentiates parents and caregivers from unfamiliar strangers.',
  },
  {
    id: 'm-6m-soc-2',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'social',
    title: 'Likes to look at self in a mirror',
    description: 'Smiles and pats mirror reflection with curiosity.',
  },
  {
    id: 'm-6m-soc-3',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'social',
    title: 'Laughs out loud',
    description: 'Spontaneous robust belly laughs during play.',
    redFlagWarning:
      'Consult pediatrician if infant shows no social affection or smiles.',
  },
  {
    id: 'm-6m-lang-1',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'language',
    title: 'Takes turns making sounds with you',
    description: 'Pauses when you speak, then responds with vocalizations.',
  },
  {
    id: 'm-6m-lang-2',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'language',
    title: 'Blows "raspberries" (makes bubbles with saliva)',
    description: 'Explores oral motor vibration and lip pressure.',
  },
  {
    id: 'm-6m-lang-3',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'language',
    title: 'Makes squealing noises',
    description: 'Vocal pitch modulation expressing pleasure or excitement.',
  },
  {
    id: 'm-6m-cog-1',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'cognitive',
    title: 'Puts things in mouth to explore them',
    description: 'Primary oral sensory exploration of clean safe toys.',
  },
  {
    id: 'm-6m-cog-2',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'cognitive',
    title: 'Reaches to grab a toy they want',
    description: 'Intentional purposeful arm extension toward desired object.',
    redFlagWarning: 'Consult doctor if baby does not reach for objects.',
  },
  {
    id: 'm-6m-cog-3',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'cognitive',
    title: 'Closes lips to show not hungry anymore',
    description: 'Communicates satiety by turning head or sealing lips.',
  },
  {
    id: 'm-6m-mot-1',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'motor',
    title: 'Rolls from tummy to back',
    description: 'Body rotation from prone onto supine position.',
  },
  {
    id: 'm-6m-mot-2',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'motor',
    title: 'Pushes up with straight arms when on tummy',
    description:
      'Full palm weight-bearing with extended elbows on prone surface.',
  },
  {
    id: 'm-6m-mot-3',
    ageMonthTier: 6,
    ageTierLabel: '6 Months',
    category: 'motor',
    title: 'Leans on hands to support self when sitting',
    description: 'Tripod sitting with hands propped forward between legs.',
    redFlagWarning:
      'Consult pediatrician if infant cannot sit with hands propped.',
  },

  // =========================================================================
  // 9 MONTHS (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-9m-soc-1',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'social',
    title: 'Shy, clingy, or fearful around strangers',
    description:
      'Healthy stranger awareness and attachment to primary caregivers.',
  },
  {
    id: 'm-9m-soc-2',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'social',
    title: 'Shows multiple facial expressions',
    description:
      'Clearly displays happy, sad, surprised, and mad facial affect.',
  },
  {
    id: 'm-9m-soc-3',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'social',
    title: 'Reacts when you leave',
    description: 'Looks, reaches, or fusses when primary caregiver steps away.',
  },
  {
    id: 'm-9m-soc-4',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'social',
    title: 'Smiles or laughs when playing peek-a-boo',
    description:
      'Understands object permanence play and anticipates revelation.',
  },
  {
    id: 'm-9m-lang-1',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'language',
    title: 'Makes sounds like "mamamama" and "babababa"',
    description:
      'Reduplicated canonical babbling combining consonants and vowels.',
    redFlagWarning:
      'Consult pediatrician if infant does not babble consonants.',
  },
  {
    id: 'm-9m-lang-2',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'language',
    title: 'Lifts arms up to be picked up',
    description: 'Expresses physical intent using coordinated body gesture.',
  },
  {
    id: 'm-9m-lang-3',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'language',
    title: 'Looks when you call their name',
    description: 'Consistently turns to orient toward own name.',
    redFlagWarning:
      'Consult pediatrician if child does not respond to own name.',
  },
  {
    id: 'm-9m-cog-1',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'cognitive',
    title: 'Looks for objects dropped out of sight',
    description:
      'Tracks dropped toy over high-chair tray to floor (object permanence).',
  },
  {
    id: 'm-9m-cog-2',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'cognitive',
    title: 'Bangs two things together',
    description:
      'Bilateral midline clapping or clattering two blocks together.',
  },
  {
    id: 'm-9m-mot-1',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'motor',
    title: 'Gets to a sitting position on own',
    description:
      'Transitions smoothly from lying or crawling into seated posture.',
  },
  {
    id: 'm-9m-mot-2',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'motor',
    title: 'Moves things from one hand to the other hand',
    description: 'Cross-midline bilateral transfer of small toys.',
  },
  {
    id: 'm-9m-mot-3',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'motor',
    title: 'Uses fingers to "rake" food toward self',
    description: 'Coarse radial-palmar grasp pulling finger foods closer.',
  },
  {
    id: 'm-9m-mot-4',
    ageMonthTier: 9,
    ageTierLabel: '9 Months',
    category: 'motor',
    title: 'Sits without support',
    description:
      'Stable independent sitting with hands free to play with toys.',
    redFlagWarning:
      'Consult pediatrician if child cannot sit steadily without support.',
  },

  // =========================================================================
  // 12 MONTHS / 1 YEAR (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-12m-soc-1',
    ageMonthTier: 12,
    ageTierLabel: '12 Months',
    category: 'social',
    title: 'Plays games with you, like pat-a-cake',
    description: 'Enjoys interactive reciprocal social games with caregivers.',
  },
  {
    id: 'm-12m-lang-1',
    ageMonthTier: 12,
    ageTierLabel: '12 Months',
    category: 'language',
    title: 'Waves "bye-bye"',
    description: 'Uses symbolic social gesture independently or on cue.',
    redFlagWarning:
      'Consult pediatrician if child does not use gestures like waving.',
  },
  {
    id: 'm-12m-lang-2',
    ageMonthTier: 12,
    ageTierLabel: '12 Months',
    category: 'language',
    title: 'Calls parent "mama" or "dada"',
    description: 'Uses specific name applied directly to the correct parent.',
  },
  {
    id: 'm-12m-lang-3',
    ageMonthTier: 12,
    ageTierLabel: '12 Months',
    category: 'language',
    title: 'Understands "no"',
    description: 'Pauses briefly or looks up when told "no".',
  },
  {
    id: 'm-12m-cog-1',
    ageMonthTier: 12,
    ageTierLabel: '12 Months',
    category: 'cognitive',
    title: 'Puts something in a container (like block in cup)',
    description: 'Demonstrates containment concept and voluntary release.',
  },
  {
    id: 'm-12m-cog-2',
    ageMonthTier: 12,
    ageTierLabel: '12 Months',
    category: 'cognitive',
    title: 'Looks for things they see you hide',
    description: 'Actively removes cloth or cup covering a hidden toy.',
  },
  {
    id: 'm-12m-mot-1',
    ageMonthTier: 12,
    ageTierLabel: '12 Months',
    category: 'motor',
    title: 'Pulls up to stand',
    description:
      'Uses sofa or table edge to rise into stable upright standing.',
    redFlagWarning:
      'Consult doctor if child cannot bear weight on legs or pull to stand.',
  },
  {
    id: 'm-12m-mot-2',
    ageMonthTier: 12,
    ageTierLabel: '12 Months',
    category: 'motor',
    title: 'Walks holding on to furniture ("cruising")',
    description: 'Side-stepping along couches and low tables.',
  },
  {
    id: 'm-12m-mot-3',
    ageMonthTier: 12,
    ageTierLabel: '12 Months',
    category: 'motor',
    title: 'Drinks from cup without lid as you hold it',
    description: 'Coordinates lip seal and swallow from open cup.',
  },
  {
    id: 'm-12m-mot-4',
    ageMonthTier: 12,
    ageTierLabel: '12 Months',
    category: 'motor',
    title: 'Picks up small food with thumb and pointer finger',
    description: 'Fine neat pincer grasp for cheerios or pea-sized foods.',
  },

  // =========================================================================
  // 15 MONTHS (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-15m-soc-1',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'social',
    title: 'Copies other children while playing',
    description:
      'Imitates actions (e.g. takes blocks out of box when other child does).',
  },
  {
    id: 'm-15m-soc-2',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'social',
    title: 'Shows affection with hugs, cuddles, or kisses',
    description: 'Approaches loved ones with affectionate body contact.',
  },
  {
    id: 'm-15m-soc-3',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'social',
    title: 'Claps hands when excited',
    description: 'Bilateral celebration of personal achievement or song.',
  },
  {
    id: 'm-15m-lang-1',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'language',
    title: 'Tries to say one or two words besides mama/dada',
    description: 'Early spoken words like "ba" for ball, "dog", or "more".',
    redFlagWarning:
      'Consult pediatrician if toddler has no words by 15 months.',
  },
  {
    id: 'm-15m-lang-2',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'language',
    title: 'Looks at familiar object when you name it',
    description:
      'Receptive identification of familiar objects (e.g. "Where is blanket?").',
  },
  {
    id: 'm-15m-lang-3',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'language',
    title: 'Follows directions given with both gesture and words',
    description: 'Responds when parent points and says "Give me the ball".',
  },
  {
    id: 'm-15m-lang-4',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'language',
    title: 'Points to ask for something or get help',
    description:
      'Proto-imperative pointing toward desired high-shelf toy or snack.',
    redFlagWarning:
      'Consult pediatrician if toddler never points to ask for things.',
  },
  {
    id: 'm-15m-cog-1',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'cognitive',
    title: 'Tries to use things the right way',
    description: 'Attempts to use phone, hairbrush, or cup properly.',
  },
  {
    id: 'm-15m-cog-2',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'cognitive',
    title: 'Stacks at least two small objects',
    description:
      'Balances one block directly on top of another without it toppling.',
  },
  {
    id: 'm-15m-mot-1',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'motor',
    title: 'Takes a few steps on own',
    description:
      'Independent bipedal steps without holding on to hands or furniture.',
    redFlagWarning: 'Consult doctor if toddler cannot stand independently.',
  },
  {
    id: 'm-15m-mot-2',
    ageMonthTier: 15,
    ageTierLabel: '15 Months',
    category: 'motor',
    title: 'Uses fingers to feed self some food',
    description: 'Self-directed feeding of small cut bites into mouth.',
  },

  // =========================================================================
  // 18 MONTHS (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-18m-soc-1',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'social',
    title: 'Moves away to explore, but looks back for you',
    description:
      'Uses parent as secure emotional base while investigating room.',
  },
  {
    id: 'm-18m-soc-2',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'social',
    title: 'Points to show you something interesting',
    description:
      'Joint attention (e.g. points at airplane in sky to share interest).',
    redFlagWarning:
      'Consult pediatrician if child does not point to show interesting things.',
  },
  {
    id: 'm-18m-soc-3',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'social',
    title: 'Puts hands out for you to wash them',
    description: 'Cooperates actively with hygiene routines.',
  },
  {
    id: 'm-18m-soc-4',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'social',
    title: 'Looks at a few pages in a book with you',
    description: 'Shares joint visual engagement while turning pages.',
  },
  {
    id: 'm-18m-lang-1',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'language',
    title: 'Tries to say 3 or more words besides mama/dada',
    description: 'Vocabulary expands to label everyday objects and requests.',
    redFlagWarning:
      'Consult pediatrician if child has fewer than 6 words at 18 months.',
  },
  {
    id: 'm-18m-lang-2',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'language',
    title: 'Follows 1-step directions without gestures',
    description:
      'Understands verbal command like "Give me the toy" without pointing.',
  },
  {
    id: 'm-18m-cog-1',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'cognitive',
    title: 'Copies you doing chores, like sweeping or wiping',
    description: 'Imitative domestic roleplay demonstrating functional memory.',
  },
  {
    id: 'm-18m-cog-2',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'cognitive',
    title: 'Plays with toys in a simple way (e.g. pushes car)',
    description: 'Drives car forward or rolls ball intentionally.',
  },
  {
    id: 'm-18m-mot-1',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'motor',
    title: 'Walks without holding on to anyone or anything',
    description: 'Stable independent walking across flat surfaces.',
    redFlagWarning:
      'Consult doctor if child cannot walk independently by 18 months.',
  },
  {
    id: 'm-18m-mot-2',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'motor',
    title: 'Scribbles with a crayon or pencil',
    description: 'Spontaneous palmar grasp marks on paper.',
  },
  {
    id: 'm-18m-mot-3',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'motor',
    title: 'Climbs on and off couch or chair without help',
    description: 'Coordinates body elevation onto low furniture safely.',
  },
  {
    id: 'm-18m-mot-4',
    ageMonthTier: 18,
    ageTierLabel: '18 Months',
    category: 'motor',
    title: 'Feeds self with a spoon (some spills)',
    description: 'Brings loaded spoon to mouth successfully.',
  },

  // =========================================================================
  // 24 MONTHS / 2 YEARS (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-24m-soc-1',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'social',
    title: 'Notices when others are hurt or upset',
    description:
      'Pauses or looks sad when another child or parent cries (early empathy).',
  },
  {
    id: 'm-24m-soc-2',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'social',
    title: 'Looks at your face to see how to react',
    description: 'Social referencing in ambiguous or new situations.',
  },
  {
    id: 'm-24m-lang-1',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'language',
    title: 'Points to things in a book when you ask',
    description: 'Points accurately when asked "Where is the doggie?".',
  },
  {
    id: 'm-24m-lang-2',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'language',
    title: 'Says at least two words together',
    description: 'Phrases like "More milk", "Big car", or "Go bye-bye".',
    redFlagWarning:
      'Consult pediatrician if child does not use 2-word meaningful phrases.',
  },
  {
    id: 'm-24m-lang-3',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'language',
    title: 'Points to at least two body parts when asked',
    description: 'Identifies nose, eyes, tummy, or feet accurately on request.',
  },
  {
    id: 'm-24m-lang-4',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'language',
    title: 'Uses more gestures than waving and pointing',
    description: 'Blows kisses, nods yes, or shrugs shoulders.',
  },
  {
    id: 'm-24m-cog-1',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'cognitive',
    title: 'Holds something in one hand while using other hand',
    description:
      'Bimanual coordination (holds bowl steady while stirring or scooping).',
  },
  {
    id: 'm-24m-cog-2',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'cognitive',
    title: 'Tries to use switches, knobs, or buttons on toys',
    description:
      'Mechanical exploration of cause-and-effect interactive objects.',
  },
  {
    id: 'm-24m-cog-3',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'cognitive',
    title: 'Plays with more than one toy at same time',
    description: 'Puts plastic food into a toy pot or onto a plate.',
  },
  {
    id: 'm-24m-mot-1',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'motor',
    title: 'Kicks a ball forward',
    description: 'Balances briefly on one foot to swing and kick.',
  },
  {
    id: 'm-24m-mot-2',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'motor',
    title: 'Runs smoothly',
    description: 'Changes direction at speed with few falls.',
  },
  {
    id: 'm-24m-mot-3',
    ageMonthTier: 24,
    ageTierLabel: '2 Years',
    category: 'motor',
    title: 'Walks up a few stairs with or without help',
    description: 'Ascends stairs putting both feet on each step.',
  },

  // =========================================================================
  // 30 MONTHS / 2.5 YEARS (CDC / AAP Official Checklist)
  // =========================================================================
  {
    id: 'm-30m-soc-1',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'social',
    title: 'Plays next to other children and joins in play',
    description: 'Parallel and associative play alongside peers.',
  },
  {
    id: 'm-30m-soc-2',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'social',
    title: 'Shows you what they can do by saying "Look at me!"',
    description: 'Displays pride and seeks caregiver validation.',
  },
  {
    id: 'm-30m-soc-3',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'social',
    title: 'Follows simple routines like cleanup',
    description:
      'Participates in putting toys away when told "time to clean up".',
  },
  {
    id: 'm-30m-lang-1',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'language',
    title: 'Says about 50 words',
    description:
      'Spoken expressive vocabulary reaches 50 or more unique words.',
    redFlagWarning: 'Consult pediatrician if child speaks fewer than 50 words.',
  },
  {
    id: 'm-30m-lang-2',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'language',
    title: 'Combines words with action verbs',
    description: 'Phrases like "Doggie run", "Baby cry", or "Daddy eat".',
  },
  {
    id: 'm-30m-lang-3',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'language',
    title: 'Uses words like "I", "me", or "we"',
    description: 'Early self-referential pronouns.',
  },
  {
    id: 'm-30m-cog-1',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'cognitive',
    title: 'Uses objects to pretend',
    description: 'Feeds a wooden block to a stuffed bear as pretend food.',
  },
  {
    id: 'm-30m-cog-2',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'cognitive',
    title: 'Follows 2-step instructions',
    description: 'e.g. "Put the ball down and close the door".',
    redFlagWarning:
      'Consult doctor if child cannot follow simple two-step instructions.',
  },
  {
    id: 'm-30m-cog-3',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'cognitive',
    title: 'Knows at least one color',
    description: 'Points to or names red, blue, or green correctly.',
  },
  {
    id: 'm-30m-mot-1',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'motor',
    title: 'Uses hands to twist doorknobs or unscrew lids',
    description: 'Rotational wrist and forearm mobility.',
  },
  {
    id: 'm-30m-mot-2',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'motor',
    title: 'Takes off loose clothes by self',
    description:
      'Slips off jacket, unzipped coat, or loose pants independently.',
  },
  {
    id: 'm-30m-mot-3',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'motor',
    title: 'Jumps off the ground with both feet',
    description: 'Simultaneous two-foot clearance from floor.',
  },
  {
    id: 'm-30m-mot-4',
    ageMonthTier: 30,
    ageTierLabel: '30 Months',
    category: 'motor',
    title: 'Turns book pages one at a time',
    description: 'Individual finger dexterity turning paper pages.',
  },

  // =========================================================================
  // 36 MONTHS / 3 YEARS (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-36m-soc-1',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'social',
    title: 'Calms down within 10 minutes of drop-off',
    description: 'Recovers from caregiver separation at daycare or preschool.',
  },
  {
    id: 'm-36m-soc-2',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'social',
    title: 'Notices other children and joins in play',
    description: 'Actively approaches peers to participate in common game.',
  },
  {
    id: 'm-36m-lang-1',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'language',
    title: 'Has conversational exchanges with at least 2 turns',
    description: 'Back-and-forth dialogue maintaining a common topic.',
  },
  {
    id: 'm-36m-lang-2',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'language',
    title: 'Asks "who", "what", "where", or "why" questions',
    description: 'Inquisitive verbal curiosity about world.',
  },
  {
    id: 'm-36m-lang-3',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'language',
    title: 'Says first name when asked',
    description: 'Clear self-identification on prompt.',
  },
  {
    id: 'm-36m-lang-4',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'language',
    title: 'Speaks clearly enough for family to understand 75% of time',
    description: 'Intelligible multi-word sentences to familiar listeners.',
    redFlagWarning:
      'Consult speech pediatrician if speech is slurred or unintelligible.',
  },
  {
    id: 'm-36m-cog-1',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'cognitive',
    title: 'Draws a circle when shown how',
    description: 'Copies closed continuous circular line with crayon.',
  },
  {
    id: 'm-36m-cog-2',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'cognitive',
    title: 'Avoids touching hot objects when warned',
    description: 'Understands basic safety hazards like hot stove or iron.',
  },
  {
    id: 'm-36m-cog-3',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'cognitive',
    title: 'Strings items together like large beads or pasta',
    description: 'Fine motor threading through holes.',
  },
  {
    id: 'm-36m-mot-1',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'motor',
    title: 'Pedals a tricycle or three-wheel scooter',
    description: 'Alternating foot push propulsion on pedals.',
  },
  {
    id: 'm-36m-mot-2',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'motor',
    title: 'Walks up stairs alternating feet',
    description: 'One foot per step going up stairs.',
    redFlagWarning:
      'Consult pediatrician if child falls constantly or struggles on stairs.',
  },
  {
    id: 'm-36m-mot-3',
    ageMonthTier: 36,
    ageTierLabel: '3 Years',
    category: 'motor',
    title: 'Puts on some clothes by self',
    description: 'Pulls on loose t-shirt or elastic-waist shorts.',
  },

  // =========================================================================
  // 48 MONTHS / 4 YEARS (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-48m-soc-1',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'social',
    title: 'Pretends to be something else during play',
    description:
      'Role-plays complex characters (teacher, superhero, doctor, animal).',
  },
  {
    id: 'm-48m-soc-2',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'social',
    title: 'Comforts others who are hurt or sad',
    description: 'Offers hug, toy, or sympathetic words to a crying friend.',
  },
  {
    id: 'm-48m-soc-3',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'social',
    title: 'Changes behavior based on location',
    description:
      'Understands indoor library voice versus outdoor playground running.',
  },
  {
    id: 'm-48m-lang-1',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'language',
    title: 'Says sentences with 4 or more words',
    description: 'Grammatically connected complex sentences.',
  },
  {
    id: 'm-48m-lang-2',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'language',
    title: 'Talks about at least one thing from their day',
    description: 'Narrative recall of a preschool event or visit to park.',
  },
  {
    id: 'm-48m-lang-3',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'language',
    title: 'Sings songs or recites rhymes from memory',
    description: 'Recalls nursery rhymes or theme songs accurately.',
  },
  {
    id: 'm-48m-cog-1',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'cognitive',
    title: 'Names multiple colors correctly',
    description: 'Identifies red, yellow, blue, green, and orange.',
  },
  {
    id: 'm-48m-cog-2',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'cognitive',
    title: 'Draws a person with 3 or more body parts',
    description: 'Includes head, legs, arms, or facial features in drawing.',
  },
  {
    id: 'm-48m-cog-3',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'cognitive',
    title: 'Holds pencil between fingers and thumb',
    description: 'Mature tripod or pincer grip, not an immature palmar fist.',
  },
  {
    id: 'm-48m-mot-1',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'motor',
    title: 'Catches a large ball most of the time',
    description: 'Catches bounced 8-inch playground ball with both arms.',
  },
  {
    id: 'm-48m-mot-2',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'motor',
    title: 'Hops on one foot',
    description: 'Balances and hops forward on one foot without falling.',
    redFlagWarning:
      'Consult pediatrician if child cannot jump or hop in place.',
  },
  {
    id: 'm-48m-mot-3',
    ageMonthTier: 48,
    ageTierLabel: '4 Years',
    category: 'motor',
    title: 'Unbuttons buttons on clothing',
    description: 'Manipulates button through buttonhole independently.',
  },

  // =========================================================================
  // 60 MONTHS / 5 YEARS (CDC / AAP Revised)
  // =========================================================================
  {
    id: 'm-60m-soc-1',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'social',
    title: 'Follows rules and takes turns in games',
    description: 'Plays simple board games or team tag following agreed rules.',
  },
  {
    id: 'm-60m-soc-2',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'social',
    title: 'Does simple household chores',
    description: 'Matches socks, clears dinner plate, or feeds family pet.',
  },
  {
    id: 'm-60m-soc-3',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'social',
    title: 'Wants to please friends and be like them',
    description: 'Shows social conformity and peer group attachment.',
  },
  {
    id: 'm-60m-lang-1',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'language',
    title: 'Tells a simple story with full sentences',
    description: 'Beginning, middle, and end structure in personal stories.',
  },
  {
    id: 'm-60m-lang-2',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'language',
    title: 'Uses future tense correctly',
    description: 'e.g. "Tomorrow we will go to the zoo with Grandma".',
  },
  {
    id: 'm-60m-lang-3',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'language',
    title: 'Speaks clearly with minimal mispronunciations',
    description: 'Strangers understand 100% of child words without translator.',
    redFlagWarning:
      'Consult doctor if child speech is hard to understand for strangers.',
  },
  {
    id: 'm-60m-cog-1',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'cognitive',
    title: 'Counts to 10 or higher',
    description: 'Rote counting and one-to-one object correspondence.',
  },
  {
    id: 'm-60m-cog-2',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'cognitive',
    title: 'Names some written numbers between 1 and 5',
    description: 'Visual recognition of printed numerals.',
  },
  {
    id: 'm-60m-cog-3',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'cognitive',
    title: 'Writes some letters in their own name',
    description: 'Recognizable grapheme formation for first name.',
  },
  {
    id: 'm-60m-cog-4',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'cognitive',
    title: 'Pays attention for 5 to 10 minutes on an activity',
    description: 'Sustained focus on drawing, building, or story reading.',
    redFlagWarning:
      'Consult pediatrician if child cannot focus for more than 5 minutes.',
  },
  {
    id: 'm-60m-mot-1',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'motor',
    title: 'Buttons and unbuttons clothing',
    description: 'Independent dressing including front buttoning.',
  },
  {
    id: 'm-60m-mot-2',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'motor',
    title: 'Balances on one foot for 10 seconds',
    description: 'Unipedal static balance without stumbling.',
  },
  {
    id: 'm-60m-mot-3',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'motor',
    title: 'Uses fork, spoon, and table knife',
    description: 'Cuts soft food like bananas and uses utensils proficiently.',
  },
  {
    id: 'm-60m-mot-4',
    ageMonthTier: 60,
    ageTierLabel: '5 Years',
    category: 'motor',
    title: 'Swings on playground swing by pumping legs',
    description:
      'Rhythmic coordination of knee extension and flexion on swing.',
    redFlagWarning:
      'Consult pediatrician if child loses previously acquired motor or verbal skills.',
  },
];
