// Showdown SMP shop items.
//
// Edit this list to add, remove or re-price items. The page and the order
// function both read it, so a change here shows up everywhere after a deploy.
//
//   id        short unique key, letters/numbers/dashes (used in orders)
//   name      title on the card
//   price     whole US dollars
//   blurb     one or two plain sentences
//   includes  short bullet points under "What you get"
//   icon      one of: note, sign, card, video, npc
//   field     optional extra question in the order form
//             { label, placeholder, max, required }  -> text box
//             { label, options: [...], required }    -> dropdown
//   hidden    set to true to take an item off the page without deleting it

export const PRODUCTS = [
  {
    id: "signed-note",
    name: "Signed note",
    price: 1,
    blurb: "A short message written just for you by the server owner, signed by hand.",
    includes: [
      "A few lines written for you",
      "Sent as a picture on Discord",
      "Usually ready in 1 to 3 days",
    ],
    icon: "note",
    field: {
      label: "Anything the note should mention?",
      placeholder: "Optional. For example: my birthday is on Friday",
      max: 200,
      required: false,
    },
  },
  {
    id: "city-sign",
    name: "Your words on a city sign",
    price: 1,
    blurb: "A sign with your words, placed somewhere people walk past in the city.",
    includes: [
      "Up to 4 short lines",
      "Placed in a public spot in town",
      "A screenshot so you can find it",
    ],
    icon: "sign",
    field: {
      label: "What should the sign say?",
      placeholder: "Up to 4 lines, about 15 letters each",
      max: 64,
      required: true,
    },
  },
  {
    id: "character-card",
    name: "Signed character card",
    price: 2,
    blurb: "A digital card of a Showdown character with your Minecraft name on it and the owner's signature.",
    includes: [
      "Your pick of character",
      "Your Minecraft name on the card",
      "Full size PNG, good as a wallpaper",
    ],
    icon: "card",
    field: {
      label: "Which character?",
      options: [
        "Ender-Man",
        "Nocturne",
        "Shari",
        "Koma",
        "Ikazuchi",
        "Vesper",
        "Shimo",
        "Cinder",
        "Chrono",
        "Tsune",
      ],
      required: true,
    },
  },
  {
    id: "short-shoutout",
    name: "Shout-out in a Short",
    price: 3,
    blurb: "Your Minecraft name shown at the end of an upcoming Showdown Short, with a thank-you.",
    includes: [
      "Your name on screen",
      "A link when the Short goes up",
      "Usually in the next one or two Shorts",
    ],
    icon: "video",
    field: {
      label: "Name to show, if not your Minecraft name",
      placeholder: "Optional",
      max: 24,
      required: false,
    },
  },
  {
    id: "npc-name",
    name: "Name a town NPC",
    price: 3,
    blurb: "One of the shopkeepers or villagers in town gets the name you choose.",
    includes: [
      "The name shows above the NPC",
      "Stays for as long as the town does",
      "A screenshot of your NPC",
    ],
    icon: "npc",
    field: {
      label: "Name for the NPC",
      placeholder: "Leave empty to use your Minecraft name",
      max: 16,
      required: false,
    },
  },
];

export function findProduct(id) {
  return PRODUCTS.find((p) => p.id === id && !p.hidden) || null;
}
