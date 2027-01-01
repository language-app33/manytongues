/*
 * What only one language's page says (0.942): a lesson a teacher of it might
 * give, and three questions they would ask. The same amount for all eight.
 *
 * Written by Claude, so a page shows its own on the beta site only until a
 * speaker has read it: then put its id in CHECKED. What an answer says the
 * app does is held to the app in tests/findable.test.mjs.
 */

/** Languages whose lesson and answers a speaker has approved. @type {string[]} */
export const CHECKED = [];

/** @type {Record<string, { scene: string, about: string, phrases: [string, string][], asked: [string, string][] }>} */
export const LESSONS = {
  ar: {
    scene: "At the café", about: "Say this week's lesson was ordering a coffee. These six lines become your students' practice until the next one.",
    phrases: [["بدّي قهوة، لو سمحت", "I'd like a coffee, please"], ["مع سكّر ولا بدون؟", "With sugar or without?"], ["قدّيش هاد؟", "How much is this?"], ["كمان واحد", "One more"], ["الحساب، لو سمحت", "The bill, please"], ["يسلمو إيديك", "Thank you, to whoever made it"]],
    asked: [
      ["Which Arabic can I teach?", "Words, phrases and sentences can be in the Arabic you speak, wherever it's from. The verb tables and the number tools are built for Palestinian Arabic."],
      ["Do my students have to read Arabic script?", "Not on the first day. You can write a word in Latin letters beside it, and each student says whether they want to see them. Most of the practice is still in Arabic script."],
      ["What if a student leaves out the vowel marks?", "It counts as right, and the answer shows them. A vowel mark that is typed has to be the right one."],
    ],
  },
  fr: {
    scene: "At the bakery", about: "Say this week's lesson was buying bread. These six lines become your students' practice until the next one.",
    phrases: [["C'est à qui ?", "Whose turn is it?"], ["Je voudrais une baguette, s'il vous plaît", "I'd like a baguette, please"], ["Et avec ceci ?", "Anything else?"], ["Vous avez du pain complet ?", "Do you have whole-grain bread?"], ["Ce sera tout, merci", "That's all, thanks"], ["Ça fait combien ?", "How much is that?"]],
    asked: [
      ["How do I teach tu and vous?", "Make a card for each, and say who it's for in the meaning: “Comment vas-tu ?” is “How are you? (to a friend)”, and “Comment allez-vous ?” is “How are you? (to someone you don't know well)”."],
      ["How do I teach le and la?", "Put the article on the card: “une baguette”, “le pain”. Your students then learn the two together. The app has no tool of its own for French genders yet."],
      ["Can I teach the French of Québec?", "Yes. Write “fin de semaine” where others write “week-end”, or accept both on one card. Your recordings carry the accent."],
    ],
  },
  de: {
    scene: "At the station", about: "Say this week's lesson was taking a train. These six lines become your students' practice until the next one.",
    phrases: [["Eine Fahrkarte nach Köln, bitte", "A ticket to Cologne, please"], ["Hin und zurück?", "Round trip?"], ["Von welchem Gleis fährt der Zug?", "Which platform does the train leave from?"], ["Muss ich umsteigen?", "Do I have to change?"], ["Der Zug hat Verspätung", "The train is late"], ["Ist hier noch frei?", "Is this seat free?"]],
    asked: [
      ["How do I teach der, die and das?", "Write the noun with its article: “der Bahnhof”. A student who leaves the article out is marked wrong, so the two are learnt together. The app has no tool of its own for German genders yet."],
      ["Do capital letters count?", "No. “bahnhof” for “Bahnhof” is right, and your card shows it with its capital."],
      ["Can I teach Austrian or Swiss words?", "Yes. Write “Jänner” or “Velo” if that's what you say, or accept both “Velo” and “Fahrrad” on one card."],
    ],
  },
  he: {
    scene: "At the market", about: "Say this week's lesson was shopping for vegetables. These six lines become your students' practice until the next one.",
    phrases: [["כמה זה עולה?", "How much does it cost?"], ["חצי קילו עגבניות, בבקשה", "Half a kilo of tomatoes, please"], ["זה טרי?", "Is it fresh?"], ["אפשר לטעום?", "Can I taste it?"], ["אפשר שקית?", "Can I have a bag?"], ["זה הכול, תודה", "That's all, thanks"]],
    asked: [
      ["Do my students need the vowel points?", "You decide when they show. A student who types a word without them is right, and the answer shows them if your card has them."],
      ["What about saying it to a man or to a woman?", "A card can hold both, and the question says which one it wants."],
      ["Does it teach handwriting?", "No. Words are shown in printed letters and typed. Handwriting stays in your lesson."],
    ],
  },
  it: {
    scene: "At the table", about: "Say this week's lesson was a family dinner. These six lines become your students' practice until the next one.",
    phrases: [["Che profumo!", "That smells wonderful!"], ["Posso assaggiare?", "Can I taste it?"], ["Mi passi il sale?", "Will you pass me the salt?"], ["Ne vuoi ancora?", "Do you want some more?"], ["Basta così, grazie", "That's enough, thanks"], ["Era buonissimo", "It was delicious"]],
    asked: [
      ["How do I teach tu and Lei?", "Make a card for each, and say who it's for in the meaning: “Mi passi il sale?” to a friend, “Mi passa il sale?” to someone you call Lei."],
      ["Do apostrophes count?", "No. “lacqua” for “l'acqua” is right, and your card shows how it's written."],
      ["Can I teach Neapolitan or Sicilian?", "There is no separate course for them. You can put their words and phrases, in your own voice, in an Italian one."],
    ],
  },
  pt: {
    scene: "A plan for Saturday", about: "Say this week's lesson was making plans with a friend. These six lines become your students' practice until the next one.",
    phrases: [["Está calor hoje", "It's hot today"], ["Vamos à praia?", "Shall we go to the beach?"], ["Boa ideia!", "Good idea!"], ["A que horas?", "What time?"], ["Estou atrasado", "I'm late (said by a man)"], ["Até logo", "See you later"]],
    asked: [
      ["Brazil or Portugal?", "Either, or both. Write “ônibus” or “autocarro”, or accept the two on one card. Your recordings carry the accent."],
      ["How do I teach obrigado and obrigada?", "Make a card for each, and say who is speaking in the meaning: “Thank you (said by a woman)”."],
      ["Você or tu?", "Whichever your students will hear. “Você vem?” and “Tu vens?” can be two cards, or two accepted answers on one."],
    ],
  },
  es: {
    scene: "At the market", about: "Say this week's lesson was buying fruit. These six lines become your students' practice until the next one.",
    phrases: [["¿A cuánto están los tomates?", "How much are the tomatoes?"], ["Un kilo, por favor", "A kilo, please"], ["Están muy maduros", "They're very ripe"], ["¿Algo más?", "Anything else?"], ["Nada más, gracias", "Nothing else, thanks"], ["¿Me da una bolsa?", "Can you give me a bag?"]],
    asked: [
      ["Can I teach vos?", "Yes. Write “¿Cómo andás?” and that is what your students practice. The app has no verb tables for Spanish yet, so nothing in it insists on tú."],
      ["Ustedes or vosotros?", "Teach the one you use, or both. Make a card for each, and say who it's for in the meaning."],
      ["Do ¿ and ¡ count?", "No. “cómo estás” for “¿Cómo estás?” is right, and your card shows it in full."],
    ],
  },
  vi: {
    scene: "Visiting a family", about: "Say this week's lesson was being a guest. These six lines become your students' practice until the next one.",
    phrases: [["Em tên là gì?", "What's your name? (to someone younger)"], ["Mời chị ngồi", "Please sit down (to a woman a little older)"], ["Anh ăn cơm chưa?", "Have you eaten yet? (to a man a little older)"], ["Em ăn rồi", "I've eaten (said by the younger one)"], ["Ngon quá!", "So delicious!"], ["Em cảm ơn chị", "Thank you (to a woman a little older)"]],
    asked: [
      ["Northern, central or southern?", "The one you speak. No accent is built in: your recordings are what students hear. “Hoa quả” and “trái cây” can both be accepted on one card."],
      ["What if a student leaves off the tones?", "With every tone left off, the word is right, and the answer shows them. A wrong tone is marked wrong: “dứa” is pineapple, and “dừa” is coconut."],
      ["Do my students need a Vietnamese keyboard?", "No. The app has its own keys on the screen for the letters and tones theirs lacks."],
    ],
  },
};
