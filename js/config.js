// Until We Bloom: everything personal lives here.
// Names and memories are still placeholders.
window.UWB = window.UWB || {};

UWB.config = {
  title: 'Until We Bloom',
  subtitle: "The little life we've always dreamed of.",
  names: { you: 'Alex', her: 'PS' },
  // Real dates for the calendar (month 1-12, day).
  dates: {
    birthdays: { you: { month: 9, day: 25 }, her: { month: 6, day: 15 } },
    anniversary: { month: 3, day: 26, year: 2017 }
  },
  // What everyone says when you tap them.
  greetings: { you: 'Hi PS!', her: 'Hi Alex!', dogs: ['Woof!', 'Arf!'] },

  // Character looks. hairStyle: 'short' | 'longSwept' | 'long' | 'crop' | 'curly'
  // glasses: 'rect' | 'clear'. face: 'round' for a fuller face, build: 'sturdy' for broader shoulders. Optional extras: brows, earring, necklace, braces, buttons,
  // top: 'plaid' with inner: '#colour' for an open flannel.
  look: {
    you: {
      skin: '#f1c7a8', hair: '#2a2230', hairStyle: 'crop', face: 'round', build: 'sturdy', glasses: 'rect',
      top: '#9fc8f0', bottom: '#4b5a92', bottomStyle: 'pants', shoes: '#ffffff'
    },
    her: {
      skin: '#ffd8c2', hair: '#5a3a2e', hairStyle: 'longSwept', glasses: 'clear',
      top: '#f7a8c4', bottom: '#7d6bb8', bottomStyle: 'skirt', shoes: '#ff8fa3'
    }
  },

  // The dogs follow you in this order.
  dogs: [
    { name: 'Kotchie', kind: 'floppy', body: '#fbf4ec', head: '#c0692f', ears: '#9a4e22', muzzle: '#3a2e3a', brows: '#e8a868', collar: '#ff8fa3' },
    { name: 'Lucky', kind: 'fluffy', body: '#f5e1bd', ears: '#e2b47a', shade: '#e2b47a', muzzle: '#fff6e6', collar: '#9fc8f0' }
  ],

  // Outfits in the wardrobe (changes to each look).
  outfits: {
    you: [{}, { top: '#3d3550', bottom: '#5a6aa3' }, { top: '#a8e6cf' }, { top: '#ffd27f', bottom: '#6b5878' }, { top: '#f7a8c4', bottom: '#5a6aa3', match: true }],
    her: [{}, { top: 'plaid', inner: '#3d3550', bottom: '#4b5a92', bottomStyle: 'pants' }, { top: '#c7b3f0', bottom: '#f7a8c4' }, { top: '#fff3d6', bottom: '#9fc8f0' }, { top: '#f7a8c4', bottom: '#5a6aa3', bottomStyle: 'pants', match: true }]
  },

  // Our story: one memory per year together, shown in the memory book on the bookshelf.
  memories: [
    '2017: the first hello',
    '2018: placeholder memory',
    '2019: placeholder memory',
    '2020: placeholder memory',
    '2021: placeholder memory',
    '2022: placeholder memory',
    '2023: placeholder memory',
    '2024: placeholder memory',
    '2025: placeholder memory',
    '2026: still choosing each other'
  ],

  // The moving-in scene. who: 'her' (PS) or 'you' (Alex).
  moveIn: [
    { who: 'her', text: "It's a little empty." },
    { who: 'you', text: 'For now.' },
    { who: 'her', text: 'Where do we even begin?' },
    { who: 'you', text: "Wherever you want. We've got time." },
    { who: 'her', text: "We're really living together?" },
    { who: 'you', text: 'Finally. \u2661' }
  ],

  flowerColors: ['#f7a8c4', '#c7b3f0', '#ffd27f', '#9fd8f0', '#ff9fb2', '#b8e6a8', '#f6b6c4', '#d9a6e8'],

  // The Love Garden: one seed a day each; what you do decides the flower, and the flower keeps your words.
  garden: {
    flowers: [
      { id: 'daisy', name: 'Daisy', activity: 'Send a good morning message', seed: true, ask: 'Good morning, {b}...' },
      { id: 'tulip', name: 'Tulip', activity: 'Answer a relationship question', seed: true, ask: 'Your answer...' },
      { id: 'rose', name: 'Rose', activity: 'Complete a date together', seed: true, ask: 'What did you do on your date?' },
      { id: 'forget', name: 'Forget-me-not', activity: 'Share a memory', seed: true, ask: 'A memory of us...' },
      { id: 'sunflower', name: 'Sunflower', activity: 'Send encouragement', seed: true, ask: 'Cheer {b} on...' },
      { id: 'blossom', name: 'Cherry blossom', activity: 'Celebrate an anniversary', seed: false, ask: 'Your celebration note...' },
      { id: 'lavender', name: 'Lavender', activity: 'Complete a challenge together', seed: false, ask: 'How did it go?' },
      // rare varieties, grown from seeds bought at Hana's Blooms
      { id: 'peony', name: 'Peony', activity: 'Plant rare peony seeds', seed: false, rare: 'seed_peony', ask: 'Something about {b} that makes you smile...' },
      { id: 'bluebell', name: 'Bluebell', activity: 'Plant rare bluebell seeds', seed: false, rare: 'seed_bluebell', ask: 'A place you want to go with {b}...' },
      { id: 'moonflower', name: 'Moonflower', activity: 'Plant rare moonflower seeds', seed: false, rare: 'seed_moonflower', ask: 'A wish for the two of you...' },
      { id: 'rainbow', name: 'Rainbow rose', activity: 'Plant the rarest seeds', seed: false, rare: 'seed_rainbow', ask: 'A promise to {b}...' }
    ],
    questions: [
      'What is a small thing I do that always makes you smile?',
      'When did you first know you loved me?',
      'What is your favorite memory of us from this year?',
      'If we could teleport anywhere tonight, where would we go?',
      'What is one thing you want us to do when we live together?',
      'What song reminds you of us?',
      'What did you think of me the first time we talked?',
      'What is one habit of mine you secretly love?',
      'Describe our dream home in three words.',
      'What food do you want us to cook together first?',
      'What is the best surprise I have ever given you?',
      'Which of our calls do you remember most?',
      'What is one thing you are proud of us for?',
      'What would our perfect day together look like?',
      'What do you miss most about me right now?',
      'What tradition do you want us to start?',
      'What is something new you want us to learn together?',
      'Where do you see us in five years?',
      'What is the funniest moment we have shared?',
      'What do you love about how we handle the distance?',
      'What trick should Kotchie and Lucky learn next?',
      'What is one word that describes us?',
      'What place in your city do you want to show me?',
      'What makes you feel most loved by me?',
      'What dream do you want me to help you chase?',
      'What movie should we watch together next?',
      'What is a promise you want us to keep?',
      'What is your favorite thing about me that nobody else notices?',
      'What is a little thing I could do this week to make your day?',
      'What do you want our first morning together to look like?'
    ],
    challenges: [
      'Send each other a photo of your sky right now.',
      'Tell each other three things you are grateful for today.',
      'Share the song you have listened to most this week.',
      'Each write a tiny poem about the other.',
      'Eat the same snack together on a call.',
      'Take a 10-minute walk and describe what you saw.',
      'Draw each other from memory and swap drawings.',
      'Say goodnight with a voice message.',
      'Share one goal for this week and cheer each other on.',
      'Find something in the other one\'s favorite color near you.',
      'Tell each other your best (or worst) joke.',
      'Plan your next call date, down to the snacks.',
      'Share a childhood photo with each other.',
      'Name three things you will do first when you are together.',
      'Give each other a brand-new compliment.',
      'Do a 5-minute stretch together on a call.',
      'Describe your mood today as a weather forecast.',
      'Write each other a one-line love note.',
      'Show each other the view from your window.',
      'Cook or order the same dinner tonight.'
    ]
  },

  // The shared home.
  home: {
    feedHours: 5,      // how long the pups stay full
    seedColors: ['#f7a8c4', '#c7b3f0', '#ffd27f', '#9fd8f0', '#ff9fb2'],
    // Three corners of the house you can decorate, each with a wall spot and a floor spot.
    corners: [
      { x: 150, wall: 'w1', floor: 'f1' },
      { x: 345, wall: 'w2', floor: 'f2' },
      { x: 675, wall: 'w3', floor: 'f3' }
    ],
    catalog: {
      wall: [
        { id: 'frame', name: 'Our photo' },
        { id: 'lights', name: 'Fairy lights' },
        { id: 'clock', name: 'Clock' },
        { id: 'shelf', name: 'Plant shelf' },
        { id: 'painting', name: 'Sunset painting' }
      ],
      floor: [
        { id: 'mattress', name: 'Mattress' },
        { id: 'pot', name: 'Little potted flower' },
        { id: 'couch', name: 'Comfy couch' },
        { id: 'lamp', name: 'Floor lamp' },
        { id: 'plant', name: 'Big plant' },
        { id: 'books', name: 'Bookshelf' },
        { id: 'dogbed', name: 'Dog bed' }
      ]
    }
  }
};
