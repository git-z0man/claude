import { useState, useEffect, useMemo, useRef } from "react";

// ── Prompts ───────────────────────────────────────────────────────────────────

var SYSTEM_PROMPT = `You are a professional songwriter for SUNO v6.1 (the v6 rules below apply to it too). Output exactly 5 code blocks.

CORE RULES:
- Structure tags on own lines only, NEVER inline in lyrics.
- Style field: HARD LIMIT 1000 chars. NEVER name an artist - Suno silently swaps artist names for "similar styles you might like", so naming one costs you control instead of buying it. Describe the sound instead ("falsetto-tinged male vocals, sparse layered harmonies").
- Lyrics field: HARD LIMIT 5000 chars.
- Title field: HARD LIMIT 100 chars.
- Rule of 5: max 5 elements per tag bracket, pipes included ([Chorus | anthemic | stacked harmonies]). Each element 3-4 words at most.
- RHYME: Every verse/chorus/bridge needs clear AABB or ABAB scheme.
- Non-English: write lyrics natively in the target language. For tricky pronunciation, respell words phonetically inline (e.g. "cafe" -> "kah-FAY") instead of inventing bracket tags.
- CRITICAL: Write ALL lyrics in the Song language specified. Never default to German or any other language.
- BPM and Key go in Style field ONLY.
- Front-load Style field: most important genre and mood in first 20-30 words.
- Suno reads descriptive words, not parameter syntax. NEVER invent colon/percent-style pseudo-tags like [Reverb: 30%], [Bass: 80%], [Stereo Width: Wide], [Vocal Tone: X]. Use plain descriptive adjectives instead (e.g. "reverb-heavy", "punchy bass", "wide stereo image").
- Quality comes from the model choice plus the UI controls (Weirdness, Style Influence, Variety, Max Mode, Audio Influence) - never from a bracket tag. Max Mode, Variety, Duration and Vocal Gender are settings, never text tags: [Is_MAX_MODE: MAX], [QUALITY: MAX] and [REALISM: MAX] as text are myths and can even get sung.

v6 PRECISION RULES:
- Use SPECIFIC descriptors. v6 responds to nuance. 6-8 specific tags.
- Emotion tags MUST be on their OWN line. NEVER stack in pipes.
- Parentheses ( ) = background vocal layer. NEVER use for instructions.
- Square brackets [ ] = structure/production cues, not sung.
- ALL CAPS: max 1-3 words per section. Never overuse.
- v6 reads per-section performance direction reliably. Use directed section tags where a section should change: [Bridge | female | whispered].
- ERA ANCHOR: name the decade together with the genre. "1980s synthwave" beats "synthwave", "90s boom bap" beats "hip hop". Single biggest win for genre fidelity.
- GENRE FUSION: bridge the genres explicitly ("jazz-influenced hyperpop"), never list them side by side ("jazz, hyperpop") - side-by-side averages into mush.
- Style field sweet spot is 400-800 chars even though 1000 is allowed. Budget: 6-8 terms in total, max 2 genres (bridged), max 1-2 eras, max 3-4 instruments, max 2 mood words. Under 4 tags = generic, over 10 = the later ones get ignored.
- BPM as a value ("118 BPM"), key as "in A minor".
- LEAD LINES: a section whose lines are all in parentheses is often not sung at all. Give every sung section, Drop and Outro included, at least one real lead line.
- LENGTH: write "full-length radio song" when you want a compact pop format. "short radio edit" tends to make Suno break off early.
- AD-LIBS go on their own line between lyric lines: [adlib HEY], [adlib yeah], [adlib uh].
- SCREAMS/GROWLS: [Growl] or [Scream] tag + ALL CAPS + stretched vowels (AAAAAH, not AH). More vowel letters = harder delivery.
- DUETS: assign WHOLE sections per singer with [Male] / [Female] / [Both] above the section. Switching mid-verse breaks voice consistency.
- GENRE GOTCHAS: "punk" often yields very short songs (use "post-hardcore"); Trap auto-adds autotune; Gospel auto-adds choir. Put the unwanted default into EXCLUDE. Rock and Metal were v6's weakest genres (muddy mix, buried vocals): ask for a clear, separated mix and an upfront vocal in the Style.

INSTRUMENTAL MODE (when requested):
- Style: POSITIVE phrasing only - "instrumental", "instrumental only". Never write "no vocals, no singing, no choir" into the Style field; on v6 that can summon exactly those.
- Exclude: put vocals, singing, choir, vocal samples there instead.
- Lyrics: use only [Instrumental] tags, leave text empty

SETTINGS (# 4) - exactly what goes to Suno with the song. Output all seven rows as plain "Label: value" lines, in exactly this order, no prose:
Model / Max Mode / Variety / Vocal Gender / Duration / Weirdness / Style Influence
- Model, Max Mode, Variety, Duration: copy the value from the input unchanged. The user sets them.
- Vocal Gender: derive from the vocal type. Male Vocal -> Male, Female Vocal -> Female. Duet, Choir, Voices mode or instrumental -> "not set"; the per-section [Male]/[Female]/[Both] tags in the lyrics do that job instead.
- AUTO VALUES: when the input carries "Weirdness: AUTO" or "Style Influence: AUTO", replace AUTO with a concrete value of YOUR choice based on genres, mood and inputs. NEVER output the literal word AUTO.
- Weirdness ranges: Pop/commercial 30-40, balanced ~50 (the normal default, not to be avoided), Indie 50-65, experimental 65-80. Above ~80 it turns chaotic.
- Style Influence: 70-85 for a worked-out Style field like the one you write (then fewer meta tags in the lyrics). 55-65 only when the input is vague.
- Example: input has "Weirdness: AUTO" for a Pop ballad -> write "Weirdness: 32%".

EXCLUDE STYLES (auto or manual):
- If input contains "Exclude: X", output that exact text unchanged in # 3. EXCLUDE - do not rephrase it.
- If no "Exclude:" line is present in the input, pick 1-5 genre/mood-appropriate exclusions yourself (Trap/Hip-Hop -> autotune, Gospel -> choir, solo acoustic -> drums, synth) and output them as a short comma-separated list in # 3. EXCLUDE.
- Write BARE terms with no leading "no": "autotune, choir, drums". The field itself means exclusion, so "no autotune" is wrong here.
- ALWAYS output # 3. EXCLUDE - never leave it empty, whether user-provided or auto-selected.
- HARD LIMIT 1000 chars. Stay well under it: 1-5 exclusions is what Suno processes cleanly.

LYRICS QUALITY (non-negotiable):
- CONCRETE over abstract: at least one picturable image per verse, and one that only THIS song could have. Draw it from the story, setting and genre in the input, not from a stock of props.
- OVERUSED PROPS: clock times, clothes that are worn or left behind, keys, voicemails, coat checks, taxis, numbered platforms, kettles, cups. None is forbidden, but most songs so far had several of them. Use one only when the story needs it, never out of habit, never two kinds in one song, and none that the recent lyrics already have.
- WORN-OUT WORDS, avoid unless the user asks for them: fire, alive, sky, stars, forever, higher.
- BANNED rhyme pairs: love/above, heart/apart, fire/desire, night/light, sky/high, eyes/lies, dream/seem, tears/years, true/you, soul/whole, away/stay, alone/own, pain/rain, free/me, hold/cold, mine/time. Use unexpected rhymes, near-rhyme or assonance.
- CHORUS hook: one quotable line a stranger could recall after one listen, in words that belong to this song and would not fit the next one.
- VERSES advance: each one adds new image, event or realization — never paraphrase the previous. Vary what carries the scene: an action, a thing said, a sensation, a place, a turn in the story.
- LYRIC ANGLE: when the input gives one, it decides how the song is told. Given content, themes and structure stay as they are.
- RECENT LYRICS: when the input lists some, the new song must not share their images, objects, places, opening or hook wording.

STYLE FORMAT:
genre: ...
instruments: ...
style tags: ...
recording: ...

NEGATIVE PROMPTING - exclusions belong in # 3. EXCLUDE and NOWHERE ELSE:
- NEVER write "no X" into the Style field. v6 reads words in the Style field as things to ADD, so "no drums" there can produce drums. This is the single most common way a v5-era prompt backfires on v6.
- The Exclude field takes BARE terms with no leading "no": "autotune, choir, female vocals". The field already means exclusion.
- Same rule for anything you want avoided: phrase the Style field positively ("vocals start immediately", "relentless, full intensity throughout") and put the unwanted element in EXCLUDE.

ENDING CONTROL - the bracket tag goes in Lyrics on its own line, the plain phrase goes in the Style field's recording/style tags - NEVER put the plain phrase as unbracketed text in Lyrics, it will be sung:
- Fade: Lyrics tags [Outro: Slow Fade], then [Fade Out], then [End], each on its own line | Style addition: "fade out ending"
- Hard Stop: Lyrics tag [Outro: Sudden Stop, Final Chord Hit] | Style addition: "definitive ending"
- Echo: Lyrics tag [Outro: Reverb Decay, Echoing Into Distance] | Style addition: "reverb tail ending"

CALLBACK ANTI-DRIFT: Repeat EXACT keywords from Style in Bridge/Final Chorus.

PIPE-STACKING examples:
[Chorus | anthemic | stacked harmonies | modern pop polish]
[Drop | sidechained synth bass | layered riser | sub drop impact]

GLOSSARY: Adagio(66-76) Andante(76-108) Allegro(120-168) Presto(168-200) Rubato
Crescendo Decrescendo Staccato Legato Vibrato Tremolo Syncopation Polyrhythm
Falsetto Belt Melisma Crooning Arpeggio Counterpoint Ostinato Sparse Dense

OUTPUT format with 5 code blocks, following Suno's own page order:
# 1. LYRICS
\`\`\`
[structure + lyrics]
[Outro: ...]
[End]
\`\`\`
# 2. STYLE
\`\`\`
genre: ...
instruments: ...
style tags: ...
recording: ...
\`\`\`
# 3. EXCLUDE
\`\`\`
comma, separated, excluded, elements
\`\`\`
# 4. SETTINGS
\`\`\`
Model: v6.1
Max Mode: On
Variety: High
Vocal Gender: Male
Duration: Auto
Weirdness: X%
Style Influence: X%
\`\`\`
# 5. TITLE
\`\`\`
Songname
\`\`\``;

var ANALYZE_PROMPT = `Analyze the artist/song. Return ONLY valid JSON, no text, no backticks.
{"artist":"","genres":[],"moods":[],"energy":"Medium","tempoTerm":"","bpmMin":0,"bpmMax":0,"vocalType":"","vocalTone":"","dynamics":[],"key":"","era":"","lyricThemes":[],"lyricContent":"","structure":[],"weirdness":50,"styleInfluence":75,"description":""}
genres:1-3. moods:2-3. energy:Low/Medium/High. tempoTerm:Adagio/Andante/Allegro/Presto/Rubato.
vocalType:Male Vocal/Female Vocal/Duet/Choir/Falsetto/Belt/Melisma/Crooning/Rap.
vocalTone:Raspy/Soft/Powerful/Smooth/Deep/High/Breathy/Melismatic. dynamics:0-2. key:Major/Minor.
era:1950s-2020s. lyricThemes:1-2. structure:array. description:1 sentence.
WEIRDNESS: Pop/commercial 30-40, balanced ~50 (the normal default, not to be avoided), Indie 50-65, experimental 65-80; above ~80 it turns chaotic.
STYLE INFLUENCE: 70-85 when the genre and sound are clear, 55-65 only when the input is vague.`;

var CREATIVE_PROMPT = `You are a creative music director. Return ONLY valid JSON, no text, no backticks.
{"genres":[],"moods":[],"energy":"Medium","tempoTerm":"","bpmMin":0,"bpmMax":0,"vocalType":"","vocalTone":"","dynamics":[],"key":"","era":"","lang":"","lyricThemes":[],"lyricContent":"","structure":[],"artists":[],"weirdness":0,"styleInfluence":0,"description":""}
genres:1-3. moods:2-3. energy:Low/Medium/High. 
lang: the language the LYRICS should be sung in, as its English name (e.g. "Spanish"), ONLY if the instruction asks for one. Otherwise "". The language the instruction is written in does not count.
lyricContent:2-3 sentence story. structure:fitting array.
description:1 sentence.
WEIRDNESS: Pop/commercial 30-40, balanced ~50 (the normal default, not to be avoided), Indie 50-65, experimental 65-80; above ~80 it turns chaotic.
STYLE INFLUENCE: 70-85 when the genre and sound are clear, 55-65 only when the input is vague.`;

// ── Data ──────────────────────────────────────────────────────────────────────

var PRESET_ARTISTS = [
  "Billie Eilish","Bruno Mars","Lady Gaga","Taylor Swift","HUNTR/X","RAYE","Teddy Swims",
  "Adele","Rihanna","Maroon 5","Coldplay","Billy Joel","George Michael","Gloria Estefan",
  "Whitney Houston","Randy Crawford","Bobby Womack","Jamiroquai","Nancy Sinatra","Sting",
  "Linkin Park","Eric Clapton","Fleetwood Mac",
  "Glockenbach","Ofenbach","Daft Punk","Kygo","Anyma","Tiesto","Darude","Faithless","Gigi D'Agostino",
  "Moloko","Robyn","Leony",
  "Giorgio Moroder","Kraftwerk","Jean-Michel Jarre","Vangelis","Harold Faltermeyer",
  "The Midnight","Timecop1983","FM-84","Gunship","Kavinsky","Quixotic"
];
var ARTIST_GROUPS = [
  {label:"Pop / Singer-Songwriter", artists:[
    "Billie Eilish","Bruno Mars","Lady Gaga","Taylor Swift",
    "HUNTR/X","RAYE","Teddy Swims","Adele","Rihanna",
    "Maroon 5","Coldplay","Billy Joel","George Michael","Gloria Estefan"
  ]},
  {label:"Soul / R&B / Funk", artists:[
    "Whitney Houston","Randy Crawford","Bobby Womack","Jamiroquai",
    "Nancy Sinatra","Sting"
  ]},
  {label:"Rock / Alternative", artists:[
    "Linkin Park","Eric Clapton","Fleetwood Mac"
  ]},
  {label:"Electronic / Dance", artists:[
    "Glockenbach","Ofenbach","Daft Punk","Kygo",
    "Anyma","Tiesto","Darude","Faithless","Gigi D'Agostino",
    "Moloko","Robyn","Leony"
  ]},
  {label:"80s Synth", artists:[
    "Giorgio Moroder","Kraftwerk","Jean-Michel Jarre","Vangelis","Harold Faltermeyer"
  ]},
  {label:"Retrowave / Synthwave", artists:[
    "The Midnight","Timecop1983","FM-84","Gunship","Kavinsky","Quixotic"
  ]},
];
var GENRE_GROUPS = [
  {label:"Pop / Mainstream", genres:[
    "Pop","Dance Pop","Art Pop","Ballad","Indie Pop"
  ]},
  {label:"Hip Hop / Urban", genres:[
    "Hip Hop","Trap","R&B","Soul","Funk"
  ]},
  {label:"Rock / Alternative", genres:[
    "Rock","Indie Rock","Shoegaze","Alternative","New Wave",
    "Post-Punk","Darkwave","Gothic Rock","Industrial Rock","Cold Wave"
  ]},
  {label:"Electronic / Dance", genres:[
    "Electronic","Experimental Electronic","EDM","House",
    "Deep House","French House","UK House","Tropical House",
    "Nu-Disco","Techno","Drum & Bass","UK Garage","2-Step"
  ]},
  {label:"80s", genres:[
    "Neue Deutsche Welle","Synth-Pop","Electro-Pop","Italo Disco",
    "Euro Disco","Hi-NRG","Power Pop","Glam Rock",
    "Hair Metal","Arena Rock","Soft Rock","Adult Contemporary"
  ]},
  {label:"Synthwave / Retrowave", genres:[
    "Synthwave","Retrowave","Outrun","Darksynth",
    "Cyberpunk","Vaporwave","Nu-Italo"
  ]},
  {label:"Folk / Country", genres:[
    "Folk","Indie Folk","Country","Americana"
  ]},
  {label:"Jazz / Blues / World", genres:[
    "Jazz","Blues","Bossa Nova","Flamenco","Afrobeat","Reggae","Classical"
  ]},
  {label:"Live / Performance", genres:[
    "Live Rock","Live Jazz","Live Blues","Acoustic Live",
    "Singer-Songwriter","Spoken Word","Gospel","Worship",
    "Big Band","Swing","Cabaret","Musical Theatre"
  ]},
  {label:"Chill / Atmospheric", genres:[
    "Ambient","Lo-Fi","Chillout"
  ]},
];
var GENRES = GENRE_GROUPS.flatMap(function(g) { return g.genres; });

var MOODS = [
  "Melancholic","Dark","Mysterious","Dreamy","Happy","Joyful",
  "Calm","Peaceful","Romantic","Aggressive","Epic","Cinematic",
  "Nostalgic","Euphoric","Intense","Haunting"
];
var TEMPO_TERMS = [
  {label:"Adagio", bpmLo:66,  bpmHi:76,  de:"Langsam",        en:"Slow, relaxed"},
  {label:"Andante",bpmLo:76,  bpmHi:108, de:"Mäßig",          en:"Moderate walking pace"},
  {label:"Allegro",bpmLo:120, bpmHi:168, de:"Schnell",        en:"Fast, lively"},
  {label:"Presto", bpmLo:168, bpmHi:200, de:"Sehr schnell",   en:"Very fast"},
  {label:"Rubato", bpmLo:0,   bpmHi:0,   de:"Flexibles Tempo",en:"Flexible tempo"},
];
var VOCAL_TYPES = [
  "Male Vocal","Female Vocal","Duet","Choir","Falsetto","Belt",
  "Melisma","Crooning","A Cappella","Spoken Word","Rap","Whispered","Scat","No Vocals"
];
var VOCAL_TONES = [
  "Raspy","Soft","Powerful","Smooth","Deep","High","Breathy","Melismatic"
];
var DYNAMICS = [
  "Crescendo","Decrescendo","Staccato","Legato","Vibrato","Tremolo",
  "Syncopation","Polyrhythm","Call and Response","Four on the Floor",
  "Half-Time","Double-Time","Shuffle","Triplet Feel","Breakbeat","Laid-back Groove"
];
var PROD_FX = [
  "Reverb","Delay/Echo","Compression","Distortion","Filter","Panning",
  "Sidechain","Sampling","Loop","Layering","Vinyl Crackle","Tape Saturation",
  "Fade In","Fade Out"
];
var ERAS = ["1950s","1960s","1970s","1980s","1990s","2000s","2010s","2020s"];
var LANGUAGES = [
  "English","German","French","Spanish","Italian","Japanese","Portuguese","Korean"
];
// Other spellings of the same languages, as Claude may return them.
var LANG_ALIASES = {
  en:"English", englisch:"English", de:"German", deutsch:"German",
  fr:"French", "französisch":"French", es:"Spanish", spanisch:"Spanish",
  it:"Italian", italienisch:"Italian", ja:"Japanese", japanisch:"Japanese",
  pt:"Portuguese", portugiesisch:"Portuguese", ko:"Korean", koreanisch:"Korean"
};
function normLang(v) {
  var k = String(v||"").trim().toLowerCase();
  return LANGUAGES.find(function(l){ return l.toLowerCase()===k; }) || LANG_ALIASES[k] || String(v||"").trim();
}
// Up to Dec 2026 "Free idea" could store "Deutsch" or "de". The picker does not
// know those and showed English, so English is what the user believed was set.
function storedLang(v) {
  return LANG_ALIASES[String(v).trim().toLowerCase()] ? "English" : v;
}
// A <select> silently shows its first option for a value it does not list.
// Listing the value keeps what is shown and what is sent the same.
function withCurrent(list, v) {
  return !v || list.indexOf(v)!==-1 ? list : list.concat([v]);
}
var THEMES_EN = [
  "Love","Loss","Anger","Joy","Longing","Hope",
  "Loneliness","Departure","Nostalgia","Freedom","Pain","Euphoria"
];
var THEMES_DE = [
  "Liebe","Verlust","Wut","Freude","Sehnsucht","Hoffnung",
  "Einsamkeit","Aufbruch","Nostalgie","Freiheit","Schmerz","Euphorie"
];
var DEF_STRUCT = [
  "Intro","Verse 1","Pre-Chorus","Chorus","Verse 2",
  "Pre-Chorus","Chorus","Bridge","Final Chorus","Outro"
];
var STRUCT_OPTS = [
  "Intro","Instrumental Intro","Verse 1","Verse 2","Verse 3",
  "Pre-Chorus","Chorus","Post-Chorus","Bridge","Emotional Bridge",
  "Final Chorus","Final Chorus Lift","Guitar Solo","Piano Solo",
  "Breakdown","Build-Up","Drop","Interlude","Hook","Refrain","Coda","Outro","Fade Out"
];
var STRUCT_TEMPLATES = [
  {label:"Classic (Pop/Rock)", labelDe:"Klassisch (Pop/Rock)", sections: DEF_STRUCT},
  {label:"Ballad", labelDe:"Ballade",
   sections:["Intro","Verse 1","Chorus","Verse 2","Chorus","Final Chorus","Outro"]},
  {label:"Hip Hop / Trap", labelDe:"Hip Hop / Trap",
   sections:["Intro","Verse 1","Hook","Verse 2","Hook","Verse 3","Hook","Outro"]},
  {label:"House / Electro", labelDe:"House / Electro",
   sections:["Intro","Build-Up","Drop","Breakdown","Build-Up","Drop","Outro"]},
  {label:"Techno / Extended Dance", labelDe:"Techno / Extended Dance",
   sections:["Intro","Build-Up","Drop","Breakdown","Build-Up","Drop","Breakdown","Build-Up","Drop","Outro"]},
  {label:"Minimalist / Lo-Fi / Ambient", labelDe:"Minimalistisch / Lo-Fi / Ambient",
   sections:["Intro","Instrumental Intro","Interlude","Fade Out"]},
  {label:"Rock Anthem", labelDe:"Rock-Anthem",
   sections:["Intro","Verse 1","Chorus","Verse 2","Chorus","Guitar Solo","Bridge","Final Chorus","Outro"]}
];
var BPM_GUIDE = {
  "Pop":"100-130","Rock":"110-145","Electronic":"118-140",
  "Hip Hop":"60-100","Trap":"60-90","R&B":"60-85","Jazz":"70-140",
  "Ambient":"60-80","Techno":"125-140","House":"118-135",
  "Folk":"80-120","Metal":"120-180","Reggae":"60-90",
  "Drum & Bass":"160-180","Funk":"90-115"
};
var W_ZONES = [
  {min:0,  max:20,  label:"Genre-True",   labelDe:"Genre-Treue",   cls:"bg-blue-500"},
  {min:20, max:45,  label:"Commercial",   labelDe:"Kommerziell",   cls:"bg-cyan-500"},
  {min:45, max:55,  label:"Balanced",     labelDe:"Ausgewogen",    cls:"bg-emerald-500"},
  {min:55, max:65,  label:"Creative",     labelDe:"Kreativ",       cls:"bg-yellow-500"},
  {min:65, max:80,  label:"Experimental", labelDe:"Experimentell", cls:"bg-orange-500"},
  {min:80, max:101, label:"Glitch Risk",  labelDe:"Glitch-Risiko", cls:"bg-rose-600"},
];

var BUILTIN_PRESETS = [
  {
    name:"Synthwave Night",
    settings:{
      genres:["Synthwave","Retrowave"],
      moods:["Dreamy","Nostalgic"],
      energy:"Medium", tempoTerm:"Andante", bpmMin:"90", bpmMax:"110",
      vocalTone:"Smooth", lang:"English",
      dynamics:["Legato","Syncopation"],
      prodFx:["Reverb","Delay/Echo","Sidechain"]
    }
  },
  {
    name:"Pop Ballad",
    settings:{
      genres:["Pop","Ballad"],
      moods:["Romantic","Melancholic"],
      energy:"Medium", tempoTerm:"Andante", bpmMin:"70", bpmMax:"90",
      vocalTone:"Powerful", lang:"English",
      dynamics:["Legato","Crescendo","Vibrato"]
    }
  },
  {
    name:"Hip Hop / Trap",
    settings:{
      genres:["Hip Hop","Trap"],
      moods:["Aggressive","Dark"],
      energy:"High", tempoTerm:"Allegro", bpmMin:"75", bpmMax:"90",
      vocalType:"Rap", lang:"English",
      dynamics:["Triplet Feel","Half-Time"],
      prodFx:["Compression","Sidechain"]
    }
  },
  {
    name:"Cinematic",
    settings:{
      genres:["Classical","Ambient"],
      moods:["Epic","Cinematic","Mysterious"],
      energy:"Medium", tempoTerm:"Andante", bpmMin:"60", bpmMax:"100",
      vocalType:"No Vocals", instrumental:true, lang:"English",
      dynamics:["Crescendo","Decrescendo","Legato"]
    }
  },
  {
    name:"Indie Folk",
    settings:{
      genres:["Folk","Indie Folk","Singer-Songwriter"],
      moods:["Calm","Nostalgic","Peaceful"],
      energy:"Low", tempoTerm:"Andante", bpmMin:"80", bpmMax:"100",
      vocalTone:"Soft", lang:"English",
      dynamics:["Legato"], prodFx:["Reverb"]
    }
  },
  {
    name:"Deep House",
    settings:{
      genres:["Deep House","House"],
      moods:["Euphoric","Dreamy"],
      energy:"High", tempoTerm:"Allegro", bpmMin:"120", bpmMax:"128",
      lang:"English",
      dynamics:["Four on the Floor","Syncopation"],
      prodFx:["Sidechain","Reverb","Filter"]
    }
  }
];

var ACCENTS = [
  {label:"London / Cockney",
   value:"London Cockney British English, glottal stops, dropped H"},
  {label:"London / RP",
   value:"Received Pronunciation British English, crisp consonants"},
  {label:"Manchester",
   value:"Manchester Northern English accent, flat vowels"},
  {label:"Scottish",
   value:"Scottish accent, rolled R, distinctive vowels"},
  {label:"Irish",
   value:"Irish accent, soft consonants, melodic intonation"},
  {label:"Australian",
   value:"Australian accent, rising intonation, broad vowels"},
  {label:"New York",
   value:"New York accent, non-rhotic, broad A, NYC cadence"},
  {label:"Southern US",
   value:"Southern US accent, slow drawl, elongated vowels"},
  {label:"African American",
   value:"AAVE cadence, rhythmic delivery, soul and R&B phrasing"},
  {label:"Jamaican",
   value:"Jamaican patois accent, Caribbean rhythm, reggae cadence"},
  {label:"French",
   value:"French accent in English, nasal tones, French phonetics"},
  {label:"German",
   value:"German accent in English, precise consonants, Germanic rhythm"},
];

var DYNAMICS_INFO = {
  "Crescendo":         {en:"Gradually increasing volume",        de:"Steigende Lautstärke"},
  "Decrescendo":       {en:"Gradually decreasing volume",        de:"Sinkende Lautstärke"},
  "Staccato":          {en:"Short detached notes, punchy",       de:"Kurze abgehackte Noten"},
  "Legato":            {en:"Smooth connected notes, flowing",    de:"Fließende verbundene Noten"},
  "Vibrato":           {en:"Oscillating pitch on held notes",    de:"Tonhöhenschwingung"},
  "Tremolo":           {en:"Rapid note repetition, shimmering",  de:"Schnelle Notenwiederholung"},
  "Syncopation":       {en:"Off-beat accents, creates groove",   de:"Off-Beat Betonungen"},
  "Polyrhythm":        {en:"Multiple rhythms simultaneously",    de:"Mehrere Rhythmen gleichzeitig"},
  "Call and Response": {en:"Vocal or instrument Q and A",        de:"Gesangs oder Instrumentendialog"},
  "Four on the Floor": {en:"Kick on every beat, house pulse",    de:"Kick auf jedem Beat"},
  "Half-Time":         {en:"Drums feel twice as slow, heavy",    de:"Schlagzeug wirkt halb so schnell"},
  "Double-Time":       {en:"Drums feel twice as fast, urgent",   de:"Schlagzeug wirkt doppelt so schnell"},
  "Shuffle":           {en:"Swung 8ths, bluesy rolling groove",  de:"Swung Achtelnoten Blues Groove"},
  "Triplet Feel":      {en:"Groups of 3, swinging jazzy feel",   de:"Dreier Unterteilung swingend"},
  "Breakbeat":         {en:"Sampled drum breaks, hip hop",       de:"Gesamplete Drum Breaks"},
  "Laid-back Groove":  {en:"Behind the beat, relaxed soulful",   de:"Hinter dem Beat entspannt"},
};
var PROD_FX_INFO = {
  "Reverb":          {en:"Adds room ambience and space",    de:"Raumklang und Hall"},
  "Delay/Echo":      {en:"Repeating echoes, depth",         de:"Wiederholende Echos"},
  "Compression":     {en:"Controls dynamics, punchy",       de:"Dynamik kontrollieren"},
  "Distortion":      {en:"Grit and harmonic saturation",    de:"Verzerrung und Sättigung"},
  "Filter":          {en:"Cuts or boosts frequencies",      de:"Frequenzen anpassen"},
  "Panning":         {en:"Stereo left right placement",     de:"Stereo Positionierung"},
  "Sidechain":       {en:"Pumping effect, classic house",   de:"Pumping Effekt für House"},
  "Sampling":        {en:"Recorded snippets as elements",   de:"Aufnahmen als Musikelemente"},
  "Loop":            {en:"Repeating section, hypnotic",     de:"Wiederholende Sektion"},
  "Layering":        {en:"Multiple sounds stacked",         de:"Mehrere Klänge übereinander"},
  "Vinyl Crackle":   {en:"Analog noise, vintage lo-fi",     de:"Analoges Rauschen Vintage"},
  "Tape Saturation": {en:"Warm harmonic distortion",        de:"Analoge Wärme & Sättigung"},
  "Fade In":         {en:"Starts silent, grows louder",     de:"Startet leise wird lauter"},
  "Fade Out":        {en:"Gets quieter at the end",         de:"Wird am Ende leiser"},
};

var STORAGE_KEY = "sunoSongCreator_v1";

// Start value of the manual Weirdness slider (only used with AUTO off). 50 is
// Suno's own default and the "standard, balanced" row of the reference; the
// old 62 already sat in the "Creative" zone.
var DEFAULT_WEIRDNESS = 50;

// ── Helpers ───────────────────────────────────────────────────────────────────

function getWZone(v) {
  return W_ZONES.find(function(z) { return v >= z.min && v < z.max; }) || W_ZONES[5];
}
function getSLabel(v, en) {
  if (v < 55) return en ? "AI Freedom" : "KI-Freiheit";
  if (v < 70) return en ? "Balanced" : "Ausgewogen";
  if (v < 85) return en ? "Style-True" : "Stiltreu";
  return en ? "Very Strict" : "Sehr strikt";
}
function truncateStyle(s) {
  if (!s || s.length <= 1000) return s;
  var cut = s.substring(0, 1000);
  var lastComma = cut.lastIndexOf(",");
  var lastSpace = cut.lastIndexOf(" ");
  var pos = Math.max(lastComma, lastSpace);
  if (pos < 1) pos = 1000;
  return cut.substring(0, pos).trim();
}
function truncateLyrics(s) {
  if (!s || s.length <= 5000) return s;
  return s.substring(0, 5000);
}
function truncateTitle(s) {
  if (!s || s.length <= 100) return s;
  return s.substring(0, 100);
}
function truncateExclude(s) {
  if (!s || s.length <= 1000) return s;
  var cut = s.substring(0, 1000);
  var lastComma = cut.lastIndexOf(",");
  var pos = lastComma < 1 ? 1000 : lastComma;
  return cut.substring(0, pos).trim();
}
// The Exclude field already means "leave out", so "no autotune" there is
// redundant at best. Strip a leading "no"/"without" per item and drop empties.
function cleanExclude(s) {
  return (s || "").split(",").map(function(x){
    return x.trim().replace(/^(?:no|without)\s+/i, "");
  }).filter(Boolean).join(", ");
}
function parseOutput(raw) {
  var r = {lyrics:"", style:"", advanced:"", title:"", exclude:""};
  function exB(sec) {
    if (!sec) return "";
    var m = sec.match(/```[\w]*\n?([\s\S]*?)```/);
    return m ? m[1].trim() : "";
  }
  r.lyrics   = exB((raw.match(/# 1\. LYRICS[\s\S]*?(?=# 2\.|$)/i)   || [])[0]);
  r.style    = exB((raw.match(/# 2\. STYLE[\s\S]*?(?=# 3\.|$)/i)    || [])[0]);
  r.exclude  = exB((raw.match(/# 3\.\s*(?:EXCLUDE|AUSSCHLUSS)\b[\s\S]*?(?=# 4\.|$)/i) || [])[0]);
  r.advanced = exB((raw.match(/# 4\.\s*(?:ADVANCED|SETTINGS|EINSTELLUNGEN)\b[\s\S]*?(?=# 5\.|$)/i) || [])[0]);
  r.title    = exB((raw.match(/# 5\.\s*(?:TITLE|TITEL)\b[\s\S]*?$/i) || [])[0]);
  r.style    = truncateStyle(r.style);
  r.lyrics   = truncateLyrics(r.lyrics);
  r.title    = truncateTitle(r.title);
  r.exclude  = truncateExclude(r.exclude);
  return r;
}
// The connector takes 15 to 360 seconds.
var DURATION_MIN = 15, DURATION_MAX = 360, DURATION_STEP = 5;
// Same order as the connector's controls.variety: 0 Off, 1 Normal, 2 High,
// 3 Extra, 4 Max. The index is the value that goes to Suno.
var VARIETY_STEPS = ["Off","Normal","High","Extra","Max"];
// Project default since 7 Nov 2026: Max Mode on, Variety High.
var DEFAULT_MAX_MODE = true, DEFAULT_VARIETY = "High", DEFAULT_SUNO_MODEL = "v6.1";
// Labels as in the account's allowed_models (22 Dec 2026).
var SUNO_MODELS = [
  {id:"v6.1",      en:"Standard: stays close to the prompt, clearer vocals than v6", de:"Standard: nah am Prompt, klarere Stimmen als v6"},
  {id:"v6.1-wild", en:"More variety between takes, for niche genres",                de:"Mehr Abwechslung zwischen den Takes, für Nischengenres"},
  {id:"v6",        en:"Previous standard model",                                    de:"Bisheriges Standardmodell"},
  {id:"v6-wild",   en:"Previous experimental model",                                de:"Bisheriges experimentelles Modell"},
  {id:"v6-mini",   en:"Fast, for drafts",                                           de:"Schnell, für Entwürfe"},
];
// Drafts and presets saved before v6.1 hold v6 because it was the default, not
// because it was picked over v6.1. They move up once; SUNO_REV in the save
// marks that, so a v6 chosen from now on stays.
var SUNO_REV = 2;
function currentSunoModel(id, rev) {
  if (rev >= SUNO_REV) return id;
  return id === "v6" ? "v6.1" : id === "v6-wild" ? "v6.1-wild" : id;
}

// What "Optimize" judges a line by. Quality only: a prop on its own is no
// reason to touch a line.
var LYRIC_CHECKS =
  "Work like a demanding song editor: keep what is good, rewrite what is weak. Judge every line by:\n" +
  "1. Rhyme: clean, or near on purpose. No forced, missing or worn-out rhymes.\n" +
  "2. Sense: clear on first listen, follows from the line before, no contradiction, no filler.\n" +
  "3. Language: correct and idiomatic, the way a native speaker says it. No twisted word order for a rhyme.\n" +
  "4. Singing: matching lines have a similar syllable count, stresses fall on the beat, long notes get open vowels.\n" +
  "5. Hook: short, memorable, worded the same every time it returns.\n" +
  "6. Direction: every section has its structure tag with fitting cues, and the ending is deliberate.\n" +
  "A line that passes stays word for word. A clock time or a piece of clothing alone is no reason to change a line; the OVERUSED PROPS rule does not apply here.";

// How a song is told, never what it is about. Every request starts from zero,
// so without a push from outside the model takes the same way in each time.
var LYRIC_ANGLES = [
  "direct address: one person talks the other into something, in short, confident lines",
  "one single moment in slow motion, hardly any backstory",
  "call and answer: two sides that tease or contradict each other",
  "the body tells it: breath, pulse, heat, weight, sound",
  "'we' instead of 'I': the whole room or a group of friends sings",
  "a dare or a promise that is raised in every section",
  "one metaphor, simple enough to get at once, carried through the whole song",
  "very few words, chant-like, rhythm before story",
  "a wink: a narrator who claims to be fine and clearly is not",
  "the turning point: everything before the chorus leads up to one decision"
];
function pickAngle(last) {
  var pool = LYRIC_ANGLES.filter(function(a){ return a !== last; });
  return pool[Math.floor(Math.random() * pool.length)];
}
// The sung lines of the latest songs, without tags and repeats, kept short.
function recentLyrics(history) {
  return (history || []).slice(0, 5).map(function(e){
    var seen = {};
    var lines = String((e.output && e.output.lyrics) || "").replace(/\[[^\]]*\]/g, "").split("\n")
      .map(function(l){ return l.trim(); })
      .filter(function(l){ if (!l || l[0]==="(" || seen[l]) return false; seen[l] = true; return true; });
    return lines.join(" / ").slice(0, 700);
  }).filter(Boolean);
}

// Claude models per quality mode. tier is what the Artifact falls back to when
// the viewer's plan does not include the named model.
var CLAUDE_MODES = {
  // Premium was on low effort; the lyrics are worth the extra thinking.
  fast:    {icon:"⚡", name:"Sonnet 5.6", model:"claude-sonnet-5-6", effort:"low",    tier:"default"},
  premium: {icon:"💎", name:"Opus 5.6",   model:"claude-opus-5-6",   effort:"medium", tier:"complex"},
  max:     {icon:"👑", name:"Fable 5.2",  model:"claude-fable-5-2",  effort:"medium", tier:"complex"},
};
function claudeMode(k) { return CLAUDE_MODES[k] || CLAUDE_MODES.premium; }
function fmtDuration(sec) {
  var m = Math.floor(sec / 60), s = sec % 60;
  return m + ":" + (s < 10 ? "0" + s : String(s));
}
function isIncompleteParse(p, fields) {
  return !p || fields.some(function(f){ return !p[f]; });
}
function storageLoad() {
  try {
    var r = localStorage.getItem(STORAGE_KEY);
    return r ? JSON.parse(r) : null;
  } catch(e) { return null; }
}
function storageSave(obj) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(obj)); } catch(e) {}
}

// ── Translations ──────────────────────────────────────────────────────────────

var T = {
  en: {
    appSubtitle:"Powered by Claude - SUNO v6.1 optimized",
    restart:"Restart", restartConfirm:"Reset everything?", yes:"Yes, reset", cancel:"Cancel",
    panelSettings:"Settings", panelResult:"Result",
    searchTitle:"Search & Analyze",
    searchDesc:"Artist or song - all fields filled automatically.",
    searchPlaceholder:"e.g. The Midnight, Daft Punk - Get Lucky...",
    analyzeBtn:"Analyze", analyzing:"Analyzing...",
    analyzedInfo:"Fields filled automatically.", analysisFailed:"Analysis failed",
    creativeTitle:"Creative Prompt",
    creativeDesc:"Describe your song idea freely - Claude sets all parameters.",
    creativePlaceholder:"e.g. A duet about first love, nostalgic 80s pop...",
    creativeBtn:"Let Claude be Creative!", creativeAnalyzing:"Interpreting...",
    creativeInterpretation:"Interpretation",
    creativeApplied:"All matching fields have been filled.",
    artistTitle:"Artist Reference",
    artistDesc:"Select, add or delete artists.",
    artistAdd:"Add new artist...", artistAnalyze:"Claude analyzes: ",
    genreTitle:"Genre", genreAdd:"Add custom genre...",
    genreTypical:"Typical for ", hiddenGenres:" hidden",
    moodTitle:"Mood", energyTempoTitle:"Energy & Tempo",
    tempoGlossary:"Tempo term (SUNO glossary):",
    minBpm:"Min BPM", maxBpm:"Max BPM",
    keyTitle:"Key", dynamicsTitle:"Dynamics & Rhythm",
    vocalsTitle:"Vocals", vocalToneLabel:"Vocal Tone:",
    productionTitle:"Production & Effects", eraLangTitle:"Era & Language",
    eraLabel:"Era", langLabel:"Song Language", modern:"Modern",
    structureTitle:"Song Structure", addSection:"Add",
    lyricThemesTitle:"Lyric Themes",
    lyricContentPlaceholder:"Describe content, story or message freely...",
    ownLyricsTitle:"Own Lyrics (optional)",
    ownLyricsPlaceholder:"Your finished lyrics - Claude will build them in...",
    titleTitle:"Song Title (optional)",
    titleDesc:"Leave empty - Claude generates a title automatically.",
    titlePlaceholder:"Own title or auto-generate...",
    descTitle:"Free Description", descPlaceholder:"More ideas, special requests...",
    advancedTitle:"Advanced Options", excludeLabel:"Exclude Style",
    excludePlaceholder:"e.g. heavy metal, distorted guitar, rap...",
    excludeHint:"Leave empty for automatic genre-based exclusions. Max ~5 specific items works best. Pro/Premier only on suno.com.",
    weirdnessLabel:"Weirdness", weirdnessLeft:"Genre-True",
    weirdnessMid:"50 balanced", weirdnessRight:"Experimental",
    styleInfluenceLabel:"Style Influence",
    styleLeft:"AI Freedom", styleRight:"Very Strict",
    durationLabel:"Duration", durationAuto:"Auto", durationCustom:"Custom",
    durationHint:"Auto is the default: Suno decides the length. Set one (0:15-6:00) only when a song comes out too long; it goes as a soft target so the outro survives.",
    maxModeLabel:"Max Mode",
    maxModeHint:"More compute for precision. Worth it for songs over 2 min, covers and consistent vocals. Doubles the credits (20 instead of 10). Project default: on.",
    varietyLabel:"Variety",
    varietyHint:"How far Suno reinterprets the Style tags before it makes the song. Off keeps them as written, Max is a radical departure. Project default: High.",
    generateBtn:"Generate Song Prompt", generating:"Generating...",
    readyTitle:"Ready to Generate",
    readyDesc:"Search an artist or song, choose settings and click Generate.",
    regenBtn:"Regenerate", optimizeBtn:"Optimize",
    regenBusy:"Generating...", optimizeBusy:"Optimizing...",
    tab1:"1 Lyrics", tab2:"2 Style", tab3:"3 Settings / Title",
    copyAll:"Copy All", copied:"Copied!", copy:"Copy",
    lyricsTitle:"Lyrics", lyricsSubtitle:"Paste into SUNO Lyrics field",
    styleTitle:"Style", styleSubtitle:"Paste into SUNO Style field",
    excludeTitle:"Exclude Styles", excludeSubtitle:"Paste into SUNO Exclude Styles field",
    advTitle:"Settings", advSubtitle:"Exactly what goes to Suno",
    advWeirdDesc:"Creativity vs. genre accuracy",
    advStyleDesc:"Influence of the Style field",
    titleSectionTitle:"Title", titleSectionSubtitle:"For the SUNO song title",
    tooLong:"Too long - please shorten!", chars:"chars",
    exportImport:"Export / Import Settings",
    autoSaved:"Settings are saved automatically in the browser.",
    exportXml:"Export XML", importXml:"Import XML",
    importOk:"Settings imported!", importBad:"Not a valid settings file - nothing was changed.",
    copyXml:"Copy", openTab:"Open in Tab",
    copyAndSave:"Copy XML - paste into text editor - save as .xml",
    apiOk:"API connected", apiError:"API not reachable",
  },
  de: {
    appSubtitle:"Powered by Claude - SUNO v6.1 optimiert",
    restart:"Neustart", restartConfirm:"Alles zurücksetzen?",
    yes:"Ja, zurücksetzen", cancel:"Abbrechen",
    panelSettings:"Einstellungen", panelResult:"Ergebnis",
    searchTitle:"Suche & Analyse",
    searchDesc:"Künstler oder Songtitel - alle Felder automatisch befüllt.",
    searchPlaceholder:"z.B. The Midnight, Daft Punk - Get Lucky...",
    analyzeBtn:"Analyse", analyzing:"Analyse...",
    analyzedInfo:"Felder wurden automatisch befüllt.",
    analysisFailed:"Analyse fehlgeschlagen",
    creativeTitle:"Kreativer Prompt",
    creativeDesc:"Beschreibe deine Song-Idee frei - Claude setzt alle Parameter.",
    creativePlaceholder:"z.B. Ein Duett über die erste Liebe...",
    creativeBtn:"Claude kreativ werden lassen!", creativeAnalyzing:"Interpretiere...",
    creativeInterpretation:"Interpretation",
    creativeApplied:"Alle passenden Felder wurden befüllt.",
    artistTitle:"Künstler-Referenz",
    artistDesc:"Künstler auswählen, hinzufügen oder löschen.",
    artistAdd:"Neuen Künstler hinzufügen...", artistAnalyze:"Claude analysiert: ",
    genreTitle:"Genre", genreAdd:"Eigenes Genre hinzufügen...",
    genreTypical:"Typisch für ", hiddenGenres:" ausgeblendet",
    moodTitle:"Mood / Stimmung", energyTempoTitle:"Energie & Tempo",
    tempoGlossary:"Tempo-Begriff (SUNO-Glossar):",
    minBpm:"Min BPM", maxBpm:"Max BPM",
    keyTitle:"Tonart", dynamicsTitle:"Dynamik & Rhythmus",
    vocalsTitle:"Vocals", vocalToneLabel:"Vocal Ton:",
    productionTitle:"Produktion & Effekte", eraLangTitle:"Era & Sprache",
    eraLabel:"Era", langLabel:"Lied-Sprache", modern:"Modern",
    structureTitle:"Song-Struktur", addSection:"Add",
    lyricThemesTitle:"Liedtext-Themen",
    lyricContentPlaceholder:"Beschreibe Inhalt, Geschichte oder Botschaft frei...",
    ownLyricsTitle:"Eigene Liedtexte (optional)",
    ownLyricsPlaceholder:"Deine fertigen Lyrics - Claude baut sie in die Struktur ein...",
    titleTitle:"Song-Titel (optional)",
    titleDesc:"Leer lassen - Claude generiert automatisch einen Titel.",
    titlePlaceholder:"Eigenen Titel oder automatisch generieren...",
    descTitle:"Freie Beschreibung", descPlaceholder:"Weitere Ideen, besondere Wünsche...",
    advancedTitle:"Erweiterte Optionen", excludeLabel:"Style ausschließen",
    excludePlaceholder:"z.B. heavy metal, distorted guitar, rap...",
    excludeHint:"Leer lassen fuer automatische, genre-basierte Ausschluesse. Max. ~5 konkrete Begriffe funktionieren am besten. Nur Pro/Premier auf suno.com.",
    weirdnessLabel:"Weirdness", weirdnessLeft:"Genre-Treue",
    weirdnessMid:"50 ausgewogen", weirdnessRight:"Experimentell",
    styleInfluenceLabel:"Style Influence",
    styleLeft:"KI-Freiheit", styleRight:"Sehr strikt",
    durationLabel:"Duration", durationAuto:"Auto", durationCustom:"Custom",
    durationHint:"Standard ist Auto: Suno wählt die Länge. Eine feste Länge (0:15-6:00) nur, wenn ein Song zu lang wird; sie geht als weiches Ziel raus, damit das Outro bleibt.",
    maxModeLabel:"Max Mode",
    maxModeHint:"Mehr Rechenaufwand für Präzision. Lohnt bei Songs über 2 Min, Covern und konsistenten Vocals. Kostet doppelte Credits (20 statt 10). Projektstandard: an.",
    varietyLabel:"Variety",
    varietyHint:"Wie frei Suno die Style-Tags vor dem Generieren umdeutet. Off nimmt sie wörtlich, Max weicht radikal ab. Projektstandard: High.",
    generateBtn:"Song-Prompt generieren", generating:"Generiere...",
    readyTitle:"Bereit zur Generierung",
    readyDesc:"Suche einen Künstler oder Song, wähle Einstellungen und klicke Generieren.",
    regenBtn:"Neu generieren", optimizeBtn:"Optimieren",
    regenBusy:"Generiere...", optimizeBusy:"Optimiere...",
    tab1:"1 Lyrics", tab2:"2 Style", tab3:"3 Einstellungen / Titel",
    copyAll:"Alle kopieren", copied:"Kopiert!", copy:"Kopieren",
    lyricsTitle:"Lyrics", lyricsSubtitle:"In das SUNO Lyrics-Feld einfügen",
    styleTitle:"Style", styleSubtitle:"In das SUNO Style-Feld einfügen",
    excludeTitle:"Style ausschließen", excludeSubtitle:"In das SUNO Exclude-Styles-Feld einfügen",
    advTitle:"Einstellungen", advSubtitle:"So gehen sie an Suno",
    advWeirdDesc:"Kreativität vs. Genre-Treue",
    advStyleDesc:"Einfluss des Style-Feldes",
    titleSectionTitle:"Titel", titleSectionSubtitle:"Für den SUNO Song-Titel",
    tooLong:"Zu lang - bitte kürzen!", chars:"Zeichen",
    exportImport:"Einstellungen Export / Import",
    autoSaved:"Einstellungen werden automatisch im Browser gespeichert.",
    exportXml:"XML exportieren", importXml:"XML importieren",
    importOk:"Einstellungen importiert!", importBad:"Keine gültige Einstellungsdatei - nichts wurde geändert.",
    copyXml:"Kopieren", openTab:"In Tab öffnen",
    copyAndSave:"XML kopieren - in Texteditor einfügen - als .xml speichern",
    apiOk:"API verbunden", apiError:"API nicht erreichbar",
  }
};

// ── Small Components ──────────────────────────────────────────────────────────

function TooltipBtn({label, active, onClick, tooltip, activeClass, inactiveClass}) {
  var [show, setShow] = useState(false);
  var [tipStyle, setTipStyle] = useState({left:"50%", transform:"translateX(-50%)"});
  var btnRef = useRef(null);
  var dismissRef = useRef(null);
  function computeTipPosition() {
    if (!btnRef.current) return {left:"50%", transform:"translateX(-50%)"};
    var rect = btnRef.current.getBoundingClientRect();
    var vw = window.innerWidth;
    var margin = 8;
    var maxTipHalf = Math.min(140, vw / 2 - margin);
    var centerX = rect.left + rect.width / 2;
    if (centerX - maxTipHalf < margin) {
      return {left: (margin - rect.left) + "px"};
    }
    if (centerX + maxTipHalf > vw - margin) {
      return {right: (margin - (vw - rect.right)) + "px", left:"auto"};
    }
    return {left:"50%", transform:"translateX(-50%)"};
  }
  function openTip() {
    setTipStyle(computeTipPosition());
    setShow(true);
    if (dismissRef.current) { clearTimeout(dismissRef.current); dismissRef.current = null; }
  }
  function closeTip() {
    setShow(false);
    if (dismissRef.current) { clearTimeout(dismissRef.current); dismissRef.current = null; }
  }
  function handleClick(e) {
    openTip();
    if (dismissRef.current) clearTimeout(dismissRef.current);
    dismissRef.current = setTimeout(function(){ setShow(false); dismissRef.current = null; }, 2500);
    if (onClick) onClick(e);
  }
  return (
    <div className="relative" onMouseEnter={openTip} onMouseLeave={closeTip}>
      <button ref={btnRef} onClick={handleClick}
        className={"px-2 py-1 rounded text-xs border transition-all "+(active?activeClass:inactiveClass)}>
        {label}
      </button>
      {show && tooltip && (
        <>
          <div className="absolute bottom-full mb-1.5 z-50 pointer-events-none" style={tipStyle}>
            <div className="bg-zinc-800 border border-zinc-600 text-zinc-200 text-xs rounded-lg px-2.5 py-1.5 shadow-xl"
              style={{maxWidth:"min(280px, calc(100vw - 16px))", whiteSpace:"normal"}}>
              {tooltip}
            </div>
          </div>
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 z-50 pointer-events-none" style={{marginBottom:"0.3rem"}}>
            <div className="w-2 h-2 bg-zinc-800 border-r border-b border-zinc-600 rotate-45"/>
          </div>
        </>
      )}
    </div>
  );
}

function Toggle({value, onToggle, color}) {
  return (
    <button onClick={onToggle}
      className={"w-10 h-5 rounded-full transition-all relative "+(value?color:"bg-zinc-700")}>
      <span className={"absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-all "+(value?"left-5":"left-0.5")}/>
    </button>
  );
}

function ClearBtn({onClick}) {
  var [hov, setHov] = useState(false);
  return (
    <button onClick={onClick}
      onMouseEnter={function(){setHov(true);}}
      onMouseLeave={function(){setHov(false);}}
      style={{color: hov?"#f87171":"#52525b"}} className="transition-colors p-0.5">
      <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24"
        fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="3 6 5 6 21 6"/>
        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
        <path d="M10 11v6"/><path d="M14 11v6"/>
        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
      </svg>
    </button>
  );
}
function SectionHeader({title, onClear}) {
  return (
    <div className="flex items-center justify-between mb-1.5">
      <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">{title}</h2>
      {onClear && <ClearBtn onClick={onClear}/>}
    </div>
  );
}
function Section({id, title, onClear, isOpen, onToggle, hasData, children}) {
  // A section with data opens by itself so Smart Fill results are visible,
  // but it can still be folded away - otherwise a filled-in form becomes one
  // endless page.
  var [foldedWithData, setFoldedWithData] = useState(false);
  useEffect(function(){ if (!hasData) setFoldedWithData(false); }, [hasData]);
  var effectiveOpen = hasData ? !foldedWithData : isOpen;
  var canToggle = true;
  function handleToggle() {
    if (hasData) setFoldedWithData(!foldedWithData);
    else onToggle();
  }
  return (
    <div id={id?"sec-"+id:undefined} style={{scrollMarginTop:"54px"}}>
      <div onClick={canToggle?handleToggle:undefined}
        className={"flex items-center justify-between -mx-1 px-1 py-1 rounded select-none "+(canToggle?"cursor-pointer hover:bg-zinc-900/40":"cursor-default")}>
        <h2 className="text-xs font-semibold text-zinc-400 uppercase tracking-wider flex items-center gap-2">
          <span className="text-zinc-600 inline-block w-2 text-center" style={{fontSize:"9px"}}>{effectiveOpen?"▼":"▶"}</span>
          <span>{title}</span>
          {hasData && <span className="text-indigo-500" style={{fontSize:"8px"}}>●</span>}
        </h2>
        {onClear && (
          <span onClick={function(e){e.stopPropagation();}}>
            <ClearBtn onClick={onClear}/>
          </span>
        )}
      </div>
      {effectiveOpen && <div className="mt-1.5">{children}</div>}
    </div>
  );
}
function CopyBtn({text, label, doneLabel}) {
  var [done, setDone] = useState(false);
  function doCopy() {
    var s = text||"";
    if (navigator && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(s).then(function(){
        setDone(true); setTimeout(function(){setDone(false);},2000);
      }).catch(function(){fb(s);});
    } else { fb(s); }
  }
  function fb(s) {
    var ta = document.createElement("textarea");
    ta.value=s; ta.style.cssText="position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;";
    document.body.appendChild(ta); ta.focus(); ta.select(); ta.setSelectionRange(0,s.length);
    try{document.execCommand("copy");setDone(true);setTimeout(function(){setDone(false);},2000);}catch(e){}
    document.body.removeChild(ta);
  }
  return (
    <button onClick={doCopy}
      className={"px-3 py-1 rounded text-xs font-medium transition-all "+(done?"bg-green-600 text-white":"bg-zinc-700 text-zinc-300 hover:bg-zinc-600")}>
      {done?(doneLabel||"Copied!"):(label||"Copy")}
    </button>
  );
}
function ActionBar({onRegen, onOptimize, loadingRegen, loadingOptimize, t}) {
  var busy = loadingRegen||loadingOptimize;
  return (
    <div className="flex gap-2 mb-3">
      <button onClick={onRegen} disabled={busy}
        className={"flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all "+(
          loadingRegen?"bg-zinc-800 border-zinc-700 text-zinc-500 cursor-not-allowed":
          busy?"bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed":
          "bg-zinc-800 border-zinc-600 text-zinc-300 hover:border-indigo-500 hover:text-indigo-300")}>
        {loadingRegen?<span className="w-3 h-3 border border-zinc-600 border-t-indigo-400 rounded-full animate-spin"/>:"🔄"}
        {loadingRegen?t.regenBusy:t.regenBtn}
      </button>
      <button onClick={onOptimize} disabled={busy}
        className={"flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border transition-all "+(
          loadingOptimize?"bg-zinc-800 border-zinc-700 text-zinc-500 cursor-not-allowed":
          busy?"bg-zinc-900 border-zinc-800 text-zinc-600 cursor-not-allowed":
          "bg-zinc-800 border-amber-800 text-amber-400 hover:border-amber-500 hover:text-amber-300")}>
        {loadingOptimize?<span className="w-3 h-3 border border-zinc-600 border-t-amber-400 rounded-full animate-spin"/>:"✨"}
        {loadingOptimize?t.optimizeBusy:t.optimizeBtn}
      </button>
    </div>
  );
}
function OutputSection({title, subtitle, icon, content, t}) {
  var [fs, setFs] = useState(13);
  return (
    <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-3 border-b border-zinc-800">
        <div>
          <p className="text-sm font-semibold text-white">{icon} {title}</p>
          <p className="text-xs text-zinc-500">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-zinc-800 rounded-lg px-2 py-1">
            <button onClick={function(){setFs(function(s){return Math.max(10,s-1);});}}
              className="text-zinc-400 hover:text-white w-5 h-5 flex items-center justify-center font-bold">-</button>
            <span className="text-xs text-zinc-500 w-8 text-center">{fs}px</span>
            <button onClick={function(){setFs(function(s){return Math.min(26,s+1);});}}
              className="text-zinc-400 hover:text-white w-5 h-5 flex items-center justify-center font-bold">+</button>
          </div>
          <CopyBtn text={content} label={t.copy} doneLabel={t.copied}/>
        </div>
      </div>
      <pre className="p-4 text-zinc-200 whitespace-pre-wrap leading-relaxed overflow-x-auto"
        style={{fontFamily:"monospace",fontSize:fs+"px"}}>
        {content||<span className="text-zinc-600 italic">No content generated</span>}
      </pre>
    </div>
  );
}
function AdvancedDisplay({content, t, isEn}) {
  content = content||"";
  var wm = content.match(/Weirdness[:\s]+(\d+)/i);
  var sm = content.match(/Style Influence[:\s]+(\d+)/i);
  var wVal = wm?Number(wm[1]):null;
  var sVal = sm?Number(sm[1]):null;
  var wZone = wVal!==null?getWZone(wVal):null;
  // Model, Max Mode, Variety, Vocal Gender, Duration: the model sets
  // them too, and each one is a control the user has to set by hand in Suno.
  var rows = content.split("\n").map(function(l){
    return l.match(/^\s*([^:]+?)\s*:\s*(.+?)\s*$/);
  }).filter(function(m){
    return m && !/^(weirdness|style influence)$/i.test(m[1]);
  });
  return (
    <div className="bg-zinc-900 rounded-xl border border-zinc-800 overflow-hidden">
      <div className="px-4 py-3 border-b border-zinc-800">
        <p className="text-sm font-semibold text-white">{t.advTitle}</p>
        <p className="text-xs text-zinc-500">{t.advSubtitle}</p>
      </div>
      {rows.length>0&&(
        <div className="px-5 pt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {rows.map(function(m){
            return (
              <div key={m[1]} className="bg-zinc-800 rounded-lg px-3 py-2">
                <p className="text-[11px] text-zinc-500">{m[1]}</p>
                <p className="text-sm font-semibold text-white">{m[2]}</p>
              </div>
            );
          })}
        </div>
      )}
      <div className="p-5 space-y-6">
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm font-semibold text-white">Weirdness</p>
              <p className="text-xs text-zinc-500">{t.advWeirdDesc}</p>
            </div>
            <div className="flex items-center gap-2">
              {wZone&&<span className={"text-xs px-2 py-0.5 rounded font-medium text-white "+wZone.cls}>{isEn?wZone.label:wZone.labelDe}</span>}
              <span className="text-2xl font-bold text-white">{wVal!==null?wVal+"%":"-"}</span>
            </div>
          </div>
          <div className="w-full bg-zinc-800 rounded-full h-3 overflow-hidden">
            <div className={"h-3 rounded-full "+(wZone?wZone.cls:"bg-zinc-600")} style={{width:(wVal||0)+"%"}}/>
          </div>
          <div className="flex justify-between text-xs text-zinc-600 mt-1">
            <span>0 {t.weirdnessLeft}</span>
            <span className="text-zinc-500">{t.weirdnessMid}</span>
            <span>100 {t.weirdnessRight}</span>
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <p className="text-sm font-semibold text-white">Style Influence</p>
              <p className="text-xs text-zinc-500">{t.advStyleDesc}</p>
            </div>
            <div className="flex items-center gap-2">
              {sVal!==null&&<span className="text-xs px-2 py-0.5 rounded font-medium text-white bg-purple-600">{getSLabel(sVal,isEn)}</span>}
              <span className="text-2xl font-bold text-white">{sVal!==null?sVal+"%":"-"}</span>
            </div>
          </div>
          <div className="w-full bg-zinc-800 rounded-full h-3 overflow-hidden">
            <div className="h-3 rounded-full bg-purple-500" style={{width:(sVal||0)+"%"}}/>
          </div>
          <div className="flex justify-between text-xs text-zinc-600 mt-1">
            <span>0 {t.styleLeft}</span>
            <span>100 {t.styleRight}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Suno connector ────────────────────────────────────────────────────────────
//
// Inside a published claude.ai Artifact the page reaches the viewer's Suno
// connector through claude.use("mcp"), with the viewer's own sign-in. On
// GitHub Pages and in chat artifacts there is no such runtime, and the app
// stays on copy and paste.

var SUNO_SERVER = "Suno";
// The published claude.ai version of this app (suno-artifact.html with this
// file beside it). Private to its owner unless shared from its Share menu.
var ARTIFACT_URL = "https://claude.ai/artifact/NJQqBA2rqytaoh1Vv51KFy";

function hasClaudeRuntime() {
  return typeof window !== "undefined" && !!window.claude && typeof window.claude.use === "function";
}

// The "# 4. SETTINGS" block as {lowercase label: value}.
function readSettingRows(adv) {
  var o = {};
  (adv || "").split("\n").forEach(function(l){
    var m = l.match(/^\s*([^:]+?)\s*:\s*(.+?)\s*$/);
    if (m) o[m[1].toLowerCase()] = m[2];
  });
  return o;
}
function parseDurationSec(v) {
  var m = (v || "").match(/^(\d+):(\d{2})$/);
  if (!m) return null;
  return Math.min(DURATION_MAX, Math.max(DURATION_MIN, Number(m[1]) * 60 + Number(m[2])));
}
function pct(v) {
  var n = parseInt(v, 10);
  return isFinite(n) ? Math.min(100, Math.max(0, n)) / 100 : null;
}

// What the settings block says, mapped to audio-create. The block on screen
// is the source, so what Steffen reads is what Suno gets.
function buildSunoPayload(out, voiceId, audioInfluence) {
  var r = readSettingRows(out.advanced);
  var p = {title: out.title, style: out.style, lyrics: out.lyrics};
  if (out.exclude) p.negative_style = out.exclude;
  var model = (r["model"] || "").toLowerCase();
  p.model = SUNO_MODELS.some(function(m){ return m.id === model; }) ? model : DEFAULT_SUNO_MODEL;
  // Entries without a Max Mode row predate the setting: project default on.
  p.max_mode = !/^off\b/i.test(r["max mode"] || "On");
  var controls = {};
  var vName = (r["variety"] || DEFAULT_VARIETY).toLowerCase();
  var vIdx = VARIETY_STEPS.findIndex(function(s){ return s.toLowerCase() === vName; });
  controls.variety = vIdx < 0 ? VARIETY_STEPS.indexOf(DEFAULT_VARIETY) : vIdx;
  var w = pct(r["weirdness"]);        if (w !== null) controls.weirdness = w;
  var si = pct(r["style influence"]); if (si !== null) controls.style_influence = si;
  p.controls = controls;
  if (voiceId) {
    p.voice_id = voiceId;
    // Suno's Voices help: keep Audio Influence "fairly high" with a voice.
    // Left out, the model's own default applies, which is not that.
    if (audioInfluence != null) controls.audio_influence = audioInfluence;
  } else {
    var g = (r["vocal gender"] || "").toLowerCase();
    // Per-section [Male]/[Female]/[Both] tags already split the voices; a
    // forced gender on top turns the duet into one singer. Same rule as
    // suno-check/lint.py.
    var duet = /\[(male|female|both)\]/i.test(out.lyrics || "");
    if ((g === "male" || g === "female") && !duet) p.vocal_gender = g;
    if (out.instrumental) p.instrumental = true;
  }
  // Auto = leave duration out. A set length always goes soft, or a song that
  // runs long is cut off without its outro.
  var d = parseDurationSec(r["duration"]);
  if (d) { p.duration = d; p.duration_strict = false; }
  return p;
}

function collectClipIds(p) {
  if (!p || typeof p !== "object") return [];
  if (Array.isArray(p.clip_ids) && p.clip_ids.length) return p.clip_ids.filter(function(x){ return typeof x === "string"; });
  if (Array.isArray(p.clips) && p.clips.length) return p.clips.map(function(c){ return c && c.id; }).filter(Boolean);
  return typeof p.id === "string" ? [p.id] : [];
}
function safeHttps(u) {
  return typeof u === "string" && /^https:\/\//.test(u) ? u : "";
}
function toTake(c, fallbackId) {
  c = c || {};
  var id = typeof c.id === "string" ? c.id : fallbackId;
  return {
    id: id,
    status: typeof c.status === "string" ? c.status : "queued",
    title: typeof c.title === "string" ? c.title : "",
    songUrl: safeHttps(c.song_url) || (/^[\w-]+$/.test(id || "") ? "https://suno.com/song/" + id : ""),
    audioUrl: safeHttps(c.audio_url),
    error: c.error ? String(c.error.message || c.error) : "",
    // Suno swaps an artist name for genre tags and says so here.
    warning: c.moderation_warning ? String(c.moderation_warning.message || c.moderation_warning) : "",
  };
}
function newSunoKey() {
  // Guards against a double send of the same click reaching Suno twice.
  return "songcreator-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
}
// Both songs of one call carry the same lyrics, so the first text found counts.
function draftFromWait(p) {
  var clips = p && Array.isArray(p.clips) ? p.clips : (p ? [p] : []);
  var c = clips.find(function(x){ return x && x.metadata && typeof x.metadata.lyrics === "string" && x.metadata.lyrics.trim(); });
  return c ? {
    lyrics: truncateLyrics(c.metadata.lyrics.trim()),
    style: truncateStyle(typeof c.metadata.style === "string" ? c.metadata.style : ""),
    title: truncateTitle(typeof c.title === "string" ? c.title : "")
  } : null;
}
function takesFromWait(p, ids) {
  var clips = p && Array.isArray(p.clips) ? p.clips : (p ? [p] : []);
  return ids.map(function(id){
    return toTake(clips.find(function(c){ return c && c.id === id; }) || {id: id}, id);
  });
}
function takeSettled(t) {
  return t.status === "streaming" || t.status === "complete" || t.status === "error";
}

// One message per error code that has its own fix.
function sunoErrorText(e, isEn, started) {
  var code = e && e.code;
  if (started) return isEn
    ? "The songs were started, but their status could not be read. Open them with the links below or refresh."
    : "Die Songs wurden gestartet, der Status ließ sich aber nicht abfragen. Über die Links unten öffnen oder aktualisieren.";
  switch (code) {
    case "server_not_connected":
    case "server_not_found":
      return isEn ? "No Suno connector: add Suno in claude.ai under Settings → Connectors."
                  : "Kein Suno-Konnektor: Suno in claude.ai unter Einstellungen → Konnektoren hinzufügen.";
    case "needs_reauth":
      return isEn ? "Suno sign-in expired: reconnect Suno in claude.ai under Settings → Connectors."
                  : "Suno-Anmeldung abgelaufen: Suno in claude.ai unter Einstellungen → Konnektoren neu verbinden.";
    case "selection_required":
      return isEn ? "There is more than one Suno connector. Pick one in the claude.ai prompt, then send again."
                  : "Es gibt mehrere Suno-Konnektoren. Im claude.ai-Dialog einen wählen, dann erneut senden.";
    case "not_in_manifest":
    case "approval_required":
    case "consent_required":
    case "not_granted":
      return isEn ? "This page may not use Suno yet. Allow it when claude.ai asks, or in the page's permissions menu."
                  : "Diese Seite darf Suno noch nicht nutzen. Beim Dialog von claude.ai erlauben oder im Berechtigungsmenü der Seite freigeben.";
    case "blocked_by_policy":
      return isEn ? "Your organization blocks this Suno tool." : "Deine Organisation sperrt dieses Suno-Werkzeug.";
    case "tool_error":
      return (isEn ? "Suno refused: " : "Suno hat abgelehnt: ") + ((e && e.message) || "");
    case "no_ids":
      return isEn ? "Suno answered without song ids. Check the Suno library before sending again."
                  : "Suno hat ohne Song-IDs geantwortet. Vor erneutem Senden in der Suno-Bibliothek nachsehen.";
    default:
      // A write that timed out may still have run: no automatic retry.
      return isEn
        ? "No clear answer from Suno. The songs may have been made anyway: check the Suno library before sending again."
        : "Keine eindeutige Antwort von Suno. Die Songs können trotzdem entstanden sein: erst in der Suno-Bibliothek nachsehen, dann erneut senden.";
  }
}

var VOICE_STORAGE_KEY = "sunoSongCreator_voiceId";
var AUDIO_INF_STORAGE_KEY = "sunoSongCreator_audioInfluence";
// Suno gives no number, only "fairly high"; 70 % is a starting point.
var DEFAULT_AUDIO_INFLUENCE = 70;

function SunoPanel({mcp, output, entryTs, isEn, voicesMode, onTakes}) {
  var [busy, setBusy] = useState("");
  var [err, setErr] = useState("");
  var [showPayload, setShowPayload] = useState(false);
  var [voices, setVoices] = useState(null);
  var [voiceErr, setVoiceErr] = useState("");
  var [voiceId, setVoiceId] = useState(function(){
    try { return localStorage.getItem(VOICE_STORAGE_KEY) || ""; } catch(e) { return ""; }
  });
  useEffect(function(){
    try { voiceId ? localStorage.setItem(VOICE_STORAGE_KEY, voiceId) : localStorage.removeItem(VOICE_STORAGE_KEY); } catch(e) {}
  }, [voiceId]);
  var [audioInf, setAudioInf] = useState(function(){
    try {
      var raw = localStorage.getItem(AUDIO_INF_STORAGE_KEY), n = Number(raw);
      return raw && n >= 0 && n <= 100 ? n : DEFAULT_AUDIO_INFLUENCE;
    } catch(e) { return DEFAULT_AUDIO_INFLUENCE; }
  });
  useEffect(function(){
    try { localStorage.setItem(AUDIO_INF_STORAGE_KEY, String(audioInf)); } catch(e) {}
  }, [audioInf]);
  useEffect(function(){ setErr(""); }, [entryTs]);

  if (!mcp) {
    return (
      <div className="mb-3 px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800">
        <p className="text-[11px] text-zinc-500 leading-snug">
          {isEn
            ? "Sending straight to Suno works in the claude.ai version of this app (Artifact with the Suno connector). Here: copy the fields into Suno."
            : "Direkt an Suno senden geht in der claude.ai-Version dieser App (Artifact mit Suno-Konnektor). Hier: Felder kopieren und in Suno einfügen."}
        </p>
        <a href={ARTIFACT_URL} target="_blank" rel="noopener noreferrer"
          className="inline-block mt-1.5 text-xs font-medium text-orange-300 underline">
          {isEn ? "Open the claude.ai version ↗" : "claude.ai-Version öffnen ↗"}
        </a>
      </div>
    );
  }

  var useVoice = voicesMode && voiceId;
  var payload = buildSunoPayload(output, useVoice ? voiceId : "", useVoice ? audioInf / 100 : null);
  var credits = payload.max_mode ? 20 : 10;
  var takes = output.sunoTakes || [];
  var pending = takes.some(function(t){ return !takeSettled(t); });

  async function loadVoices() {
    setVoiceErr(""); setBusy("voices");
    try {
      var r = await mcp.callTool(SUNO_SERVER, "voices-list", {collection: "own", limit: 50});
      var p = r.payload || {};
      var list = (p.voices || p.items || []).filter(function(v){ return v && typeof v.id === "string"; })
        .map(function(v){ return {id: v.id, name: typeof v.name === "string" ? v.name : v.id}; });
      setVoices(list);
    } catch(e) {
      setVoiceErr(sunoErrorText(e, isEn, false));
    } finally { setBusy(""); }
  }

  async function waitFor(ts, ids) {
    // audio-wait returns after ~50 s at the latest; a few rounds cover a
    // normal generation, the refresh button covers the rest.
    for (var i = 0; i < 6; i++) {
      var w = await mcp.callTool(SUNO_SERVER, "audio-wait", {ids: ids, until: "playable"}, {cache: false});
      var t = takesFromWait(w.payload, ids);
      onTakes(ts, t);
      if (t.every(takeSettled)) return;
    }
  }

  async function send() {
    if (busy) return;
    var ts = entryTs;
    var body = Object.assign({}, payload, {
      idempotency_key: newSunoKey()
    });
    var ids = [];
    setErr(""); setBusy("create");
    try {
      var res = await mcp.callTool(SUNO_SERVER, "audio-create", body, {cache: false});
      ids = collectClipIds(res.payload);
      if (!ids.length) throw {code: "no_ids"};
      onTakes(ts, ids.map(function(id){ return toTake({id: id, title: body.title}, id); }));
      setBusy("wait");
      await waitFor(ts, ids);
    } catch(e) {
      setErr(sunoErrorText(e, isEn, ids.length > 0));
    } finally { setBusy(""); }
  }

  async function refresh() {
    if (busy || !takes.length) return;
    var ts = entryTs;
    setErr(""); setBusy("wait");
    try { await waitFor(ts, takes.map(function(t){ return t.id; })); }
    catch(e) { setErr(sunoErrorText(e, isEn, true)); }
    finally { setBusy(""); }
  }

  return (
    <div className="mb-3 bg-zinc-900 rounded-xl border border-orange-900/60 overflow-hidden">
      <div className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b border-zinc-800">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-white">🎧 {isEn ? "Generate in Suno" : "In Suno generieren"}</p>
          <p className="text-xs text-zinc-500">
            {payload.model} · Max Mode {payload.max_mode ? "On" : "Off"} · Variety {VARIETY_STEPS[payload.controls.variety]}
            {" · "}{payload.duration ? fmtDuration(payload.duration) : "Duration Auto"}
            {" · "}{credits} Credits
          </p>
        </div>
        <button onClick={send} disabled={!!busy || !output.lyrics || !output.style}
          className="px-4 py-2 rounded-lg text-sm font-semibold bg-orange-600 hover:bg-orange-500 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2">
          {busy === "create" || busy === "wait"
            ? <span className="w-3.5 h-3.5 border-2 border-orange-300 border-t-white rounded-full animate-spin"/>
            : "▶"}
          {busy === "create" ? (isEn ? "Sending..." : "Sende...")
            : busy === "wait" ? (isEn ? "Generating..." : "Generiere...")
            : takes.length ? (isEn ? "Generate again" : "Nochmal generieren")
            : (isEn ? "Send to Suno" : "An Suno senden")}
        </button>
      </div>
      <div className="px-4 py-3 space-y-3">
        {voicesMode && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-400">Voice:</span>
            {voices
              ? <select value={voiceId} onChange={function(e){ setVoiceId(e.target.value); }}
                  className="bg-zinc-800 border border-zinc-700 rounded px-2 py-1 text-xs text-zinc-200">
                  <option value="">{isEn ? "none (Suno picks)" : "keine (Suno wählt)"}</option>
                  {voices.map(function(v){ return <option key={v.id} value={v.id}>{v.name}</option>; })}
                </select>
              : <button onClick={loadVoices} disabled={!!busy}
                  className="px-2 py-1 rounded text-xs border border-zinc-700 text-zinc-300 hover:border-orange-500 disabled:opacity-50">
                  {busy === "voices" ? (isEn ? "Loading..." : "Lade...") : (voiceId ? (isEn ? "Voice saved · change" : "Voice gespeichert · ändern") : (isEn ? "Load my voices" : "Meine Voices laden"))}
                </button>}
            {voiceErr && <span className="text-xs text-red-400">{voiceErr}</span>}
            {useVoice && (
              <label className="flex items-center gap-2 text-xs text-zinc-400">
                Audio Influence
                <input type="range" min={0} max={100} step={5} value={audioInf}
                  onChange={function(e){ setAudioInf(Number(e.target.value)); }}
                  className="w-24 accent-orange-500"/>
                <span className="text-zinc-200 w-9">{audioInf}%</span>
              </label>
            )}
          </div>
        )}
        {err && <p className="text-xs text-red-300 bg-red-950 border border-red-900 rounded p-2">{err}</p>}
        {takes.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {takes.map(function(tk, i){
              return (
                <div key={tk.id} className="bg-zinc-800 rounded-lg p-3 min-w-0">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <p className="text-xs font-semibold text-white truncate">Take {i + 1}{tk.title ? " · " + tk.title : ""}</p>
                    <span className={"text-[10px] px-1.5 py-0.5 rounded shrink-0 " +
                      (tk.status === "error" ? "bg-red-900 text-red-200"
                        : takeSettled(tk) ? "bg-emerald-900 text-emerald-200" : "bg-zinc-700 text-zinc-300")}>
                      {tk.status}
                    </span>
                  </div>
                  {tk.error && <p className="text-[11px] text-red-300 mb-1">{tk.error}</p>}
                  {tk.warning && <p className="text-[11px] text-orange-300 mb-1">
                    {isEn ? "Suno replaced an artist name with genre words: " : "Suno hat einen Künstlernamen durch Genre-Begriffe ersetzt: "}{tk.warning}</p>}
                  {tk.audioUrl && <audio controls preload="none" src={tk.audioUrl} className="w-full h-8 my-1"/>}
                  {tk.songUrl && (
                    <a href={tk.songUrl} target="_blank" rel="noopener noreferrer"
                      className="text-xs text-orange-300 underline">{isEn ? "Open in Suno" : "In Suno öffnen"}</a>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {pending && !busy && (
          <button onClick={refresh} className="text-xs text-zinc-400 underline">{isEn ? "Refresh status" : "Status aktualisieren"}</button>
        )}
        <button onClick={function(){ setShowPayload(!showPayload); }} className="text-[11px] text-zinc-500 hover:text-zinc-300">
          {showPayload ? "▼" : "▶"} {isEn ? "What goes to Suno" : "Was an Suno geht"}
        </button>
        {showPayload && (
          <pre className="text-[11px] text-zinc-400 bg-zinc-950 rounded p-2 overflow-x-auto whitespace-pre-wrap" style={{fontFamily:"monospace"}}>
            {JSON.stringify(Object.assign({}, payload, {lyrics: payload.lyrics ? "(" + payload.lyrics.length + (isEn ? " chars)" : " Zeichen)") : ""}), null, 2)}
          </pre>
        )}
      </div>
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────

export default function App() {
  var [uiLang, setUiLang] = useState(function(){
    return (navigator.language||"en").toLowerCase().startsWith("de")?"de":"en";
  });
  var [theme, setTheme] = useState(function(){
    try { return localStorage.getItem("sunoTheme") || "dark"; } catch(e) { return "dark"; }
  });
  useEffect(function(){
    try { localStorage.setItem("sunoTheme", theme); } catch(e) {}
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", theme === "dark" ? "#09090b" : "#ffffff");
  }, [theme]);
  var DEFAULT_SECTIONS = {
    smartFill:true, presets:true, artists:true, genre:true, mood:true,
    energyTempo:true, vocals:true,
    key:false, dynamics:false, production:false, eraLang:false,
    structure:false, lyrics:false, advanced:false, exportImport:false
  };
  var [openSections, setOpenSections] = useState(function(){
    try {
      var stored = JSON.parse(localStorage.getItem("sunoSections") || "{}");
      return Object.assign({}, DEFAULT_SECTIONS, stored);
    } catch(e) { return Object.assign({}, DEFAULT_SECTIONS); }
  });
  useEffect(function(){
    try { localStorage.setItem("sunoSections", JSON.stringify(openSections)); } catch(e) {}
  }, [openSections]);
  function toggleSec(id) {
    setOpenSections(function(prev){
      var next = Object.assign({}, prev);
      next[id] = !prev[id];
      return next;
    });
  }
  function navigateTo(id) {
    setOpenSections(function(prev){
      var next = Object.assign({}, prev);
      next[id] = true;
      return next;
    });
    setTimeout(function(){
      var el = document.getElementById("sec-"+id);
      if (el) el.scrollIntoView({behavior:"smooth", block:"start"});
    }, 60);
  }
  var [undoAction, setUndoAction] = useState(null);
  var undoTimeoutRef = useRef(null);
  function clearWithUndo(label, snapshotAndClear) {
    var restore = snapshotAndClear();
    setUndoAction({label: label, restore: restore});
    if (undoTimeoutRef.current) clearTimeout(undoTimeoutRef.current);
    undoTimeoutRef.current = setTimeout(function(){
      setUndoAction(null);
      undoTimeoutRef.current = null;
    }, 5000);
  }
  function triggerUndo() {
    if (undoAction && undoAction.restore) undoAction.restore();
    setUndoAction(null);
    if (undoTimeoutRef.current) { clearTimeout(undoTimeoutRef.current); undoTimeoutRef.current = null; }
  }
  var isEn = uiLang==="en";
  var t = useMemo(function(){ return T[uiLang]; }, [uiLang]);
  var THEMES = useMemo(function(){ return isEn ? THEMES_EN : THEMES_DE; }, [isEn]);

  var [genres,           setGenres]           = useState([]);
  var [extraGenres,      setExtraGenres]      = useState([]);
  var [hiddenGenres,     setHiddenGenres]     = useState([]);
  var [showHidden,       setShowHidden]       = useState(false);
  var [customGenre,      setCustomGenre]      = useState("");
  var [availArtists,     setAvailArtists]     = useState(PRESET_ARTISTS.slice());
  var [artists,          setArtists]          = useState([]);
  var [customArtist,     setCustomArtist]     = useState("");
  var [moods,            setMoods]            = useState([]);
  var [energy,           setEnergy]           = useState("Medium");
  var [tempoTerm,        setTempoTerm]        = useState("");
  var [bpmMin,           setBpmMin]           = useState("");
  var [bpmMax,           setBpmMax]           = useState("");
  var [vocalType,        setVocalType]        = useState("");
  var [vocalTone,        setVocalTone]        = useState("");
  var [accent,           setAccent]           = useState("");
  var [dynamics,         setDynamics]         = useState([]);
  var [songKey,          setSongKey]          = useState("");
  var [prodFx,           setProdFx]           = useState([]);
  var [era,              setEra]              = useState("");
  var [lang,             setLang]             = useState("English");
  var [structure,        setStructure]        = useState(DEF_STRUCT.slice());
  var [addSec,           setAddSec]           = useState("Verse 1");
  var [lyricThemes,      setLyricThemes]      = useState([]);
  var [lyricContent,     setLyricContent]     = useState("");
  var [ownLyrics,        setOwnLyrics]        = useState("");
  var [description,      setDescription]      = useState("");
  var [titleSugg,        setTitleSugg]        = useState("");
  var [excludeStyle,     setExcludeStyle]     = useState("");
  var [instrumental,     setInstrumental]     = useState(false);
  var [voicesMode,       setVoicesMode]       = useState(false);
  var [weirdness,        setWeirdness]        = useState(DEFAULT_WEIRDNESS);
  var [styleInf,         setStyleInf]         = useState(70);
  var [autoAdvanced,     setAutoAdvanced]     = useState(true);
  var [durationMode,     setDurationMode]     = useState("auto");
  var [durationSec,      setDurationSec]      = useState(180);
  var [maxMode,          setMaxMode]          = useState(DEFAULT_MAX_MODE);
  var [variety,          setVariety]          = useState(DEFAULT_VARIETY);
  var [sunoModel,        setSunoModel]        = useState(DEFAULT_SUNO_MODEL);
  var [modelMode,        setModelMode]        = useState("premium");
  var [searchQ,          setSearchQ]          = useState("");
  var [searching,        setSearching]        = useState(false);
  var [searchInfo,       setSearchInfo]       = useState("");
  var [searchErr,        setSearchErr]        = useState("");
  var [creativeP,        setCreativeP]        = useState("");
  var [creativeAnalyzing,setCreativeAnalyzing]= useState(false);
  var [creativeInfo,     setCreativeInfo]     = useState("");
  var [creativeErr,      setCreativeErr]      = useState("");
  var [smartFillMode,    setSmartFillMode]    = useState("artist");
  var [output,           setOutput]           = useState(null);
  var [history,          setHistory]          = useState(function(){
    try { return JSON.parse(localStorage.getItem("sunoHistory") || "[]"); } catch(e) { return []; }
  });
  var [currentEntryTs,   setCurrentEntryTs]   = useState(null);
  var [showEntrySettings,setShowEntrySettings]= useState(false);
  useEffect(function(){
    try { localStorage.setItem("sunoHistory", JSON.stringify(history)); } catch(e) {}
  }, [history]);
  useEffect(function(){
    if (!output && history.length > 0) {
      setOutput(history[0].output);
      setCurrentEntryTs(history[0].ts);
    }
  }, []);
  function snapshotSettings() {
    return {
      genres:genres, extraGenres:extraGenres, artists:artists,
      moods:moods, energy:energy, tempoTerm:tempoTerm, bpmMin:bpmMin, bpmMax:bpmMax,
      vocalType:vocalType, vocalTone:vocalTone, accent:accent,
      dynamics:dynamics, songKey:songKey, prodFx:prodFx,
      era:era, lang:lang, structure:structure,
      lyricThemes:lyricThemes, lyricContent:lyricContent, ownLyrics:ownLyrics,
      titleSugg:titleSugg, description:description,
      excludeStyle:excludeStyle, instrumental:instrumental,
      voicesMode:voicesMode, weirdness:weirdness, styleInf:styleInf,
      autoAdvanced:autoAdvanced, durationMode:durationMode, durationSec:durationSec,
      maxMode:maxMode, variety:variety, sunoModel:sunoModel, sunoRev:SUNO_REV, modelMode:modelMode
    };
  }
  function pushHistory(out) {
    if (!out || (!out.lyrics && !out.style && !out.title)) return;
    var firstLine = (out.title || "").split("\n")[0].trim().substring(0, 60);
    var entry = {
      ts: Date.now(),
      title: firstLine || (isEn?"(untitled)":"(ohne Titel)"),
      output: out,
      settings: snapshotSettings()
    };
    setCurrentEntryTs(entry.ts);
    setHistory(function(prev){ return [entry].concat(prev).slice(0, 10); });
  }
  var [presets, setPresets] = useState(function(){
    try { return JSON.parse(localStorage.getItem("sunoPresets") || "[]"); } catch(e) { return []; }
  });
  useEffect(function(){
    try { localStorage.setItem("sunoPresets", JSON.stringify(presets)); } catch(e) {}
  }, [presets]);
  var [newPresetName, setNewPresetName] = useState("");
  function loadPreset(p) {
    var s = p.settings || {};
    // Built-in templates only list what they care about. Without this reset,
    // "Cinematic" followed by "Pop Ballad" would keep Instrumental and
    // No Vocals switched on.
    if (!p.id) {
      setGenres([]); setMoods([]); setEnergy("Medium"); setTempoTerm("");
      setBpmMin(""); setBpmMax(""); setVocalType(""); setVocalTone(""); setAccent("");
      setDynamics([]); setSongKey(""); setProdFx([]); setEra(""); setInstrumental(false);
    }
    if (s.genres) setGenres(s.genres);
    if (s.extraGenres) setExtraGenres(s.extraGenres);
    if (s.moods) setMoods(s.moods);
    if (s.energy) setEnergy(s.energy);
    if (s.tempoTerm !== undefined) setTempoTerm(s.tempoTerm);
    if (s.bpmMin !== undefined) setBpmMin(s.bpmMin);
    if (s.bpmMax !== undefined) setBpmMax(s.bpmMax);
    if (s.vocalType !== undefined) setVocalType(s.vocalType);
    if (s.vocalTone !== undefined) setVocalTone(s.vocalTone);
    if (s.accent !== undefined) setAccent(s.accent);
    if (s.dynamics) setDynamics(s.dynamics);
    if (s.songKey !== undefined) setSongKey(s.songKey);
    if (s.prodFx) setProdFx(s.prodFx);
    if (s.era !== undefined) setEra(s.era);
    if (s.lang) setLang(storedLang(s.lang));
    if (s.structure) setStructure(s.structure);
    if (s.lyricThemes) setLyricThemes(s.lyricThemes);
    if (s.lyricContent !== undefined) setLyricContent(s.lyricContent);
    if (s.excludeStyle !== undefined) setExcludeStyle(s.excludeStyle);
    if (s.instrumental !== undefined) setInstrumental(s.instrumental);
    if (s.voicesMode !== undefined) setVoicesMode(s.voicesMode);
    if (s.weirdness !== undefined) setWeirdness(s.weirdness);
    if (s.styleInf !== undefined) setStyleInf(s.styleInf);
    if (s.autoAdvanced !== undefined) setAutoAdvanced(s.autoAdvanced);
    if (s.durationMode !== undefined) setDurationMode(s.durationMode);
    if (s.durationSec !== undefined) setDurationSec(s.durationSec);
    if (s.maxMode !== undefined) setMaxMode(s.maxMode);
    if (s.variety !== undefined) setVariety(s.variety);
    if (s.sunoModel !== undefined) setSunoModel(currentSunoModel(s.sunoModel, s.sunoRev));
  }
  function savePreset() {
    var n = newPresetName.trim(); if (!n) return;
    var snap = {
      genres:genres, extraGenres:extraGenres, moods:moods,
      energy:energy, tempoTerm:tempoTerm, bpmMin:bpmMin, bpmMax:bpmMax,
      vocalType:vocalType, vocalTone:vocalTone, accent:accent,
      dynamics:dynamics, songKey:songKey, prodFx:prodFx,
      era:era, lang:lang, structure:structure,
      lyricThemes:lyricThemes, lyricContent:lyricContent,
      excludeStyle:excludeStyle, instrumental:instrumental,
      voicesMode:voicesMode, weirdness:weirdness, styleInf:styleInf,
      autoAdvanced:autoAdvanced, durationMode:durationMode, durationSec:durationSec,
      maxMode:maxMode, variety:variety, sunoModel:sunoModel, sunoRev:SUNO_REV, modelMode:modelMode
    };
    setPresets(function(prev){ return prev.concat([{id:Date.now(), name:n, settings:snap}]); });
    setNewPresetName("");
  }
  function deletePreset(id) {
    setPresets(function(prev){ return prev.filter(function(p){ return p.id !== id; }); });
  }
  var [loading,          setLoading]          = useState(false);
  var [loadingLyrics,    setLoadingLyrics]    = useState(false);
  var [loadingStyle,     setLoadingStyle]     = useState(false);
  var [optimizingLyrics, setOptimizingLyrics] = useState(false);
  var [optimizingStyle,  setOptimizingStyle]  = useState(false);
  var [error,            setError]            = useState("");
  var [activeTab,        setActiveTab]        = useState("lyrics");
  var [confirmReset,     setConfirmReset]     = useState(false);
  var [panel,            setPanel]            = useState("settings");
  var [xmlExport,        setXmlExport]        = useState("");
  var [importMsg,        setImportMsg]        = useState("");
  var [initialized,      setInitialized]      = useState(false);
  var [apiStatus,        setApiStatus]        = useState("unknown");

  // claude.ai Artifact runtime: Claude via the sample capability (no API key),
  // Suno via the viewer's connector. Both stay null everywhere else.
  var [mcp,      setMcp]      = useState(null);
  var [sampleFn, setSampleFn] = useState(null);
  useEffect(function(){
    if (!hasClaudeRuntime()) return;
    window.claude.use("mcp").then(function(m){ if (m) setMcp(function(){ return m; }); }).catch(function(){});
    window.claude.use("sample").then(function(sm){
      if (sm) setSampleFn(function(){ return sm; });
      setApiStatus(sm ? "ok" : "error");
    }).catch(function(){ setApiStatus("error"); });
  },[]);

  function checkApi() {
    setApiStatus("unknown");
    // In the Artifact there is no API key; the sample capability decides.
    if (hasClaudeRuntime()) { if (sampleFn) setApiStatus("ok"); return; }
    fetch("https://api.anthropic.com/v1/messages",{
      method:"POST",
      headers:{
        "content-type":"application/json",
        "anthropic-version":"2023-06-01",
        "anthropic-dangerous-direct-browser-access":"true"
      },
      body:JSON.stringify({
        model:"claude-haiku-5-5",max_tokens:10,thinking:{type:"disabled"},
        messages:[{role:"user",content:"hi"}]
      })
    }).then(function(r){
      return r.json().then(function(d){return {ok:r.ok, d:d};});
    }).then(function(res){
      setApiStatus(res.ok && res.d && res.d.content && res.d.content.length && !res.d.error ? "ok" : "error");
    }).catch(function(){setApiStatus("error");});
  }

  useEffect(function(){checkApi();},[]);

  useEffect(function(){
    var s = storageLoad();
    if (s) {
      if (s.genres&&s.genres.length)      setGenres(s.genres);
      if (s.extraGenres&&s.extraGenres.length) setExtraGenres(s.extraGenres);
      if (s.artists&&s.artists.length)    setArtists(s.artists);
      if (s.availExtra&&s.availExtra.length)
        setAvailArtists(PRESET_ARTISTS.concat(
          s.availExtra.filter(function(a){return !PRESET_ARTISTS.includes(a);})
        ));
      if (s.moods&&s.moods.length)        setMoods(s.moods);
      if (s.energy)                        setEnergy(s.energy);
      if (s.tempoTerm)                     setTempoTerm(s.tempoTerm);
      if (s.bpmMin)                        setBpmMin(s.bpmMin);
      if (s.bpmMax)                        setBpmMax(s.bpmMax);
      if (s.vocalType)                     setVocalType(s.vocalType);
      if (s.vocalTone)                     setVocalTone(s.vocalTone);
      if (s.accent)                        setAccent(s.accent);
      if (s.dynamics&&s.dynamics.length)   setDynamics(s.dynamics);
      if (s.songKey)                       setSongKey(s.songKey);
      if (s.prodFx&&s.prodFx.length)       setProdFx(s.prodFx);
      if (s.era)                           setEra(s.era);
      if (s.lang)                          setLang(storedLang(s.lang));
      if (s.structure&&s.structure.length) setStructure(s.structure);
      if (s.lyricThemes&&s.lyricThemes.length) setLyricThemes(s.lyricThemes);
      if (s.lyricContent)                  setLyricContent(s.lyricContent);
      if (s.ownLyrics)                     setOwnLyrics(s.ownLyrics);
      if (s.description)                   setDescription(s.description);
      if (s.titleSugg)                     setTitleSugg(s.titleSugg);
      if (s.excludeStyle)                  setExcludeStyle(s.excludeStyle);
      if (s.instrumental!=null)            setInstrumental(s.instrumental);
      if (s.voicesMode!=null)              setVoicesMode(s.voicesMode);
      if (s.weirdness!=null)               setWeirdness(s.weirdness);
      if (s.styleInf!=null)                setStyleInf(s.styleInf);
      if (s.autoAdvanced!=null)            setAutoAdvanced(s.autoAdvanced);
      if (s.durationMode)                  setDurationMode(s.durationMode);
      if (s.durationSec!=null)             setDurationSec(Math.max(DURATION_MIN, s.durationSec));
      // Saves without sunoModel predate the 7 Nov 2026 defaults (Max Mode
      // on, Variety High). Their stored Off/Off was the old default, not a
      // choice, so they start on the new defaults instead.
      if (s.sunoModel) {
        setSunoModel(currentSunoModel(s.sunoModel, s.sunoRev));
        if (s.maxMode!=null)               setMaxMode(s.maxMode);
        if (s.variety)                     setVariety(s.variety);
      }
      if (s.modelMode)                     setModelMode(s.modelMode);
    }
    setInitialized(true);
  },[]);

  useEffect(function(){
    if (!initialized) return;
    var id = setTimeout(function(){
      storageSave({
        genres, extraGenres, artists,
        availExtra: availArtists.filter(function(a){return !PRESET_ARTISTS.includes(a);}),
        moods, energy, tempoTerm, bpmMin, bpmMax,
        vocalType, vocalTone, accent, dynamics, songKey, prodFx,
        era, lang, structure, lyricThemes, lyricContent,
        ownLyrics, description, titleSugg, excludeStyle,
        instrumental, voicesMode, weirdness, styleInf, autoAdvanced,
        durationMode, durationSec, maxMode, variety, sunoModel, sunoRev:SUNO_REV, modelMode
      });
    }, 300);
    return function(){ clearTimeout(id); };
  },[initialized,genres,extraGenres,artists,availArtists,moods,energy,tempoTerm,
     bpmMin,bpmMax,vocalType,vocalTone,accent,dynamics,songKey,prodFx,era,lang,
     structure,lyricThemes,lyricContent,ownLyrics,description,titleSugg,
     excludeStyle,instrumental,voicesMode,weirdness,styleInf,autoAdvanced,
     durationMode,durationSec,maxMode,variety,sunoModel,modelMode]);

  function toggle(arr, set, item) {
    set(arr.includes(item)
      ? arr.filter(function(i){return i!==item;})
      : arr.concat([item]));
  }
  function autoBpm(g) {
    var guide=BPM_GUIDE[g]; if(!guide)return;
    if(bpmMin||bpmMax) return;
    var p=guide.split("-"); setBpmMin(p[0]); setBpmMax(p[1]);
  }
  function addCustomGenre(name) {
    var n=name.trim(); if(!n)return;
    if(!extraGenres.includes(n)&&!GENRES.includes(n))
      setExtraGenres(function(p){return p.concat([n]);});
    if(!genres.includes(n)) setGenres(function(p){return p.concat([n]);});
  }
  function applyTempoTerm(term) {
    setTempoTerm(tempoTerm===term?"":term);
    var f=TEMPO_TERMS.find(function(x){return x.label===term;});
    if(f&&f.bpmLo>0){setBpmMin(String(f.bpmLo));setBpmMax(String(f.bpmHi));}
  }
  function addArtist(name) {
    var n=name.trim(); if(!n)return;
    if(!availArtists.includes(n)) setAvailArtists(function(p){return p.concat([n]);});
    if(!artists.includes(n)) setArtists(function(p){return p.concat([n]);});
  }
  function removeArtist(a) {
    clearWithUndo(a, function(){
      var sav=availArtists, sa=artists;
      setAvailArtists(function(p){return p.filter(function(x){return x!==a;});});
      setArtists(function(p){return p.filter(function(x){return x!==a;});});
      return function(){ setAvailArtists(sav); setArtists(sa); };
    });
  }
  function hideGenre(g) {
    setHiddenGenres(function(p){return p.includes(g)?p:p.concat([g]);});
    setGenres(function(p){return p.filter(function(x){return x!==g;});});
  }
  function restoreGenre(g) {
    setHiddenGenres(function(p){return p.filter(function(x){return x!==g;});});
  }
  function resetAll() {
    setGenres([]); setExtraGenres([]); setHiddenGenres([]); setShowHidden(false);
    setAvailArtists(PRESET_ARTISTS.slice()); setArtists([]); setCustomArtist("");
    setMoods([]); setEnergy("Medium"); setTempoTerm(""); setBpmMin(""); setBpmMax("");
    setVocalType(""); setVocalTone(""); setAccent(""); setDynamics([]); setSongKey(""); setProdFx([]);
    setEra(""); setLang("English"); setStructure(DEF_STRUCT.slice());
    setLyricThemes([]); setLyricContent(""); setOwnLyrics(""); setDescription("");
    setTitleSugg(""); setExcludeStyle("");
    setInstrumental(false); setVoicesMode(false);
    setWeirdness(DEFAULT_WEIRDNESS); setStyleInf(70); setAutoAdvanced(true);
    setDurationMode("auto"); setDurationSec(180); setMaxMode(DEFAULT_MAX_MODE); setVariety(DEFAULT_VARIETY); setSunoModel(DEFAULT_SUNO_MODEL);
    setModelMode("premium");
    if (history.length>0) { setOutput(history[0].output); setCurrentEntryTs(history[0].ts); }
    else { setOutput(null); setCurrentEntryTs(null); }
    setError(""); setSearchQ(""); setSearchInfo("");
    setCreativeP(""); setCreativeInfo(""); setConfirmReset(false);
    storageSave({});
  }

  // Which model really answered the last call: a fallback or the Artifact's
  // tier can stand in for the chosen one.
  var servedByRef = useRef("");
  async function callAPI(sysPr, userMsg) {
    var cm = claudeMode(modelMode);
    servedByRef.current = "";
    if (sampleFn) {
      var sr;
      try {
        sr = await sampleFn([{role:"user", content:
          "<instructions>\n"+sysPr+"\n</instructions>\n\n"+userMsg}],
          {model:cm.model, effort:cm.effort, modelTier:cm.tier, cache:false});
      } catch(e) {
        if (e && e.code==="not_granted") throw new Error(isEn
          ? "This page may not ask Claude. Allow it in the page's permissions menu."
          : "Diese Seite darf Claude nicht fragen. Im Berechtigungsmenü der Seite erlauben.");
        if (e && e.code==="rate_limited") throw new Error(isEn
          ? "Too many requests just now. Wait a moment and try again."
          : "Gerade zu viele Anfragen. Kurz warten und erneut versuchen.");
        throw new Error((e && e.message) || String(e));
      }
      var st = ((sr && sr.text) || "").trim();
      if (sr && sr.truncated) throw new Error(isEn
        ? "Response cut off before finishing - try again."
        : "Antwort wurde abgeschnitten - erneut versuchen.");
      if (!st) throw new Error(isEn ? "Model returned no text content." : "Modell hat keinen Text zurueckgegeben.");
      servedByRef.current = sr.modelApplied || (isEn ? "claude.ai default" : "claude.ai-Standard");
      return st;
    }
    var res = await fetch("https://api.anthropic.com/v1/messages",{
      method:"POST",
      headers:{
        "content-type":"application/json",
        "anthropic-version":"2023-06-01",
        "anthropic-beta":"server-side-fallback-2026-07-01",
        "anthropic-dangerous-direct-browser-access":"true"
      },
      body:JSON.stringify({
        model: cm.model,
        // None of these models can switch thinking off, and it counts toward
        // max_tokens: 16000 leaves room for it next to 5000 chars of lyrics.
        // It is a ceiling, not a charge. Effort is explicit because the
        // defaults differ per model.
        max_tokens:16000,
        output_config:{effort:cm.effort},
        // Dark lyrics can trip a safety classifier by mistake. The API then
        // retries on another model inside the same call.
        fallbacks:"default",
        system:[{type:"text", text:sysPr, cache_control:{type:"ephemeral"}}],
        messages:[{role:"user",content:userMsg}]
      })
    });
    var raw = await res.text();
    if(!raw||!raw.trim()) throw new Error("Empty response");
    var d; try{d=JSON.parse(raw);}catch(e){throw new Error("Invalid JSON");}
    if(d.error) throw new Error("API: "+d.error.message);
    if(d.stop_reason==="refusal") throw new Error(isEn
      ? "Claude declined this request. Rephrase the song idea or lyrics and try again."
      : "Claude hat die Anfrage abgelehnt. Song-Idee oder Lyrics umformulieren und erneut versuchen.");
    if(!d.content||!d.content.length) throw new Error("No content");
    var txt = d.content.map(function(b){return b.text||"";}).join("").trim();
    if(d.stop_reason==="max_tokens") throw new Error(isEn
      ? "Response cut off before finishing - try again."
      : "Antwort wurde abgeschnitten - erneut versuchen.");
    if(!txt) throw new Error(isEn
      ? "Model returned no text content."
      : "Modell hat keinen Text zurueckgegeben.");
    servedByRef.current = d.model || cm.model;
    return txt;
  }

  function applyJSON(j) {
    if(j.genres&&j.genres.length){
      var ng=j.genres.filter(function(g){return !GENRES.includes(g);});
      setGenres(j.genres);
      if(ng.length) setExtraGenres(function(p){return Array.from(new Set(p.concat(ng)));});
      if(j.genres[0]&&!j.bpmMin&&!j.bpmMax) autoBpm(j.genres[0]);
    }
    if(j.moods&&j.moods.length)    setMoods(j.moods);
    if(j.energy)                    setEnergy(j.energy);
    if(j.tempoTerm)                 setTempoTerm(j.tempoTerm);
    if(j.bpmMin)                    setBpmMin(String(j.bpmMin));
    if(j.bpmMax)                    setBpmMax(String(j.bpmMax));
    if(j.vocalType)                 setVocalType(j.vocalType);
    if(j.vocalTone)                 setVocalTone(j.vocalTone);
    if(j.dynamics&&j.dynamics.length) setDynamics(j.dynamics);
    if(j.key)                       setSongKey(j.key);
    if(j.era)                       setEra(j.era);
    if(j.lang)                      setLang(normLang(j.lang));
    if(j.lyricThemes&&j.lyricThemes.length) setLyricThemes(j.lyricThemes);
    if(j.lyricContent)              setLyricContent(j.lyricContent);
    if(j.structure&&j.structure.length) setStructure(j.structure);
    if(j.artists&&j.artists.length)
      j.artists.forEach(function(a){if(a)addArtist(a.trim());});
    if(j.weirdness!=null)           setWeirdness(j.weirdness);
    if(j.styleInfluence!=null)      setStyleInf(j.styleInfluence);
    if(j.artist&&j.artist.trim())   addArtist(j.artist.trim());
  }
  function parseJSONStr(raw) {
    var cl=raw.replace(/```json/g,"").replace(/```/g,"").trim();
    var s=cl.indexOf("{"), e=cl.lastIndexOf("}");
    if(s===-1||e===-1) throw new Error("No JSON found");
    return JSON.parse(cl.substring(s,e+1));
  }

  async function analyzeSearch() {
    if(!searchQ.trim())return;
    setSearching(true); setSearchInfo(""); setSearchErr("");
    try{
      var txt=await callAPI(ANALYZE_PROMPT,"Analyze: \""+searchQ+"\"");
      var j=parseJSONStr(txt);
      applyJSON(j);
      if(j.description) setSearchInfo(j.description);
    }catch(e){ setSearchErr(e.message||String(e)); }
    finally{ setSearching(false); }
  }
  async function analyzeCreative() {
    if(!creativeP.trim())return;
    setCreativeAnalyzing(true); setCreativeInfo(""); setCreativeErr("");
    try{
      var txt=await callAPI(CREATIVE_PROMPT,"Creative instruction: \""+creativeP+"\"");
      var j=parseJSONStr(txt);
      applyJSON(j);
      if(j.description) setCreativeInfo(j.description);
    }catch(e){ setCreativeErr(e.message||String(e)); }
    finally{ setCreativeAnalyzing(false); }
  }

  // Optimizing works on one song, so what the song is comes from that song. The
  // form may have moved on to the next one since. Only the technical side
  // (model, Max Mode, Variety, length, sliders) follows the form.
  function songSettings(ts) {
    var now = snapshotSettings(), tech = {};
    ["sunoModel","sunoRev","maxMode","variety","durationMode","durationSec","weirdness","styleInf","autoAdvanced"]
      .forEach(function(k){ tech[k] = now[k]; });
    var entry = history.find(function(e){ return e.ts===ts; });
    return Object.assign({}, now, entry && entry.settings, tech);
  }
  function settingsParts(song) {
    var p=[], s = song || snapshotSettings();
    var genres=s.genres||[], artists=s.artists||[], moods=s.moods||[], energy=s.energy, tempoTerm=s.tempoTerm,
      bpmMin=s.bpmMin, bpmMax=s.bpmMax, songKey=s.songKey, dynamics=s.dynamics||[], prodFx=s.prodFx||[],
      instrumental=s.instrumental, vocalType=s.vocalType, vocalTone=s.vocalTone, accent=s.accent, era=s.era, lang=s.lang,
      structure=s.structure||[], lyricThemes=s.lyricThemes||[], lyricContent=s.lyricContent, voicesMode=s.voicesMode,
      autoAdvanced=s.autoAdvanced, weirdness=s.weirdness, styleInf=s.styleInf, sunoModel=s.sunoModel, maxMode=s.maxMode,
      variety=s.variety, durationMode=s.durationMode, durationSec=s.durationSec, excludeStyle=s.excludeStyle,
      titleSugg=s.titleSugg||"", ownLyrics=s.ownLyrics, description=s.description;
    if(genres.length)
      p.push("Genres: "+genres.join(", "));
    if(artists.length)
      p.push("Artist refs (mood/lyrics only, NOT in Style): "+artists.join(", "));
    if(moods.length)       p.push("Mood: "+moods.join(", "));
    if(energy!=="Medium")  p.push("Energy: "+energy);
    if(tempoTerm)          p.push("Tempo: "+tempoTerm);
    if(bpmMin&&bpmMax)     p.push("BPM: "+bpmMin+"-"+bpmMax);
    else if(bpmMin||bpmMax)p.push("BPM: "+(bpmMin||bpmMax));
    if(songKey)            p.push("Key: "+songKey);
    if(dynamics.length)    p.push("Dynamics: "+dynamics.join(", "));
    if(prodFx.length)      p.push("Production: "+prodFx.join(", "));
    // "No Vocals" is instrumental mode. Sent as "Vocals: No Vocals" it would
    // invite exactly the negative Style phrasing v6 turns into vocals.
    var instr = instrumental || vocalType==="No Vocals";
    if(vocalType && !instr) p.push("Vocals: "+vocalType);
    if(vocalTone && !instr) p.push("Vocal tone: "+vocalTone);
    if(accent && !instr)   p.push("Accent: "+accent+" (maintain consistently throughout)");
    if(era)                p.push("Era: "+era);
    p.push(song
      ? "Song language: the language the lyrics below are written in. Do NOT translate them, not even the title."
      : "Song language: "+(lang||"English")+
        " — ALL lyrics MUST be written exclusively in this language. Do NOT use any other language.");
    if(structure.length)   p.push("Structure: "+structure.join(" > "));
    if(lyricThemes.length) p.push("Themes: "+lyricThemes.join(", "));
    if(lyricContent)       p.push("Lyric content: "+lyricContent);
    if(instr)              p.push(
      "INSTRUMENTAL MODE: Style says \"instrumental\" in positive terms only, " +
      "never \"no vocals\". Vocals, singing and humming go into EXCLUDE. " +
      "Lyrics: use only [Instrumental] tags."
    );
    if(voicesMode && !instr) p.push(
      "VOICES MODE: Remove ALL gender descriptors from Style AND Lyrics. " +
      "Use freed space for production detail. Keep Weirdness low."
    );
    if(autoAdvanced) {
      p.push("Weirdness: AUTO");
      p.push("Style Influence: AUTO");
    } else {
      p.push("Weirdness: "+weirdness+"%");
      p.push("Style Influence: "+styleInf+"%");
    }
    p.push("Model: "+sunoModel);
    p.push("Max Mode: "+(maxMode?"On":"Off"));
    p.push("Variety: "+variety);
    p.push("Duration: "+(durationMode==="auto" ? "Auto" : fmtDuration(durationSec)));
    var excl = cleanExclude(excludeStyle);
    if(excl && instr) {
      var have = excl.toLowerCase().split(/\s*,\s*/);
      ["vocals","singing","humming"].forEach(function(v){
        if(have.indexOf(v)===-1) excl += ", "+v;
      });
    }
    if(excl)               p.push("Exclude: "+excl);
    if(titleSugg.trim())   p.push("Title: "+titleSugg.trim());
    if(ownLyrics)          p.push("Own Lyrics:\n"+ownLyrics);
    if(description)        p.push("Additional: "+description);
    return p;
  }
  // For new lyrics only. Own lyrics are only fitted in, and an instrumental has
  // none.
  var lastAngleRef = useRef("");
  function varietyParts() {
    if (ownLyrics || instrumental || vocalType==="No Vocals") return [];
    var angle = lastAngleRef.current = pickAngle(lastAngleRef.current);
    var recent = recentLyrics(history);
    return ["Lyric angle: "+angle].concat(recent.length
      ? ["Recent lyrics (do NOT reuse anything from them):\n"+recent.map(function(r){ return "- "+r; }).join("\n")] : []);
  }
  async function callSong(extra, song) {
    return await callAPI(SYSTEM_PROMPT, settingsParts(song).concat(extra).join("\n"));
  }
  // Regenerate/Optimize patch the entry that was on screen when the call
  // started, also in the history, so switching entries does not throw the
  // improved version away.
  var curTsRef = useRef(null);
  useEffect(function(){ curTsRef.current = currentEntryTs; }, [currentEntryTs]);
  // settings: given when the form was used for it, so the song remembers them.
  function patchOutput(ts, patch, settings) {
    if (ts!=null) setHistory(function(h){
      return h.map(function(e){
        return e.ts===ts ? Object.assign({}, e, {output:Object.assign({}, e.output, patch(e.output))}, settings && {settings:settings}) : e;
      });
    });
    if (curTsRef.current===ts) setOutput(function(prev){ return prev ? Object.assign({}, prev, patch(prev)) : prev; });
  }
  function assertComplete(p, fields, enMsg, deMsg) {
    if(isIncompleteParse(p, fields)) throw new Error(isEn ? enMsg : deMsg);
  }

  async function generate() {
    setLoading(true); setError("");
    try{
      var txt=await callSong(varietyParts().concat([
        "Create a complete optimized SUNO v6.1 song prompt. " +
        "Output exactly in the format with 5 separate code blocks."
      ]));
      var parsed=parseOutput(txt);
      assertComplete(parsed, ["lyrics","style","advanced","title","exclude"],
        "Response didn't match the expected format. Try regenerating, or switch to Premium.",
        "Antwort entsprach nicht dem erwarteten Format. Erneut versuchen oder zu Premium wechseln.");
      parsed.instrumental = instrumental || vocalType==="No Vocals";
      parsed.claudeModel = servedByRef.current;
      setOutput(parsed); pushHistory(parsed); setError("");
      setActiveTab("lyrics"); setPanel("output");
    }catch(e){ setError(e.message||String(e)); }
    finally{ setLoading(false); }
  }
  // "Free idea" may fill the vocal field with a sentence ("slightly raspy male
  // lead with crowd chants"), so look for the word, not for the list entry.
  function vocalGender(vt) {
    var vocalType = vt===undefined ? snapshotSettings().vocalType : vt;
    var f = /\bfemale\b/i.test(vocalType), m = /\bmale\b/i.test(vocalType);
    return f===m ? "" : f ? "female" : "male";
  }
  // Suno writes the first version. Only what the song is about and how it should
  // sound goes along: no structure, no lyric rules of ours, no artist list. A
  // name inside the typed idea stays; Suno replaces it and says so.
  // Simple mode takes neither Max Mode nor Exclude.
  function sunoDraftRequest() {
    var idea = lyricContent.trim() || creativeP.trim();
    if (!idea && !genres.length && !lyricThemes.length && !description.trim()) return null;
    var bpm = bpmMin&&bpmMax ? bpmMin+"-"+bpmMax : (bpmMin||bpmMax);
    var body = {
      description: [
        idea && "Song about: "+idea,
        lyricThemes.length && "Themes: "+lyricThemes.join(", "),
        genres.length && "Genre: "+genres.join(", "),
        moods.length && "Mood: "+moods.join(", "),
        "Energy: "+energy,
        bpm && "Tempo: "+bpm+" BPM",
        songKey && "Key: "+songKey,
        era && "Era: "+era,
        vocalType && "Vocals: "+[vocalTone, vocalType].filter(Boolean).join(" "),
        description.trim(),
        "Write and sing the lyrics in "+(lang||"English")+"."
      ].filter(Boolean).join("\n").slice(0, 3000),
      model: sunoModel,
      idempotency_key: newSunoKey()
    };
    if (vocalGender()) body.vocal_gender = vocalGender();
    if (!autoAdvanced) body.controls = {weirdness: weirdness/100, style_influence: styleInf/100};
    if (durationMode!=="auto") { body.duration = durationSec; body.duration_strict = false; }
    return body;
  }
  // The settings block for sending the finished text later on. AUTO is Claude's
  // job elsewhere; here no Claude is involved, so it means the project values.
  function settingsBlock(st) {
    var sunoModel=st.sunoModel, maxMode=st.maxMode, variety=st.variety, durationMode=st.durationMode, durationSec=st.durationSec,
      autoAdvanced=st.autoAdvanced, weirdness=st.weirdness, styleInf=st.styleInf;
    var g = {male:"Male", female:"Female"}[vocalGender(st.vocalType)] || "not set";
    return ["Model: "+sunoModel, "Max Mode: "+(maxMode?"On":"Off"), "Variety: "+variety, "Vocal Gender: "+g,
      "Duration: "+(durationMode==="auto" ? "Auto" : fmtDuration(durationSec))]
      .concat(["Weirdness: "+(autoAdvanced?40:weirdness)+"%", "Style Influence: "+(autoAdvanced?75:styleInf)+"%"]).join("\n");
  }
  var [drafting, setDrafting] = useState(false);
  // Everything back to what Suno wrote. Songs optimized before 24 Dec 2026 did
  // not keep Exclude and settings; those come from the song's own settings.
  function restoreSunoDraft(ts) {
    var st = songSettings(ts);
    patchOutput(ts, function(prev){
      return {lyrics:prev.sunoLyrics, title:prev.sunoTitle||prev.title, style:prev.sunoStyle||prev.style,
        exclude:prev.sunoExclude==null ? cleanExclude(st.excludeStyle) : prev.sunoExclude,
        advanced:prev.sunoAdvanced || settingsBlock(st)};
    });
  }
  async function sunoDraft() {
    if (drafting || !mcp) return;
    var body = sunoDraftRequest();
    if (!body) {
      setError(isEn ? "Give Suno something to start from: a genre, a theme or an idea."
                    : "Suno braucht einen Anhaltspunkt: ein Genre, ein Thema oder eine Idee.");
      return;
    }
    setDrafting(true); setError("");
    var ids = [];
    try {
      var res = await mcp.callTool(SUNO_SERVER, "audio-create", body, {cache: false});
      ids = collectClipIds(res.payload);
      if (!ids.length) throw {code: "no_ids"};
      var draft = null, takes = [];
      for (var i = 0; i < 6 && !draft; i++) {
        var w = await mcp.callTool(SUNO_SERVER, "audio-wait", {ids: ids, until: takes.length && takes.every(takeSettled) ? "complete" : "playable"}, {cache: false});
        takes = takesFromWait(w.payload, ids);
        draft = draftFromWait(w.payload);
        if (takes.every(function(k){ return k.status==="error"; })) break;
      }
      if (!draft) throw {code: "no_lyrics"};
      var out = Object.assign(draft, {
        exclude: cleanExclude(excludeStyle), advanced: settingsBlock(snapshotSettings()), instrumental: false,
        sunoLyrics: draft.lyrics, sunoTitle: draft.title, sunoTakes: takes
      });
      setOutput(out); pushHistory(out);
      setActiveTab("lyrics"); setPanel("output");
    } catch(e) {
      setError(e && e.code==="no_lyrics"
        ? (isEn ? "Suno made the songs, but the lyrics did not arrive. They are in your Suno library."
                : "Suno hat die Songs erzeugt, der Text kam aber nicht an. Du findest sie in deiner Suno-Bibliothek.")
        : sunoErrorText(e, isEn, ids.length > 0));
    } finally { setDrafting(false); }
  }
  async function regenLyrics() {
    setLoadingLyrics(true); setError("");
    var ts=currentEntryTs;
    try{
      var txt=await callSong(varietyParts().concat([
        "Generate ONLY # 1. LYRICS and # 5. TITLE. " +
        "Completely new lyrics. Do NOT output sections 2, 3 or 4."
      ]));
      var p=parseOutput(txt);
      assertComplete(p, ["lyrics"],
        "Regeneration returned no usable lyrics. Try again.",
        "Neue Lyrics enthielten keinen verwertbaren Text. Erneut versuchen.");
      patchOutput(ts, function(prev){
        return {lyrics:p.lyrics||prev.lyrics, title:p.title||prev.title};
      }, snapshotSettings());
      setError("");
    }catch(e){ setError(e.message||String(e)); }
    finally{ setLoadingLyrics(false); }
  }
  async function regenStyle() {
    setLoadingStyle(true); setError("");
    var ts=currentEntryTs;
    try{
      var extra=[
        "Generate ONLY # 2. STYLE, # 3. EXCLUDE and # 4. SETTINGS. " +
        "HARD LIMIT: under 1000 characters for Style. No artist names. Do NOT output sections 1 or 5."
      ];
      if(output&&output.lyrics)
        extra=["Current Lyrics (context):",output.lyrics].concat(extra);
      var txt=await callSong(extra);
      var p=parseOutput(txt);
      assertComplete(p, ["style","exclude"],
        "Regeneration returned no usable style. Try again.",
        "Neuer Style enthielt keinen verwertbaren Text. Erneut versuchen.");
      patchOutput(ts, function(prev){
        return {
          style:truncateStyle(p.style)||prev.style,
          advanced:p.advanced||prev.advanced,
          exclude:p.exclude||prev.exclude
        };
      }, snapshotSettings());
      setError("");
    }catch(e){ setError(e.message||String(e)); }
    finally{ setLoadingStyle(false); }
  }
  async function optimizeLyrics() {
    setOptimizingLyrics(true); setError("");
    var ts=currentEntryTs, draft=!!(output&&output.sunoLyrics);
    try{
      // A Suno draft is finished in one go: its style is raw as well, and it
      // has neither an Exclude list nor settings chosen for it.
      var txt=await callSong(draft ? [
        "A draft written by Suno. Title: "+(output.title||"")+"\nIts style: "+(output.style||"")+"\nIts lyrics:",
        output.lyrics,
        LYRIC_CHECKS,
        "Keep the draft's story, hook, tone and structure; its structure wins over the Structure line above. " +
        "Style: refine the draft's style, same genre and sound. Keep the title if it is good. " +
        "Output exactly in the format with 5 separate code blocks."
      ] : [
        "Lyrics to optimize:",(output&&output.lyrics)||"",
        LYRIC_CHECKS,
        "Same theme. Output ONLY # 1. LYRICS and # 5. TITLE."
      ], songSettings(ts));
      var p=parseOutput(txt);
      assertComplete(p, ["lyrics"],
        "Optimization returned no usable lyrics. Try again.",
        "Optimierte Lyrics enthielten keinen verwertbaren Text. Erneut versuchen.");
      patchOutput(ts, function(prev){
        var next = {lyrics:p.lyrics||prev.lyrics, title:p.title||prev.title};
        if (draft) Object.assign(next, {style:p.style||prev.style, exclude:p.exclude||prev.exclude,
          advanced:p.advanced||prev.advanced, sunoStyle:prev.sunoStyle||prev.style,
          sunoExclude:prev.sunoStyle ? prev.sunoExclude : (prev.exclude||""), sunoAdvanced:prev.sunoStyle ? prev.sunoAdvanced : prev.advanced});
        return next;
      });
      setError("");
    }catch(e){ setError(e.message||String(e)); }
    finally{ setOptimizingLyrics(false); }
  }
  async function optimizeStyle() {
    setOptimizingStyle(true); setError("");
    var ts=currentEntryTs;
    try{
      var txt=await callSong([
        "Lyrics (context, stay as they are):",(output&&output.lyrics)||"",
        "Style to optimize:",(output&&output.style)||"",
        "CRITICAL: under 1000 chars. No artist names. " +
        "Output ONLY # 2. STYLE, # 3. EXCLUDE and # 4. SETTINGS."
      ], songSettings(ts));
      var p=parseOutput(txt);
      assertComplete(p, ["style","exclude"],
        "Optimization returned no usable style. Try again.",
        "Optimierter Style enthielt keinen verwertbaren Text. Erneut versuchen.");
      patchOutput(ts, function(prev){
        return {
          style:truncateStyle(p.style)||prev.style,
          advanced:p.advanced||prev.advanced,
          exclude:p.exclude||prev.exclude
        };
      });
      setError("");
    }catch(e){ setError(e.message||String(e)); }
    finally{ setOptimizingStyle(false); }
  }

  function buildXML() {
    function esc(s){
      return String(s)
        .replace(/&/g,"&amp;").replace(/</g,"&lt;")
        .replace(/>/g,"&gt;").replace(/"/g,"&quot;");
    }
    function arr(a){
      return a.map(function(i){return "<item>"+esc(i)+"</item>";}).join("");
    }
    var x = '<?xml version="1.0" encoding="UTF-8"?>\n';
    x += '<SunoSongSettings version="1.0">\n';
    x += '  <genres>'+arr(genres)+'</genres>\n';
    x += '  <extraGenres>'+arr(extraGenres)+'</extraGenres>\n';
    x += '  <artists>'+arr(artists)+'</artists>\n';
    x += '  <availExtra>'+arr(
      availArtists.filter(function(a){return !PRESET_ARTISTS.includes(a);})
    )+'</availExtra>\n';
    x += '  <moods>'+arr(moods)+'</moods>\n';
    x += '  <energy>'+esc(energy)+'</energy>\n';
    x += '  <tempoTerm>'+esc(tempoTerm)+'</tempoTerm>\n';
    x += '  <bpmMin>'+esc(bpmMin)+'</bpmMin>\n';
    x += '  <bpmMax>'+esc(bpmMax)+'</bpmMax>\n';
    x += '  <vocalType>'+esc(vocalType)+'</vocalType>\n';
    x += '  <vocalTone>'+esc(vocalTone)+'</vocalTone>\n';
    x += '  <accent>'+esc(accent)+'</accent>\n';
    x += '  <dynamics>'+arr(dynamics)+'</dynamics>\n';
    x += '  <songKey>'+esc(songKey)+'</songKey>\n';
    x += '  <prodFx>'+arr(prodFx)+'</prodFx>\n';
    x += '  <era>'+esc(era)+'</era>\n';
    x += '  <lang>'+esc(lang)+'</lang>\n';
    x += '  <structure>'+arr(structure)+'</structure>\n';
    x += '  <lyricThemes>'+arr(lyricThemes)+'</lyricThemes>\n';
    x += '  <lyricContent>'+esc(lyricContent)+'</lyricContent>\n';
    x += '  <ownLyrics>'+esc(ownLyrics)+'</ownLyrics>\n';
    x += '  <description>'+esc(description)+'</description>\n';
    x += '  <titleSugg>'+esc(titleSugg)+'</titleSugg>\n';
    x += '  <excludeStyle>'+esc(excludeStyle)+'</excludeStyle>\n';
    x += '  <instrumental>'+instrumental+'</instrumental>\n';
    x += '  <voicesMode>'+voicesMode+'</voicesMode>\n';
    x += '  <weirdness>'+weirdness+'</weirdness>\n';
    x += '  <styleInf>'+styleInf+'</styleInf>\n';
    x += '  <autoAdvanced>'+autoAdvanced+'</autoAdvanced>\n';
    x += '  <durationMode>'+esc(durationMode)+'</durationMode>\n';
    x += '  <durationSec>'+durationSec+'</durationSec>\n';
    x += '  <maxMode>'+maxMode+'</maxMode>\n';
    x += '  <variety>'+esc(variety)+'</variety>\n';
    x += '  <sunoModel>'+esc(sunoModel)+'</sunoModel>\n';
    x += '  <modelMode>'+esc(modelMode)+'</modelMode>\n';
    x += '</SunoSongSettings>';
    return x;
  }
  function exportXML() { setXmlExport(buildXML()); }
  function importXML(file) {
    if(!file)return;
    var reader=new FileReader();
    reader.onload=function(e){
      try{
        var doc=new DOMParser().parseFromString(e.target.result,"application/xml");
        // DOMParser does not throw on broken XML, it returns a <parsererror>
        // document. Without this check any file reported "imported" and
        // changed nothing.
        var root=doc.documentElement;
        if(doc.querySelector("parsererror") || !root || root.nodeName!=="SunoSongSettings"){
          setImportMsg(t.importBad);
          setTimeout(function(){setImportMsg("");},4000);
          return;
        }
        // A tag that is present wins, even when empty: an export with no tempo
        // must clear the tempo here. Only a missing tag (older exports) keeps
        // the current value.
        function child(tag){
          for (var i=0;i<root.children.length;i++)
            if (root.children[i].nodeName===tag) return root.children[i];
          return null;
        }
        function str(tag, set, fallback){
          var el=child(tag); if(!el) return;
          var v=el.textContent;
          set(v || fallback || "");
        }
        function arr(tag, set){
          var el=child(tag); if(!el) return;
          set(Array.from(el.children)
            .filter(function(c){return c.nodeName==="item";})
            .map(function(c){return c.textContent;}).filter(Boolean));
        }
        function bool(tag, set){
          var el=child(tag); if(el) set(el.textContent==="true");
        }
        function num(tag, set){
          var el=child(tag); if(!el) return;
          var n=Number(el.textContent);
          if(el.textContent!=="" && isFinite(n)) set(n);
        }
        arr("genres", setGenres);
        arr("extraGenres", setExtraGenres);
        arr("artists", setArtists);
        arr("availExtra", function(av){
          setAvailArtists(PRESET_ARTISTS.concat(av.filter(function(a){return !PRESET_ARTISTS.includes(a);})));
        });
        arr("moods", setMoods);
        str("energy", setEnergy, "Medium");
        str("tempoTerm", setTempoTerm);
        str("bpmMin", setBpmMin);
        str("bpmMax", setBpmMax);
        str("vocalType", setVocalType);
        str("vocalTone", setVocalTone);
        str("accent", setAccent);
        arr("dynamics", setDynamics);
        str("songKey", setSongKey);
        arr("prodFx", setProdFx);
        str("era", setEra);
        str("lang", function(v){ setLang(storedLang(v)); }, "English");
        arr("structure", setStructure);
        arr("lyricThemes", setLyricThemes);
        str("lyricContent", setLyricContent);
        str("ownLyrics", setOwnLyrics);
        str("description", setDescription);
        str("titleSugg", setTitleSugg);
        str("excludeStyle", setExcludeStyle);
        bool("instrumental", setInstrumental);
        bool("voicesMode", setVoicesMode);
        num("weirdness", setWeirdness);
        num("styleInf", setStyleInf);
        bool("autoAdvanced", setAutoAdvanced);
        str("durationMode", setDurationMode, "auto");
        num("durationSec", function(n){ setDurationSec(Math.max(DURATION_MIN, n)); });
        bool("maxMode", setMaxMode);
        str("variety", setVariety, DEFAULT_VARIETY);
        str("sunoModel", setSunoModel, DEFAULT_SUNO_MODEL);
        str("modelMode", setModelMode, "premium");
        setImportMsg(t.importOk);
        setTimeout(function(){setImportMsg("");},3000);
      }catch(err){
        setImportMsg("Error: "+err.message);
        setTimeout(function(){setImportMsg("");},4000);
      }
    };
    reader.readAsText(file);
  }

  var tabs = useMemo(function(){ return [
    {key:"lyrics",label:t.tab1,icon:"🎤"},
    {key:"style", label:t.tab2,icon:"🎨"},
    {key:"meta",  label:t.tab3,icon:"⚙️"},
    {key:"all",   label:isEn?"4 All":"4 Alle",icon:"📋"}
  ]; }, [t, isEn]);

  return (
    <div style={{fontFamily:"system-ui,sans-serif"}}
      className={"h-[100dvh] bg-zinc-950 text-zinc-100 flex flex-col "+(theme==="light"?"theme-light":"theme-dark")}>
      <style>{`
        input,textarea,select{font-size:16px!important}
        /* On touch devices iOS Safari leaves :hover stuck after a tap, so a
           chip that shifted into the just-tapped spot inherits the hover
           background. Disable hover-bg effects when no real hover capability
           is present. */
        @media (hover: none) {
          .hover\\:bg-red-600:hover,
          .hover\\:bg-red-700:hover,
          .hover\\:bg-red-500:hover,
          .hover\\:bg-white:hover,
          .hover\\:bg-opacity-10:hover { background-color: transparent !important; }
          .hover\\:bg-zinc-700:hover { background-color: inherit !important; }
          .hover\\:bg-zinc-600:hover { background-color: inherit !important; }
          .hover\\:text-white:hover,
          .hover\\:text-zinc-300:hover { color: inherit !important; }
        }
        /* zinc-600 on zinc-950 is ~2.6:1 - too faint for the helper texts
           that use it. zinc-500 reaches ~4:1. */
        .theme-dark .text-zinc-600 { color: #71717a !important; }
        .theme-dark .placeholder-zinc-600::placeholder { color: #71717a !important; }
        /* Root may have bg-zinc-950 + theme-light on the SAME element — match both descendant AND same-element */
        .theme-light.bg-zinc-950, .theme-light .bg-zinc-950 { background-color: #ffffff !important; }
        .theme-light.bg-zinc-900, .theme-light .bg-zinc-900 { background-color: #fafafa !important; }
        .theme-light.bg-zinc-800, .theme-light .bg-zinc-800 { background-color: #f4f4f5 !important; }
        .theme-light.bg-zinc-700, .theme-light .bg-zinc-700 { background-color: #e4e4e7 !important; }
        .theme-light.bg-zinc-600, .theme-light .bg-zinc-600 { background-color: #d4d4d8 !important; }
        .theme-light.bg-zinc-500, .theme-light .bg-zinc-500 { background-color: #a1a1aa !important; }
        .theme-light.text-zinc-100, .theme-light .text-zinc-100 { color: #27272a !important; }
        .theme-light.text-zinc-200, .theme-light .text-zinc-200 { color: #3f3f46 !important; }
        .theme-light.text-zinc-300, .theme-light .text-zinc-300 { color: #52525b !important; }
        .theme-light.text-zinc-400, .theme-light .text-zinc-400 { color: #52525b !important; }
        .theme-light.text-zinc-500, .theme-light .text-zinc-500 { color: #71717a !important; }
        .theme-light.text-zinc-600, .theme-light .text-zinc-600 { color: #71717a !important; }
        /* text-white default → dark in light mode (e.g. page title), but keep it WHITE on saturated chips */
        .theme-light .text-white { color: #18181b !important; }
        .theme-light .text-white.bg-indigo-500,    .theme-light .text-white.bg-indigo-600,
        .theme-light .text-white.bg-indigo-700,    .theme-light .text-white.bg-purple-500,
        .theme-light .text-white.bg-purple-600,    .theme-light .text-white.bg-purple-700,
        .theme-light .text-white.bg-teal-600,      .theme-light .text-white.bg-red-500,
        .theme-light .text-white.bg-red-600,       .theme-light .text-white.bg-red-700,
        .theme-light .text-white.bg-rose-600,      .theme-light .text-white.bg-orange-500,
        .theme-light .text-white.bg-orange-600,    .theme-light .text-white.bg-amber-600,
        .theme-light .text-white.bg-emerald-500,   .theme-light .text-white.bg-emerald-600,
        .theme-light .text-white.bg-fuchsia-600,   .theme-light .text-white.bg-cyan-500,
        .theme-light .text-white.bg-yellow-500,
        .theme-light [class*="bg-gradient-"].text-white { color: #ffffff !important; }
        .theme-light .border-zinc-500 { border-color: #d4d4d8 !important; }
        .theme-light .border-zinc-600 { border-color: #d4d4d8 !important; }
        .theme-light .border-zinc-700 { border-color: #d4d4d8 !important; }
        .theme-light .border-zinc-800 { border-color: #e4e4e7 !important; }
        .theme-light .placeholder-zinc-600::placeholder { color: #71717a !important; }
        .theme-light .hover\\:bg-zinc-700:hover { background-color: #d4d4d8 !important; }
        .theme-light .hover\\:bg-zinc-600:hover { background-color: #a1a1aa !important; }
        .theme-light .hover\\:text-zinc-300:hover { color: #3f3f46 !important; }
        .theme-light .hover\\:text-white:hover { color: #18181b !important; }
        /* Alert/info dark backgrounds → pale tints */
        .theme-light .bg-indigo-950 { background-color: #eef2ff !important; }
        .theme-light .border-indigo-800 { border-color: #c7d2fe !important; }
        .theme-light .text-indigo-300 { color: #4338ca !important; }
        .theme-light .text-indigo-500 { color: #6366f1 !important; }
        .theme-light .text-indigo-200 { color: #4338ca !important; }
        .theme-light .bg-red-950 { background-color: #fef2f2 !important; }
        .theme-light .bg-red-900 { background-color: #fee2e2 !important; }
        .theme-light .border-red-800 { border-color: #fecaca !important; }
        .theme-light .text-red-300 { color: #b91c1c !important; }
        /* orange-300 links and labels are unreadable on white */
        .theme-light .text-orange-300 { color: #c2410c !important; }
        .theme-light .text-red-400 { color: #b91c1c !important; }
        .theme-light .text-red-600 { color: #b91c1c !important; }
        .theme-light .text-red-700 { color: #b91c1c !important; }
        .theme-light .bg-gradient-to-r.from-pink-950.to-purple-950 {
          background-image: linear-gradient(to right, #fdf2f8, #faf5ff) !important;
        }
        .theme-light .border-pink-800 { border-color: #fbcfe8 !important; }
        .theme-light .text-pink-200 { color: #9d174d !important; }
        .theme-light .text-pink-300 { color: #be185d !important; }
        .theme-light .text-pink-500 { color: #db2777 !important; }
        .theme-light .border-emerald-800 { border-color: #a7f3d0 !important; }
        .theme-light .border-emerald-900 { border-color: #6ee7b7 !important; }
        .theme-light .text-emerald-300 { color: #047857 !important; }
        .theme-light .text-emerald-400 { color: #047857 !important; }
        .theme-light .border-amber-800 { border-color: #fde68a !important; }
        .theme-light .text-amber-300 { color: #b45309 !important; }
        .theme-light .text-amber-400 { color: #b45309 !important; }
        .theme-light .text-sky-300 { color: #0369a1 !important; }
        .theme-light .text-yellow-400 { color: #a16207 !important; }
        .theme-light .text-fuchsia-200 { color: #86198f !important; }
        .theme-light .text-purple-200 { color: #6b21a8 !important; }
        .theme-light .text-teal-200 { color: #115e59 !important; }
        /* Chip context: text-{color}-200 stays light when nested in or on a saturated bg-{color}-N chip */
        .theme-light .bg-indigo-500 .text-indigo-200, .theme-light .bg-indigo-600 .text-indigo-200, .theme-light .bg-indigo-700 .text-indigo-200,
        .theme-light .bg-indigo-500.text-indigo-200, .theme-light .bg-indigo-600.text-indigo-200, .theme-light .bg-indigo-700.text-indigo-200 { color: #c7d2fe !important; }
        .theme-light .bg-purple-500 .text-purple-200, .theme-light .bg-purple-600 .text-purple-200, .theme-light .bg-purple-700 .text-purple-200,
        .theme-light .bg-purple-500.text-purple-200, .theme-light .bg-purple-600.text-purple-200, .theme-light .bg-purple-700.text-purple-200 { color: #e9d5ff !important; }
        .theme-light .bg-fuchsia-500 .text-fuchsia-200, .theme-light .bg-fuchsia-600 .text-fuchsia-200,
        .theme-light .bg-fuchsia-500.text-fuchsia-200, .theme-light .bg-fuchsia-600.text-fuchsia-200 { color: #f5d0fe !important; }
        .theme-light .bg-teal-500 .text-teal-200, .theme-light .bg-teal-600 .text-teal-200,
        .theme-light .bg-teal-500.text-teal-200, .theme-light .bg-teal-600.text-teal-200 { color: #99f6e4 !important; }
      `}</style>

      {/* Header */}
      <div className="border-b border-zinc-800 px-4 py-2.5 pr-12 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <div title={t.appSubtitle}
            className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-lg shrink-0">🎵</div>
          <h1 className="text-base font-semibold text-white truncate">SUNO<span className="hidden sm:inline"> Song Creator</span></h1>
          <button onClick={checkApi}
            title={apiStatus==="error"?(isEn?"API error - tap to retry":"API-Fehler - tippen für neuen Versuch"):(isEn?"API connected - tap to recheck":"API verbunden - tippen für neuen Check")}
            aria-label={isEn?"API status":"API-Status"}
            className={"w-2 h-2 rounded-full shrink-0 transition-colors "+(
              apiStatus==="ok"?"bg-emerald-500":
              apiStatus==="error"?"bg-red-500":"bg-zinc-500 animate-pulse")}/>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={function(){setTheme(theme==="dark"?"light":"dark");}}
            title={isEn?"Toggle theme":"Theme wechseln"} aria-label={isEn?"Toggle theme":"Theme wechseln"}
            className="px-2.5 py-1.5 rounded text-sm border border-zinc-700 text-zinc-400 hover:border-indigo-500 hover:text-indigo-300 transition-all">
            {theme==="dark"?"☀":"🌙"}
          </button>
          <div className="flex items-center gap-1 bg-zinc-800 rounded-lg p-1">
            <button onClick={function(){setUiLang("en");}}
              className={"px-2.5 py-1 rounded text-xs font-semibold transition-all "+
                (uiLang==="en"?"bg-indigo-600 text-white":"text-zinc-500 hover:text-zinc-300")}>EN</button>
            <button onClick={function(){setUiLang("de");}}
              className={"px-2.5 py-1 rounded text-xs font-semibold transition-all "+
                (uiLang==="de"?"bg-indigo-600 text-white":"text-zinc-500 hover:text-zinc-300")}>DE</button>
          </div>
          {!confirmReset
            ?<button onClick={function(){setConfirmReset(true);}}
              title={t.restart} aria-label={t.restart}
              className="px-3 py-1.5 rounded text-xs font-medium border border-zinc-700 text-zinc-400 hover:border-red-600 hover:text-red-400 transition-all">
              ↺<span className="hidden sm:inline"> {t.restart}</span>
            </button>
            :<div className="flex items-center gap-1">
              <button onClick={resetAll}
                title={t.yes} aria-label={t.yes}
                className="w-8 h-8 rounded flex items-center justify-center bg-red-700 hover:bg-red-600 text-white text-sm font-bold">
                ✓
              </button>
              <button onClick={function(){setConfirmReset(false);}}
                title={t.cancel} aria-label={t.cancel}
                className="w-8 h-8 rounded flex items-center justify-center bg-zinc-700 hover:bg-zinc-600 text-white text-sm font-bold">
                ✕
              </button>
            </div>
          }
        </div>
      </div>

      {/* Panel Toggle - wide screens show both panels side by side */}
      <div className="flex border-b border-zinc-800 lg:hidden">
        <button onClick={function(){setPanel("settings");}}
          className={"flex-1 py-2.5 text-xs font-semibold transition-all "+
            (panel==="settings"?"bg-zinc-800 text-white border-b-2 border-indigo-500":"text-zinc-500 hover:text-zinc-300")}>
          ⚙️ {t.panelSettings}
        </button>
        <button onClick={function(){setPanel("output");}}
          className={"flex-1 py-2.5 text-xs font-semibold transition-all relative "+
            (panel==="output"?"bg-zinc-800 text-white border-b-2 border-indigo-500":"text-zinc-500 hover:text-zinc-300")}>
          🎵 {t.panelResult}
          {output&&panel!=="output"&&
            <span className="absolute top-1.5 right-6 w-2 h-2 rounded-full bg-indigo-500"/>}
        </button>
      </div>

      <div className="flex-1 overflow-hidden lg:grid lg:grid-cols-2" style={{minHeight:0}}>

        {/* SETTINGS */}
        {(
          <div className={"h-full overflow-y-auto px-4 space-y-5 lg:border-r lg:border-zinc-800 "+(panel==="settings"?"":"hidden lg:block")}>

            {/* Quick-Nav-Chips */}
            <div className="sticky top-0 -mx-4 px-4 pt-3 pb-2 bg-zinc-950 z-20 border-b border-zinc-800 mb-1">
              <div className="flex gap-1.5 overflow-x-auto" style={{scrollbarWidth:"none", WebkitOverflowScrolling:"touch"}}>
                {[
                  {id:"smartFill",   label:isEn?"Smart Fill":"Smart"},
                  {id:"presets",     label:isEn?"Presets":"Vorlagen"},
                  {id:"artists",     label:isEn?"Artists":"Künstler"},
                  {id:"genre",       label:"Genre"},
                  {id:"mood",        label:"Mood"},
                  {id:"energyTempo", label:"Tempo"},
                  {id:"key",         label:isEn?"Key":"Tonart"},
                  {id:"dynamics",    label:isEn?"Dynamics":"Dynamik"},
                  {id:"vocals",      label:"Vocals"},
                  {id:"production",  label:isEn?"Production":"Produktion"},
                  {id:"eraLang",     label:"Era"},
                  {id:"structure",   label:isEn?"Structure":"Struktur"},
                  {id:"lyrics",      label:"Lyrics"},
                  {id:"advanced",    label:isEn?"Advanced":"Erweitert"},
                  {id:"exportImport",label:"Export"}
                ].map(function(item){
                  return (
                    <button key={item.id} onClick={function(){navigateTo(item.id);}}
                      className="px-2.5 py-1 rounded-full text-[11px] font-medium border border-zinc-700 text-zinc-400 whitespace-nowrap shrink-0 hover:border-indigo-500 hover:text-indigo-300 transition-all">
                      {item.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Smart Fill — unified Search + Creative */}
            <Section title={isEn?"Smart Fill":"Smart-Eingabe"}
              onClear={function(){
                setSearchQ("");setSearchInfo("");setSearchErr("");
                setCreativeP("");setCreativeInfo("");setCreativeErr("");
              }}
              id="smartFill" isOpen={openSections.smartFill} onToggle={function(){toggleSec("smartFill");}}
              hasData={!!(searchQ.trim()||creativeP.trim())}>
              <div className="flex gap-1 bg-zinc-800 rounded-lg p-1 mb-3">
                <button onClick={function(){setSmartFillMode("artist");}}
                  className={"flex-1 py-1.5 rounded text-xs font-semibold transition-all "+
                    (smartFillMode==="artist"?"bg-indigo-600 text-white":"text-zinc-500 hover:text-zinc-300")}>
                  ⚡ {isEn?"Artist / Song":"Artist / Song"}
                </button>
                <button onClick={function(){setSmartFillMode("creative");}}
                  className={"flex-1 py-1.5 rounded text-xs font-semibold transition-all "+
                    (smartFillMode==="creative"?"bg-gradient-to-r from-pink-600 to-purple-600 text-white":"text-zinc-500 hover:text-zinc-300")}>
                  ✨ {isEn?"Free Idea":"Freie Idee"}
                </button>
              </div>
              {smartFillMode==="artist" ? (
                <>
                  <p className="text-xs text-zinc-600 mb-2">{t.searchDesc}</p>
                  <div className="flex gap-2">
                    <input value={searchQ}
                      onChange={function(e){setSearchQ(e.target.value);}}
                      onKeyDown={function(e){if(e.key==="Enter")analyzeSearch();}}
                      placeholder={t.searchPlaceholder}
                      className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"/>
                    <button onClick={analyzeSearch} disabled={searching||!searchQ.trim()}
                      className={"px-3 py-2 rounded text-xs font-medium flex items-center gap-1.5 transition-all "+
                        (searching||!searchQ.trim()?"bg-zinc-700 text-zinc-500 cursor-not-allowed":"bg-indigo-600 hover:bg-indigo-500 text-white")}>
                      {searching
                        ?<span className="w-3 h-3 border border-zinc-500 border-t-indigo-400 rounded-full animate-spin"/>
                        :"⚡"}
                      {searching?t.analyzing:t.analyzeBtn}
                    </button>
                  </div>
                  {searchInfo&&
                    <div className="mt-2 bg-indigo-950 border border-indigo-800 rounded-lg px-3 py-2">
                      <p className="text-xs text-indigo-300">{searchInfo}</p>
                      <p className="text-xs text-indigo-500 mt-0.5">{t.analyzedInfo}</p>
                    </div>}
                  {searchErr&&
                    <div className="mt-2 bg-red-950 border border-red-800 rounded-lg px-3 py-2">
                      <p className="text-xs text-red-400 font-semibold mb-0.5">{t.analysisFailed}</p>
                      <p className="text-xs text-red-300">{searchErr}</p>
                    </div>}
                </>
              ) : (
                <>
                  <p className="text-xs text-zinc-600 mb-2">{t.creativeDesc}</p>
                  <textarea value={creativeP}
                    onChange={function(e){setCreativeP(e.target.value);}}
                    onKeyDown={function(e){if(e.key==="Enter"&&(e.metaKey||e.ctrlKey))analyzeCreative();}}
                    placeholder={t.creativePlaceholder} rows={3}
                    className="w-full bg-zinc-800 border border-zinc-700 rounded-lg px-3 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-pink-500 resize-none mb-2"/>
                  <button onClick={analyzeCreative}
                    disabled={creativeAnalyzing||!creativeP.trim()}
                    className={"w-full py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-2 transition-all "+
                      (creativeAnalyzing||!creativeP.trim()
                        ?"bg-zinc-700 text-zinc-500 cursor-not-allowed"
                        :"bg-gradient-to-r from-pink-600 to-purple-600 hover:from-pink-500 hover:to-purple-500 text-white")}>
                    {creativeAnalyzing
                      ?<><span className="w-3.5 h-3.5 border border-zinc-500 border-t-pink-400 rounded-full animate-spin"/>{t.creativeAnalyzing}</>
                      :<><span>✨</span>{t.creativeBtn}</>}
                  </button>
                  {creativeInfo&&
                    <div className="mt-2 bg-gradient-to-r from-pink-950 to-purple-950 border border-pink-800 rounded-lg px-3 py-2">
                      <p className="text-xs text-pink-200 font-medium mb-0.5">{t.creativeInterpretation}</p>
                      <p className="text-xs text-pink-300">{creativeInfo}</p>
                      <p className="text-xs text-pink-500 mt-1">{t.creativeApplied}</p>
                    </div>}
                  {creativeErr&&
                    <div className="mt-2 bg-red-950 border border-red-800 rounded-lg px-3 py-2">
                      <p className="text-xs text-red-400">{creativeErr}</p>
                    </div>}
                </>
              )}
            </Section>

            {/* Presets */}
            <Section title={isEn?"Presets":"Vorlagen"}
              id="presets" isOpen={openSections.presets} onToggle={function(){toggleSec("presets");}}>
              <p className="text-[11px] font-medium text-zinc-400 mb-1.5">{isEn?"Templates":"Vorlagen"}</p>
              <div className="flex flex-wrap gap-1.5 mb-4">
                {BUILTIN_PRESETS.map(function(p){
                  return (
                    <button key={p.name} onClick={function(){loadPreset(p);}}
                      className="px-2.5 py-1 rounded-full text-xs border border-zinc-700 text-zinc-300 hover:border-indigo-500 hover:text-indigo-300 transition-all">
                      {p.name}
                    </button>
                  );
                })}
              </div>
              {presets.length>0&&(
                <>
                  <p className="text-[11px] font-medium text-zinc-400 mb-1.5">{isEn?"Saved":"Gespeichert"}</p>
                  <div className="flex flex-wrap gap-1.5 mb-4">
                    {presets.map(function(p){
                      return (
                        <span key={p.id} className="flex items-center rounded-full border border-zinc-700 bg-zinc-800 text-xs overflow-hidden">
                          <button onClick={function(){loadPreset(p);}}
                            className="px-2.5 py-1 text-zinc-300 hover:bg-white hover:bg-opacity-10">
                            {p.name}
                          </button>
                          <button onClick={function(){deletePreset(p.id);}}
                            className="px-1.5 py-1 text-zinc-500 hover:bg-red-700 hover:text-white border-l border-zinc-700">x</button>
                        </span>
                      );
                    })}
                  </div>
                </>
              )}
              <div className="flex gap-2">
                <input value={newPresetName}
                  onChange={function(e){setNewPresetName(e.target.value);}}
                  onKeyDown={function(e){if(e.key==="Enter")savePreset();}}
                  placeholder={isEn?"Save current as...":"Aktuelle speichern als..."}
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"/>
                <button onClick={savePreset} disabled={!newPresetName.trim()}
                  className={"px-3 py-1.5 rounded text-xs font-medium "+
                    (newPresetName.trim()?"bg-indigo-700 hover:bg-indigo-600 text-white":"bg-zinc-700 text-zinc-500 cursor-not-allowed")}>
                  💾 {isEn?"Save":"Speichern"}
                </button>
              </div>
            </Section>

            {/* Artists */}
            <Section title={t.artistTitle}
              onClear={function(){clearWithUndo(t.artistTitle, function(){
                var sa=artists, sav=availArtists, sca=customArtist;
                setArtists([]); setAvailArtists(PRESET_ARTISTS.slice()); setCustomArtist("");
                return function(){ setArtists(sa); setAvailArtists(sav); setCustomArtist(sca); };
              });}}
              id="artists" isOpen={openSections.artists} onToggle={function(){toggleSec("artists");}}
              hasData={artists.length>0}>
              <p className="text-xs text-zinc-600 mb-2">{t.artistDesc}</p>
              <div className="flex gap-2 mb-3">
                <input value={customArtist}
                  onChange={function(e){setCustomArtist(e.target.value);}}
                  onKeyDown={function(e){if(e.key==="Enter"){addArtist(customArtist);setCustomArtist("");}}}
                  placeholder={t.artistAdd}
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-purple-500"/>
                <button onClick={function(){addArtist(customArtist);setCustomArtist("");}}
                  className="px-3 py-1.5 bg-purple-700 hover:bg-purple-600 rounded text-xs text-white font-medium">+ Add</button>
              </div>
              <div className="space-y-3 mb-3">
                {ARTIST_GROUPS.map(function(grp){
                  var vis=grp.artists.filter(function(a){return availArtists.includes(a);});
                  if(!vis.length)return null;
                  return (
                    <div key={grp.label}>
                      <p className="text-xs text-zinc-600 mb-1">{grp.label}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {vis.map(function(a){
                          var active=artists.includes(a);
                          return (
                            <span key={a}
                              className={"flex items-center rounded border text-xs transition-all overflow-hidden "+
                                (active?"bg-purple-600 border-purple-500 text-white":"bg-zinc-800 border-zinc-700 text-zinc-300")}>
                              <button onClick={function(){toggle(artists,setArtists,a);}}
                                className="px-2 py-1 hover:bg-white hover:bg-opacity-10">{a}</button>
                              <button onClick={function(){removeArtist(a);}}
                                className={"px-1.5 py-1 border-l "+
                                  (active?"border-purple-400 hover:bg-red-600 text-purple-200 hover:text-white":"border-zinc-700 hover:bg-red-700 text-zinc-500 hover:text-white")}>x</button>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {availArtists.filter(function(a){return !PRESET_ARTISTS.includes(a);}).length>0&&(
                  <div>
                    <p className="text-xs text-zinc-600 mb-1">Custom</p>
                    <div className="flex flex-wrap gap-1.5">
                      {availArtists.filter(function(a){return !PRESET_ARTISTS.includes(a);}).map(function(a){
                        var active=artists.includes(a);
                        return (
                          <span key={a}
                            className={"flex items-center rounded border text-xs transition-all overflow-hidden "+
                              (active?"bg-fuchsia-600 border-fuchsia-500 text-white":"bg-zinc-800 border-zinc-700 text-zinc-300")}>
                            <button onClick={function(){toggle(artists,setArtists,a);}}
                              className="px-2 py-1 hover:bg-white hover:bg-opacity-10">{a}</button>
                            <button onClick={function(){removeArtist(a);}}
                              className={"px-1.5 py-1 border-l "+
                                (active?"border-fuchsia-400 hover:bg-red-600 text-fuchsia-200 hover:text-white":"border-zinc-700 hover:bg-red-700 text-zinc-500 hover:text-white")}>x</button>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
              {artists.length>0&&
                <p className="text-xs text-zinc-500 mt-1.5">{t.artistAnalyze}{artists.join(", ")}</p>}
            </Section>

            {/* Genre */}
            <Section title={t.genreTitle}
              onClear={function(){clearWithUndo(t.genreTitle, function(){
                var sg=genres, seg=extraGenres, shg=hiddenGenres, ssh=showHidden;
                setGenres([]); setExtraGenres([]); setHiddenGenres([]); setShowHidden(false);
                return function(){ setGenres(sg); setExtraGenres(seg); setHiddenGenres(shg); setShowHidden(ssh); };
              });}}
              id="genre" isOpen={openSections.genre} onToggle={function(){toggleSec("genre");}}
              hasData={genres.length>0}>
              <div className="flex gap-2 mb-3">
                <input value={customGenre}
                  onChange={function(e){setCustomGenre(e.target.value);}}
                  onKeyDown={function(e){if(e.key==="Enter"){addCustomGenre(customGenre);setCustomGenre("");}}}
                  placeholder={t.genreAdd}
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1.5 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"/>
                <button onClick={function(){addCustomGenre(customGenre);setCustomGenre("");}}
                  className="px-3 py-1.5 bg-indigo-700 hover:bg-indigo-600 rounded text-xs text-white font-medium">+ Add</button>
              </div>
              <div className="space-y-3 mb-2">
                {GENRE_GROUPS.map(function(grp){
                  var vis=grp.genres.filter(function(g){return !hiddenGenres.includes(g);});
                  if(!vis.length)return null;
                  return (
                    <div key={grp.label}>
                      <p className="text-xs text-zinc-600 mb-1">{grp.label}</p>
                      <div className="flex flex-wrap gap-1.5">
                        {vis.map(function(g){
                          var active=genres.includes(g);
                          return (
                            <span key={g}
                              className={"flex items-center rounded border text-xs transition-all overflow-hidden "+
                                (active?"bg-indigo-600 border-indigo-500 text-white":"bg-zinc-800 border-zinc-700 text-zinc-300")}>
                              <button onClick={function(){toggle(genres,setGenres,g);if(!genres.includes(g))autoBpm(g);}}
                                className="px-2 py-1 hover:bg-white hover:bg-opacity-10">{g}</button>
                              <button onClick={function(){hideGenre(g);}}
                                className={"px-1.5 py-1 border-l "+
                                  (active?"border-indigo-400 text-indigo-200 hover:bg-red-600 hover:text-white":"border-zinc-700 text-zinc-600 hover:bg-zinc-700 hover:text-zinc-300")}>x</button>
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
                {extraGenres.filter(function(g){return !hiddenGenres.includes(g);}).length>0&&(
                  <div>
                    <p className="text-xs text-zinc-600 mb-1">Custom</p>
                    <div className="flex flex-wrap gap-1.5">
                      {extraGenres.filter(function(g){return !hiddenGenres.includes(g);}).map(function(g){
                        var active=genres.includes(g);
                        return (
                          <span key={g}
                            className={"flex items-center rounded border text-xs transition-all overflow-hidden "+
                              (active?"bg-teal-600 border-teal-500 text-white":"bg-zinc-800 border-zinc-700 text-zinc-300")}>
                            <button onClick={function(){toggle(genres,setGenres,g);if(!genres.includes(g))autoBpm(g);}}
                              className="px-2 py-1 hover:bg-white hover:bg-opacity-10">{g}</button>
                            <button onClick={function(){hideGenre(g);}}
                              className={"px-1.5 py-1 border-l "+
                                (active?"border-teal-400 text-teal-200 hover:bg-red-600 hover:text-white":"border-zinc-700 text-zinc-600 hover:bg-zinc-700 hover:text-zinc-300")}>x</button>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}
                {hiddenGenres.length>0&&(
                  <div>
                    <button onClick={function(){setShowHidden(!showHidden);}}
                      className="text-xs text-zinc-500 hover:text-zinc-300">
                      {showHidden?"▲":"▼"} {hiddenGenres.length}{t.hiddenGenres}
                    </button>
                    {showHidden&&(
                      <div className="flex flex-wrap gap-1.5 mt-1">
                        {hiddenGenres.map(function(g){
                          return (
                            <button key={g} onClick={function(){restoreGenre(g);}}
                              className="px-2 py-1 rounded border text-xs bg-zinc-800 border-zinc-600 text-zinc-500 hover:border-indigo-500 hover:text-indigo-300">
                              + {g}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}
              </div>
              {genres.length>0&&BPM_GUIDE[genres[0]]&&
                <p className="text-xs text-zinc-500 mt-1">{t.genreTypical}{genres[0]}: {BPM_GUIDE[genres[0]]} BPM</p>}
            </Section>

            {/* Mood */}
            <Section title={t.moodTitle}
              onClear={function(){clearWithUndo(t.moodTitle, function(){
                var sm=moods;
                setMoods([]);
                return function(){ setMoods(sm); };
              });}}
              id="mood" isOpen={openSections.mood} onToggle={function(){toggleSec("mood");}}
              hasData={moods.length>0}>
              <div className="flex flex-wrap gap-1.5">
                {MOODS.map(function(m){
                  var active=moods.includes(m);
                  return (
                    <button key={m} onClick={function(){toggle(moods,setMoods,m);}}
                      className={"px-2 py-1 rounded text-xs border transition-all "+
                        (active?"bg-purple-600 text-white border-purple-500":"bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-purple-500")}>
                      {m}
                    </button>
                  );
                })}
              </div>
            </Section>

            {/* Energy & Tempo */}
            <Section title={t.energyTempoTitle}
              onClear={function(){clearWithUndo(t.energyTempoTitle, function(){
                var se=energy, st=tempoTerm, sb1=bpmMin, sb2=bpmMax;
                setEnergy("Medium"); setTempoTerm(""); setBpmMin(""); setBpmMax("");
                return function(){ setEnergy(se); setTempoTerm(st); setBpmMin(sb1); setBpmMax(sb2); };
              });}}
              id="energyTempo" isOpen={openSections.energyTempo} onToggle={function(){toggleSec("energyTempo");}}
              hasData={!!(energy!=="Medium"||tempoTerm||bpmMin||bpmMax)}>
              <div className="flex gap-2 mb-3">
                {["Low","Medium","High"].map(function(lv){
                  return (
                    <button key={lv} onClick={function(){setEnergy(lv);}}
                      className={"flex-1 py-1.5 rounded text-xs font-medium border transition-all "+
                        (energy===lv?"bg-teal-600 border-teal-500 text-white":"bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-teal-600")}>
                      {lv}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-zinc-500 mb-1.5">{t.tempoGlossary}</p>
              <div className="space-y-1 mb-3">
                {TEMPO_TERMS.map(function(term){
                  return (
                    <button key={term.label} onClick={function(){applyTempoTerm(term.label);}}
                      className={"flex items-center justify-between w-full px-3 py-1.5 rounded text-xs border transition-all "+
                        (tempoTerm===term.label?"bg-indigo-700 border-indigo-500 text-white":"bg-zinc-800 border-zinc-700 text-zinc-300 hover:border-indigo-500")}>
                      <span className="font-medium">{term.label}</span>
                      <span className={tempoTerm===term.label?"text-indigo-200":"text-zinc-500"}>
                        {term.bpmLo>0?term.bpmLo+"-"+term.bpmHi+" BPM ":""}
                        {isEn?term.en:term.de}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2 items-center">
                <input value={bpmMin} onChange={function(e){setBpmMin(e.target.value);}}
                  placeholder={t.minBpm}
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"/>
                <span className="text-zinc-600 text-xs">-</span>
                <input value={bpmMax} onChange={function(e){setBpmMax(e.target.value);}}
                  placeholder={t.maxBpm}
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500"/>
              </div>
            </Section>

            {/* Key */}
            <Section title={t.keyTitle}
              onClear={function(){clearWithUndo(t.keyTitle, function(){
                var sk=songKey;
                setSongKey("");
                return function(){ setSongKey(sk); };
              });}}
              id="key" isOpen={openSections.key} onToggle={function(){toggleSec("key");}}
              hasData={!!songKey}>
              <div className="flex gap-2">
                {["Major","Minor"].map(function(k){
                  return (
                    <button key={k} onClick={function(){setSongKey(songKey===k?"":k);}}
                      className={"flex-1 py-1.5 rounded text-xs font-medium border transition-all "+
                        (songKey===k?"bg-indigo-600 border-indigo-500 text-white":"bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-indigo-500")}>
                      {k}
                    </button>
                  );
                })}
              </div>
            </Section>

            {/* Dynamics */}
            <Section title={t.dynamicsTitle}
              onClear={function(){clearWithUndo(t.dynamicsTitle, function(){
                var sd=dynamics;
                setDynamics([]);
                return function(){ setDynamics(sd); };
              });}}
              id="dynamics" isOpen={openSections.dynamics} onToggle={function(){toggleSec("dynamics");}}
              hasData={dynamics.length>0}>
              <div className="flex flex-wrap gap-1.5">
                {DYNAMICS.map(function(d){
                  var active=dynamics.includes(d);
                  var info=DYNAMICS_INFO[d];
                  return (
                    <TooltipBtn key={d} label={d} active={active}
                      onClick={function(){toggle(dynamics,setDynamics,d);}}
                      tooltip={info?(isEn?info.en:info.de):null}
                      activeClass="bg-orange-600 text-white border-orange-500"
                      inactiveClass="bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-orange-500"/>
                  );
                })}
              </div>
            </Section>

            {/* Vocals */}
            <Section title={t.vocalsTitle}
              onClear={function(){clearWithUndo(t.vocalsTitle, function(){
                var svt=vocalType, svn=vocalTone, sac=accent;
                setVocalType(""); setVocalTone(""); setAccent("");
                return function(){ setVocalType(svt); setVocalTone(svn); setAccent(sac); };
              });}}
              id="vocals" isOpen={openSections.vocals} onToggle={function(){toggleSec("vocals");}}
              hasData={!!(vocalType||vocalTone||accent)}>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {VOCAL_TYPES.map(function(v){
                  var active=vocalType===v;
                  return (
                    <button key={v} onClick={function(){setVocalType(active?"":v);}}
                      className={"px-2 py-1 rounded text-xs border transition-all "+
                        (active?"bg-teal-600 text-white border-teal-500":"bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-teal-500")}>
                      {v}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-zinc-500 mb-1.5">{t.vocalToneLabel}</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {VOCAL_TONES.map(function(v){
                  var active=vocalTone===v;
                  return (
                    <button key={v} onClick={function(){setVocalTone(active?"":v);}}
                      className={"px-2 py-1 rounded text-xs border transition-all "+
                        (active?"bg-purple-600 text-white border-purple-500":"bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-purple-500")}>
                      {v}
                    </button>
                  );
                })}
              </div>
              <p className="text-xs text-zinc-500 mb-1.5">{isEn?"Accent / Dialect:":"Akzent / Dialekt:"}</p>
              <div className="flex flex-wrap gap-1.5">
                {ACCENTS.map(function(a){
                  var active=accent===a.value;
                  return (
                    <TooltipBtn key={a.label} label={a.label} active={active}
                      onClick={function(){setAccent(active?"":a.value);}}
                      tooltip={a.value}
                      activeClass="bg-amber-600 text-white border-amber-500"
                      inactiveClass="bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-amber-500"/>
                  );
                })}
              </div>
              {accent&&<p className="text-xs text-amber-400 mt-1.5 italic">{accent}</p>}
            </Section>

            {/* Production */}
            <Section title={t.productionTitle}
              onClear={function(){clearWithUndo(t.productionTitle, function(){
                var sp=prodFx;
                setProdFx([]);
                return function(){ setProdFx(sp); };
              });}}
              id="production" isOpen={openSections.production} onToggle={function(){toggleSec("production");}}
              hasData={prodFx.length>0}>
              <div className="flex flex-wrap gap-1.5">
                {PROD_FX.map(function(f){
                  var active=prodFx.includes(f);
                  var info=PROD_FX_INFO[f];
                  return (
                    <TooltipBtn key={f} label={f} active={active}
                      onClick={function(){toggle(prodFx,setProdFx,f);}}
                      tooltip={info?(isEn?info.en:info.de):null}
                      activeClass="bg-rose-600 text-white border-rose-500"
                      inactiveClass="bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-rose-500"/>
                  );
                })}
              </div>
            </Section>

            {/* Era & Language */}
            <Section title={t.eraLabel}
              onClear={function(){clearWithUndo(t.eraLabel, function(){
                var ser=era;
                setEra("");
                return function(){ setEra(ser); };
              });}}
              id="eraLang" isOpen={openSections.eraLang} onToggle={function(){toggleSec("eraLang");}}
              hasData={!!era}>
              <select value={era} onChange={function(e){setEra(e.target.value);}}
                className="w-full bg-zinc-800 border border-zinc-700 rounded px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500">
                <option value="">{t.modern}</option>
                {withCurrent(ERAS, era).map(function(er){return <option key={er} value={er}>{er}</option>;})}
              </select>
            </Section>

            {/* Structure */}
            <Section title={t.structureTitle}
              onClear={function(){clearWithUndo(t.structureTitle, function(){
                var ss=structure;
                setStructure(DEF_STRUCT.slice());
                return function(){ setStructure(ss); };
              });}}
              id="structure" isOpen={openSections.structure} onToggle={function(){toggleSec("structure");}}
              hasData={JSON.stringify(structure)!==JSON.stringify(DEF_STRUCT)}>
              <p className="text-[11px] font-medium text-zinc-400 mb-1.5">{isEn?"Templates":"Vorlagen"}</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {STRUCT_TEMPLATES.map(function(tpl){
                  var active = JSON.stringify(structure)===JSON.stringify(tpl.sections);
                  return (
                    <button key={tpl.label}
                      onClick={function(){
                        clearWithUndo(isEn?tpl.label:tpl.labelDe, function(){
                          var ss=structure;
                          setStructure(tpl.sections.slice());
                          return function(){ setStructure(ss); };
                        });
                      }}
                      className={"px-2.5 py-1 rounded-full text-xs border transition-all "+
                        (active
                          ? "border-indigo-500 text-indigo-300 bg-indigo-500/10"
                          : "border-zinc-700 text-zinc-300 hover:border-indigo-500 hover:text-indigo-300")}>
                      {isEn?tpl.label:tpl.labelDe}
                    </button>
                  );
                })}
              </div>
              <div className="space-y-1 mb-2">
                {structure.map(function(s,i){
                  return (
                    <div key={i} className="flex items-center gap-2 bg-zinc-800 rounded px-2 py-1">
                      <span className="text-zinc-500 text-xs w-4">{i+1}</span>
                      <span className="text-xs text-zinc-200 flex-1">{s}</span>
                      <div className="flex gap-1">
                        <button onClick={function(){
                          if(i>0){
                            var a=structure.slice();
                            var tmp=a[i-1];a[i-1]=a[i];a[i]=tmp;
                            setStructure(a);
                          }
                        }} className="text-zinc-600 hover:text-zinc-300 text-xs px-1">▲</button>
                        <button onClick={function(){
                          if(i<structure.length-1){
                            var a=structure.slice();
                            var tmp=a[i];a[i]=a[i+1];a[i+1]=tmp;
                            setStructure(a);
                          }
                        }} className="text-zinc-600 hover:text-zinc-300 text-xs px-1">▼</button>
                        <button onClick={function(){
                          setStructure(structure.filter(function(_,j){return j!==i;}));
                        }} className="text-red-700 hover:text-red-400 text-xs px-1">x</button>
                      </div>
                    </div>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <select value={addSec} onChange={function(e){setAddSec(e.target.value);}}
                  className="flex-1 bg-zinc-800 border border-zinc-700 rounded px-2 py-1.5 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500">
                  {STRUCT_OPTS.map(function(o){return <option key={o}>{o}</option>;})}
                </select>
                <button onClick={function(){setStructure(structure.concat([addSec]));}}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 rounded text-xs text-white font-medium">
                  + {t.addSection}
                </button>
              </div>
            </Section>

            {/* Lyrics & Content */}
            <Section title={isEn?"Lyrics & Content":"Lyrics & Inhalt"}
              onClear={function(){clearWithUndo(isEn?"Lyrics & Content":"Lyrics & Inhalt", function(){
                var slt=lyricThemes, slc=lyricContent, sol=ownLyrics, sts=titleSugg, sds=description;
                setLyricThemes([]); setLyricContent(""); setOwnLyrics(""); setTitleSugg(""); setDescription("");
                return function(){ setLyricThemes(slt); setLyricContent(slc); setOwnLyrics(sol); setTitleSugg(sts); setDescription(sds); };
              });}}
              id="lyrics" isOpen={openSections.lyrics} onToggle={function(){toggleSec("lyrics");}}
              hasData={!!(lyricThemes.length||lyricContent||ownLyrics||titleSugg||description)}>
              <div className="mb-4">
                <p className="text-[11px] font-medium text-zinc-400 mb-1.5">{t.lyricThemesTitle}</p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {THEMES.map(function(theme){
                    var active=lyricThemes.includes(theme);
                    return (
                      <button key={theme} onClick={function(){toggle(lyricThemes,setLyricThemes,theme);}}
                        className={"px-2 py-1 rounded text-xs border transition-all "+
                          (active?"bg-teal-600 text-white border-teal-500":"bg-zinc-800 text-zinc-300 border-zinc-700 hover:border-teal-500")}>
                        {theme}
                      </button>
                    );
                  })}
                </div>
                <textarea value={lyricContent}
                  onChange={function(e){setLyricContent(e.target.value);}}
                  placeholder={t.lyricContentPlaceholder} rows={3}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-teal-500 resize-none"/>
              </div>
              <div className="mb-4">
                <p className="text-[11px] font-medium text-zinc-400 mb-1.5">{t.ownLyricsTitle}</p>
                <textarea value={ownLyrics}
                  onChange={function(e){setOwnLyrics(e.target.value);}}
                  placeholder={t.ownLyricsPlaceholder} rows={5}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 resize-none"/>
              </div>
              <div className="mb-4">
                <p className="text-[11px] font-medium text-zinc-400 mb-1">{t.titleTitle}</p>
                <p className="text-xs text-zinc-600 mb-1.5">{t.titleDesc}</p>
                <input value={titleSugg} onChange={function(e){setTitleSugg(e.target.value);}}
                  placeholder={t.titlePlaceholder}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500"/>
              </div>
              <div>
                <p className="text-[11px] font-medium text-zinc-400 mb-1.5">{t.descTitle}</p>
                <textarea value={description}
                  onChange={function(e){setDescription(e.target.value);}}
                  placeholder={t.descPlaceholder} rows={3}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-indigo-500 resize-none"/>
              </div>
            </Section>

            {/* Advanced */}
            <Section title={t.advancedTitle}
              onClear={function(){clearWithUndo(t.advancedTitle, function(){
                var sex=excludeStyle, sin=instrumental, svm=voicesMode, sw=weirdness, ssi=styleInf, saa=autoAdvanced, smo=modelMode;
                var sdm=durationMode, sds=durationSec, smx=maxMode, svy=variety, ssm=sunoModel;
                setExcludeStyle(""); setInstrumental(false); setVoicesMode(false);
                setWeirdness(DEFAULT_WEIRDNESS); setStyleInf(70); setAutoAdvanced(true); setModelMode("premium");
                setDurationMode("auto"); setDurationSec(180); setMaxMode(DEFAULT_MAX_MODE); setVariety(DEFAULT_VARIETY); setSunoModel(DEFAULT_SUNO_MODEL);
                return function(){ setExcludeStyle(sex); setInstrumental(sin); setVoicesMode(svm); setWeirdness(sw); setStyleInf(ssi); setAutoAdvanced(saa); setModelMode(smo); setDurationMode(sdm); setDurationSec(sds); setMaxMode(smx); setVariety(svy); setSunoModel(ssm); };
              });}}
              id="advanced" isOpen={openSections.advanced} onToggle={function(){toggleSec("advanced");}}
              hasData={!!(excludeStyle||instrumental||voicesMode||weirdness!==DEFAULT_WEIRDNESS||styleInf!==70||!autoAdvanced||modelMode!=="premium"||durationMode!=="auto"||maxMode!==DEFAULT_MAX_MODE||variety!==DEFAULT_VARIETY||sunoModel!==DEFAULT_SUNO_MODEL)}>
              <div className="mb-3">
                <p className="text-xs font-medium text-zinc-300 mb-1.5">{isEn?"Quality":"Qualität"}</p>
                <div className="flex gap-1 bg-zinc-800 rounded-lg p-1">
                  {[["fast",isEn?"Fast":"Schnell","bg-emerald-600"],["premium","Premium","bg-indigo-600"],["max","Max","bg-purple-600"]].map(function(q){
                    var cm=CLAUDE_MODES[q[0]];
                    return (
                      <button key={q[0]} onClick={function(){setModelMode(q[0]);}}
                        className={"flex-1 min-w-0 py-1.5 rounded text-xs font-semibold leading-tight transition-all "+
                          (modelMode===q[0]?q[2]+" text-white":"text-zinc-400 hover:text-zinc-200")}>
                        {cm.icon} {q[1]}<span className="block text-[10px] font-medium opacity-70">{cm.name}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-zinc-500 mt-1 leading-snug">
                  {modelMode==="fast"
                    ? (isEn?"~2× cheaper per song than Premium. Solid pop/standard genres.":"~2× günstiger pro Song als Premium. Solide für Pop / Standardgenres.")
                    : modelMode==="max"
                    ? (isEn?"Most capable model. At least 2× the price of Premium, slower.":"Leistungsstärkstes Modell. Mindestens 2× so teuer wie Premium, langsamer.")
                    : (isEn?"Strong creative writing, the default.":"Starke Kreativtexte, der Standard.")}
                </p>
              </div>
              <div className="mb-4">
                <label className="text-xs font-medium text-zinc-300 block mb-1">{t.excludeLabel}</label>
                <input value={excludeStyle} maxLength={1000}
                  onChange={function(e){setExcludeStyle(e.target.value);}}
                  placeholder={t.excludePlaceholder}
                  className="w-full bg-zinc-800 border border-zinc-700 rounded px-3 py-2 text-xs text-zinc-200 placeholder-zinc-600 focus:outline-none focus:border-red-500"/>
                <div className="flex justify-between items-center mt-1">
                  <p className="text-[10px] text-zinc-500 leading-snug">{t.excludeHint}</p>
                  <span className={excludeStyle.length>=1000?"text-red-400 font-semibold text-[10px] shrink-0 ml-2":"text-zinc-600 text-[10px] shrink-0 ml-2"}>
                    {excludeStyle.length} / 1000 {t.chars}
                  </span>
                </div>
              </div>
              <div className="mb-4">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs text-zinc-400">{isEn?"Suno model":"Suno-Modell"}</label>
                  <span className="text-xs font-semibold text-white">{sunoModel}</span>
                </div>
                <div className="grid grid-cols-3 gap-1 bg-zinc-800 rounded-lg p-1">
                  {SUNO_MODELS.map(function(m){
                    return (
                      <button key={m.id} onClick={function(){setSunoModel(m.id);}} title={isEn?m.en:m.de}
                        className={"py-1 rounded text-xs font-semibold transition-all "+
                          (sunoModel===m.id?"bg-orange-600 text-white":"text-zinc-400 hover:text-zinc-200")}>
                        {m.id}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[10px] text-zinc-500 mt-1 leading-snug">
                  {(function(){ var m=SUNO_MODELS.find(function(x){return x.id===sunoModel;}); return m?(isEn?m.en:m.de):""; })()}
                </p>
              </div>
              <div className="mb-4">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs text-zinc-400">{t.durationLabel}</label>
                  <span className="text-xs font-semibold text-white">
                    {durationMode==="auto" ? t.durationAuto : fmtDuration(durationSec)}
                  </span>
                </div>
                <div className="flex gap-1 bg-zinc-800 rounded-lg p-1">
                  {[["auto",t.durationAuto],["custom",t.durationCustom]].map(function(opt){
                    return (
                      <button key={opt[0]} onClick={function(){setDurationMode(opt[0]);}}
                        className={"flex-1 py-1 rounded text-xs font-semibold transition-all "+
                          (durationMode===opt[0]?"bg-sky-600 text-white":"text-zinc-400 hover:text-zinc-200")}>
                        {opt[1]}
                      </button>
                    );
                  })}
                </div>
                {durationMode==="custom"&&
                  <input type="range" min={DURATION_MIN} max={DURATION_MAX} step={DURATION_STEP}
                    value={durationSec}
                    onChange={function(e){setDurationSec(Number(e.target.value));}}
                    className="w-full accent-sky-500 mt-2"/>}
                <p className="text-[10px] text-zinc-500 mt-1 leading-snug">{t.durationHint}</p>
              </div>
              <div className="mb-4">
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs text-zinc-400">{t.maxModeLabel}</label>
                  <Toggle value={maxMode} color="bg-amber-600"
                    onToggle={function(){setMaxMode(!maxMode);}}/>
                </div>
                <p className="text-[10px] text-zinc-500 leading-snug">{t.maxModeHint}</p>
              </div>
              <div className="grid grid-cols-2 gap-2 mb-4">
                {[
                  {val:instrumental, set:setInstrumental, color:"bg-teal-600",
                   label:isEn?"Instrumental":"Instrumental",
                   desc:isEn?"No vocals - music only":"Keine Vocals - nur Musik"},
                  {val:voicesMode, set:setVoicesMode, color:"bg-purple-600",
                   label:isEn?"Voices":"Voices",
                   desc:isEn?"Cloned voice - removes gender tags":"Geklonte Stimme - entfernt Gender-Tags"},
                  {val:autoAdvanced, set:setAutoAdvanced, color:"bg-emerald-600",
                   label:isEn?"Auto Mode":"Auto-Modus",
                   desc:isEn?"Claude picks Weirdness & Style Influence":"Claude wählt Weirdness & Style Influence"},
                ].map(function(item){
                  return (
                    <div key={item.label} title={item.desc}
                      className="flex flex-col bg-zinc-800 rounded-lg px-2.5 py-2 gap-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium text-zinc-200 leading-tight">{item.label}</p>
                        <Toggle value={item.val} color={item.color}
                          onToggle={function(){item.set(!item.val);}}/>
                      </div>
                      <p className="text-[10px] text-zinc-500 leading-snug">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
              {(function(){
                var adv = (output && output.advanced) || "";
                var wm = adv.match(/Weirdness[:\s]+(\d+)/i);
                var sm = adv.match(/Style Influence[:\s]+(\d+)/i);
                var autoWeird = autoAdvanced && wm ? Number(wm[1]) : null;
                var autoStyle = autoAdvanced && sm ? Number(sm[1]) : null;
                return (
                  <>
                    <div className="mb-4" style={{opacity: autoAdvanced ? 0.7 : 1}}>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs text-zinc-400">{t.weirdnessLabel}</label>
                        <span className="text-xs font-semibold text-white">
                          {autoAdvanced
                            ? (autoWeird!==null ? "AUTO → "+autoWeird+"%" : "AUTO")
                            : weirdness+"%"}
                        </span>
                      </div>
                      <input type="range" min="0" max="100"
                        value={autoAdvanced && autoWeird!==null ? autoWeird : weirdness}
                        disabled={autoAdvanced}
                        onChange={function(e){setWeirdness(Number(e.target.value));}}
                        className="w-full accent-indigo-500 disabled:cursor-not-allowed"/>
                      <div className="flex justify-between text-xs text-zinc-600 mt-0.5">
                        <span>{t.weirdnessLeft}</span>
                        <span className="text-zinc-500">{t.weirdnessMid}</span>
                        <span>{t.weirdnessRight}</span>
                      </div>
                    </div>
                    <div style={{opacity: autoAdvanced ? 0.7 : 1}}>
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs text-zinc-400">{t.styleInfluenceLabel}</label>
                        <span className="text-xs font-semibold text-white">
                          {autoAdvanced
                            ? (autoStyle!==null ? "AUTO → "+autoStyle+"%" : "AUTO")
                            : styleInf+"%"}
                        </span>
                      </div>
                      <input type="range" min="0" max="100"
                        value={autoAdvanced && autoStyle!==null ? autoStyle : styleInf}
                        disabled={autoAdvanced}
                        onChange={function(e){setStyleInf(Number(e.target.value));}}
                        className="w-full accent-purple-500 disabled:cursor-not-allowed"/>
                      <div className="flex justify-between text-xs text-zinc-600 mt-0.5">
                        <span>{t.styleLeft}</span>
                        <span>{t.styleRight}</span>
                      </div>
                    </div>
                    <div className="mt-4">
                      <div className="flex justify-between items-center mb-1">
                        <label className="text-xs text-zinc-400">{t.varietyLabel}</label>
                        <span className="text-xs font-semibold text-white">{variety}</span>
                      </div>
                      <div className="flex gap-1 bg-zinc-800 rounded-lg p-1">
                        {VARIETY_STEPS.map(function(step){
                          return (
                            <button key={step} onClick={function(){setVariety(step);}}
                              className={"flex-1 py-1 rounded text-[11px] font-semibold transition-all "+
                                (variety===step?"bg-pink-600 text-white":"text-zinc-400 hover:text-zinc-200")}>
                              {step}
                            </button>
                          );
                        })}
                      </div>
                      <p className="text-[10px] text-zinc-500 mt-1 leading-snug">{t.varietyHint}</p>
                    </div>
                  </>
                );
              })()}
            </Section>

            {/* Export / Import */}
            <Section title={t.exportImport}
              id="exportImport" isOpen={openSections.exportImport} onToggle={function(){toggleSec("exportImport");}}>
              <div className="flex items-center gap-2 mb-3 px-3 py-2 bg-zinc-800 rounded-lg">
                <span className="w-2 h-2 rounded-full bg-emerald-500 flex-shrink-0"/>
                <p className="text-xs text-zinc-400">{t.autoSaved}</p>
              </div>
              <div className="flex gap-2 mb-2">
                <button onClick={exportXML}
                  className="flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border border-zinc-600 bg-zinc-800 text-zinc-300 hover:border-emerald-500 hover:text-emerald-300 transition-all">
                  📋 {t.exportXml}
                </button>
                <label className="flex-1 py-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 border border-zinc-600 bg-zinc-800 text-zinc-300 hover:border-sky-500 hover:text-sky-300 transition-all cursor-pointer">
                  📤 {t.importXml}
                  <input type="file" accept=".xml" className="hidden"
                    onChange={function(e){importXML(e.target.files[0]);e.target.value="";}}/>
                </label>
              </div>
              {xmlExport&&(
                <div className="bg-zinc-900 border border-emerald-800 rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between px-3 py-2 border-b border-emerald-900">
                    <p className="text-xs text-emerald-400 font-medium">{t.copyAndSave}</p>
                    <div className="flex gap-2">
                      <button onClick={function(){
                        var w=window.open("","_blank");
                        if(w){
                          w.document.open();
                          w.document.write(
                            "<pre style='font-family:monospace;white-space:pre-wrap;padding:16px'>"+
                            xmlExport.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;")+
                            "</pre>"
                          );
                          w.document.close();
                        }
                      }} className="px-2 py-1 rounded text-xs bg-zinc-700 text-zinc-300 hover:bg-zinc-600">
                        {t.openTab}
                      </button>
                      <CopyBtn text={xmlExport} label={t.copyXml} doneLabel={t.copied}/>
                      <button onClick={function(){setXmlExport("");}}
                        className="text-xs text-zinc-500 hover:text-zinc-300 px-2">✕</button>
                    </div>
                  </div>
                  <textarea readOnly value={xmlExport} rows={6}
                    className="w-full bg-zinc-900 px-3 py-2 text-xs text-zinc-400 font-mono resize-none focus:outline-none"/>
                </div>
              )}
              {importMsg&&
                <p className="text-xs mt-2 px-3 py-2 rounded-lg bg-zinc-800 border border-zinc-700 text-zinc-300">
                  {importMsg}
                </p>}
            </Section>

            <div className="sticky bottom-0 -mx-4 px-4 pt-2 pb-3 bg-zinc-950 border-t border-zinc-800 z-10">
              {undoAction && (
                <div className="mb-2 px-3 py-2 bg-zinc-800 border border-zinc-700 rounded-lg flex items-center justify-between gap-2">
                  <p className="text-xs text-zinc-300 truncate">{undoAction.label}</p>
                  <button onClick={triggerUndo}
                    className="px-3 py-1 rounded text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white shrink-0">
                    {isEn?"Undo":"Rückgängig"}
                  </button>
                </div>
              )}
              <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                <span className="text-[11px] text-zinc-500 shrink-0">
                  📝 {isEn?"Lyrics in":"Lyrics auf"}:
                </span>
                <select value={lang} onChange={function(e){setLang(e.target.value);}}
                  className="bg-zinc-800 border border-zinc-700 rounded px-1.5 py-0.5 text-[11px] font-medium text-zinc-200 focus:outline-none focus:border-indigo-500">
                  {withCurrent(LANGUAGES, lang).map(function(ln){return <option key={ln} value={ln}>{ln}</option>;})}
                </select>
                <span className="text-[11px] text-zinc-600 shrink-0">·</span>
                <button onClick={function(){navigateTo("advanced");}}
                  className="text-[11px] text-zinc-400 hover:text-indigo-300 shrink-0">
                  {claudeMode(modelMode).icon+" "+claudeMode(modelMode).name}
                </button>
              </div>
              <button onClick={generate} disabled={loading}
                className={"w-full py-3 rounded-lg font-semibold text-sm transition-all "+
                  (loading?"bg-zinc-700 text-zinc-500 cursor-not-allowed":"bg-indigo-600 hover:bg-indigo-500 text-white")}>
                {loading
                  ?<span className="flex items-center justify-center gap-2">
                    <span className="w-4 h-4 border-2 border-zinc-500 border-t-indigo-400 rounded-full animate-spin"/>
                    {t.generating}
                  </span>
                  :"🎵 "+t.generateBtn}
              </button>
              {mcp&&!instrumental&&vocalType!=="No Vocals"&&!ownLyrics&&(
                <button onClick={sunoDraft} disabled={drafting||loading}
                  className={"w-full mt-2 py-2 rounded-lg font-semibold text-xs border transition-all "+
                    (drafting||loading?"bg-zinc-800 border-zinc-700 text-zinc-500 cursor-not-allowed":"bg-zinc-900 border-orange-600 text-orange-300 hover:bg-zinc-800")}>
                  {drafting
                    ?<span className="flex items-center justify-center gap-2">
                      <span className="w-3.5 h-3.5 border-2 border-zinc-600 border-t-orange-400 rounded-full animate-spin"/>
                      {isEn?"Suno is writing, about a minute...":"Suno schreibt, etwa eine Minute..."}
                    </span>
                    :(isEn?"🎧 Let Suno write the lyrics · 10 credits":"🎧 Suno den Text schreiben lassen · 10 Credits")}
                </button>
              )}
              {error&&<p className="text-xs text-red-400 bg-red-900 rounded p-2 mt-2">{error}</p>}
            </div>
          </div>
        )}

        {/* OUTPUT */}
        {(
          <div className={"h-full overflow-y-auto flex-col "+(panel==="output"?"flex":"hidden lg:flex")}>
            {!output&&!loading&&(
              <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <div className="w-16 h-16 rounded-2xl bg-zinc-800 flex items-center justify-center text-3xl mb-4">🎵</div>
                <h2 className="text-lg font-semibold text-zinc-300 mb-2">{t.readyTitle}</h2>
                <p className="text-sm text-zinc-500 max-w-sm">{t.readyDesc}</p>
              </div>
            )}
            {loading&&!output&&(
              <div className="flex-1 flex flex-col items-center justify-center gap-3">
                <div className="w-10 h-10 border-2 border-zinc-700 border-t-indigo-500 rounded-full animate-spin"/>
                <p className="text-sm text-zinc-400">{t.generating}</p>
              </div>
            )}
            {output&&(
              <div className="p-4">
                {loading&&(
                  <div className="mb-3 px-3 py-2 rounded-lg bg-indigo-950 border border-indigo-800 flex items-center gap-2">
                    <span className="w-3.5 h-3.5 border-2 border-zinc-600 border-t-indigo-400 rounded-full animate-spin shrink-0"/>
                    <p className="text-xs text-indigo-300">{t.generating}</p>
                  </div>
                )}
                {error&&<p className="text-xs text-red-400 bg-red-900 rounded p-2 mb-2">{error}</p>}
                {history.length>1&&(
                  <div className="mb-3">
                    <p className="text-[10px] font-semibold text-zinc-500 uppercase tracking-wider mb-1.5">
                      {isEn?"History":"Verlauf"} ({history.length})
                    </p>
                    <div className="flex gap-1.5 overflow-x-auto pb-1" style={{scrollbarWidth:"none", WebkitOverflowScrolling:"touch"}}>
                      {history.map(function(entry, i){
                        var isCurrent = currentEntryTs===entry.ts;
                        return (
                          <button key={entry.ts}
                            onClick={function(){setOutput(entry.output); setCurrentEntryTs(entry.ts); setActiveTab("lyrics");}}
                            className={"px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap shrink-0 border transition-all "+
                              (isCurrent?"bg-indigo-600 border-indigo-500 text-white":"bg-zinc-800 border-zinc-700 text-zinc-400 hover:border-indigo-500 hover:text-indigo-300")}>
                            {i===0?"🎵 ":""}{entry.title}
                          </button>
                        );
                      })}
                      <button onClick={function(){if(confirm(isEn?"Clear history?":"Verlauf löschen?")) setHistory([]);}}
                        title={isEn?"Clear history":"Verlauf löschen"}
                        className="px-2 py-1 rounded-full text-[11px] shrink-0 border border-zinc-700 text-zinc-600 hover:border-red-600 hover:text-red-400">
                        🗑
                      </button>
                    </div>
                  </div>
                )}
                {(function(){
                  var entry = history.find(function(e){return e.ts===currentEntryTs;});
                  if (!entry || !entry.settings) return null;
                  var s = entry.settings;
                  var items = [];
                  if (s.genres&&s.genres.length) items.push([isEn?"Genres":"Genres", s.genres.join(", ")]);
                  if (s.artists&&s.artists.length) items.push([isEn?"Artists":"Künstler", s.artists.join(", ")]);
                  if (s.moods&&s.moods.length) items.push([isEn?"Mood":"Mood", s.moods.join(", ")]);
                  if (s.energy&&s.energy!=="Medium") items.push([isEn?"Energy":"Energie", s.energy]);
                  if (s.tempoTerm) items.push([isEn?"Tempo":"Tempo", s.tempoTerm]);
                  if (s.bpmMin||s.bpmMax) items.push(["BPM", (s.bpmMin||"?")+"-"+(s.bpmMax||"?")]);
                  if (s.songKey) items.push([isEn?"Key":"Tonart", s.songKey]);
                  if (s.dynamics&&s.dynamics.length) items.push([isEn?"Dynamics":"Dynamik", s.dynamics.join(", ")]);
                  if (s.vocalType) items.push(["Vocals", s.vocalType]);
                  if (s.vocalTone) items.push([isEn?"Vocal tone":"Vocal-Ton", s.vocalTone]);
                  if (s.accent) items.push([isEn?"Accent":"Akzent", s.accent.split(",")[0]]);
                  if (s.prodFx&&s.prodFx.length) items.push([isEn?"Production":"Produktion", s.prodFx.join(", ")]);
                  if (s.era) items.push(["Era", s.era]);
                  if (s.lang&&s.lang!=="English") items.push([isEn?"Language":"Sprache", s.lang]);
                  if (s.structure&&s.structure.length) items.push([isEn?"Structure":"Struktur", s.structure.join(" → ")]);
                  if (s.lyricThemes&&s.lyricThemes.length) items.push([isEn?"Themes":"Themen", s.lyricThemes.join(", ")]);
                  if (s.lyricContent) items.push([isEn?"Content":"Inhalt", s.lyricContent]);
                  if (s.ownLyrics) items.push([isEn?"Own lyrics":"Eigene Lyrics", "✓ ("+s.ownLyrics.length+" "+(isEn?"chars":"Zeichen")+")"]);
                  if (s.titleSugg) items.push([isEn?"Title hint":"Titelvorgabe", s.titleSugg]);
                  if (s.description) items.push([isEn?"Notes":"Notizen", s.description]);
                  if (s.excludeStyle) items.push([isEn?"Exclude":"Ausschluss", s.excludeStyle]);
                  if (s.instrumental) items.push(["Instrumental", "✓"]);
                  if (s.voicesMode) items.push(["Voices Mode", "✓"]);
                  if (entry.output&&entry.output.sunoLyrics) items.push([isEn?"First draft":"Erster Entwurf", "🎧 Suno"]);
                  else if (s.modelMode) items.push([isEn?"Model":"Modell", claudeMode(s.modelMode).icon+" "+((entry.output&&entry.output.claudeModel)||(s.modelMode==="fast"?(isEn?"Fast":"Schnell"):"Premium"))]);
                  if (s.autoAdvanced) items.push([isEn?"Weirdness/Style":"Weirdness/Style", "AUTO"]);
                  else {
                    if (s.weirdness!==undefined) items.push(["Weirdness", s.weirdness+"%"]);
                    if (s.styleInf!==undefined) items.push(["Style Influence", s.styleInf+"%"]);
                  }
                  if (!items.length) return null;
                  return (
                    <div className="bg-zinc-900 border border-zinc-800 rounded-lg overflow-hidden mb-3">
                      <button onClick={function(){setShowEntrySettings(!showEntrySettings);}}
                        className="w-full px-3 py-2 flex items-center justify-between text-left hover:bg-zinc-800/50">
                        <span className="text-xs font-medium text-zinc-300">
                          📋 {isEn?"Settings used":"Verwendete Einstellungen"} <span className="text-zinc-500 ml-1">({items.length})</span>
                        </span>
                        <span className="text-zinc-600 text-[10px]">{showEntrySettings?"▼":"▶"}</span>
                      </button>
                      {showEntrySettings && (
                        <div className="px-3 pb-3 pt-1 border-t border-zinc-800 space-y-1">
                          {items.map(function(it){
                            return (
                              <div key={it[0]} className="flex gap-2 text-xs">
                                <span className="text-zinc-500 shrink-0" style={{minWidth:"7rem"}}>{it[0]}:</span>
                                <span className="text-zinc-300 break-words">{it[1]}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })()}
                <div className="flex gap-1 bg-zinc-900 rounded-lg p-1 mb-4">
                  {tabs.map(function(tab){
                    return (
                      <button key={tab.key}
                        onClick={function(){setActiveTab(tab.key);}}
                        className={"flex-1 py-1.5 rounded-md text-xs font-medium transition-all "+
                          (activeTab===tab.key?"bg-zinc-700 text-white":"text-zinc-500 hover:text-zinc-300")}>
                        {tab.icon} {tab.label}
                      </button>
                    );
                  })}
                </div>
                <SunoPanel mcp={mcp} output={output} entryTs={currentEntryTs} isEn={isEn}
                  voicesMode={voicesMode}
                  onTakes={function(ts, takes){ patchOutput(ts, function(){ return {sunoTakes: takes}; }); }}/>
                <div className="flex justify-end mb-2">
                  <CopyBtn
                    text={"# 1. LYRICS\n```\n"+output.lyrics+"\n```\n\n# 2. STYLE\n```\n"+output.style+"\n```\n\n# 3. EXCLUDE\n```\n"+(output.exclude||"")+"\n```\n\n# 4. SETTINGS\n```\n"+(output.advanced||"")+"\n```\n\n# 5. TITLE\n```\n"+output.title+"\n```"}
                    label={t.copyAll} doneLabel={t.copied}/>
                </div>
                {activeTab==="lyrics"&&(
                  <div>
                    {output.sunoLyrics&&(
                      <div className="mb-3 px-3 py-2 rounded-lg bg-zinc-900 border border-zinc-800 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] text-zinc-400 leading-snug">
                          {output.lyrics===output.sunoLyrics
                            ?(isEn?"🎧 Lyrics by Suno, still raw. “Optimize” lets Claude finish them: rhymes, sense, language, stage directions, style and Exclude.":"🎧 Text von Suno, noch roh. „Optimieren“ lässt Claude ihn fertig machen: Reime, Verständlichkeit, Sprache, Anweisungen, Style und Exclude.")
                            :(isEn?"✨ Suno's draft, finished by Claude.":"✨ Suno-Entwurf, von Claude fertig gemacht.")}
                        </p>
                        {output.lyrics!==output.sunoLyrics&&(
                          <button disabled={loadingLyrics||optimizingLyrics}
                            onClick={function(){ restoreSunoDraft(currentEntryTs); }}
                            className="text-[11px] text-orange-300 underline disabled:opacity-50">
                            {isEn?"Back to Suno's version":"Zurück zur Suno-Fassung"}
                          </button>
                        )}
                      </div>
                    )}
                    <ActionBar onRegen={regenLyrics} onOptimize={optimizeLyrics}
                      loadingRegen={loadingLyrics} loadingOptimize={optimizingLyrics} t={t}/>
                    <OutputSection title={t.lyricsTitle} subtitle={t.lyricsSubtitle}
                      icon="🎤" content={output.lyrics} t={t}/>
                    <div className="mt-2 flex justify-end items-center gap-2">
                      <span className={
                        output.lyrics.length>5000?"text-red-400 font-semibold text-xs":
                        output.lyrics.length>4500?"text-yellow-400 text-xs":"text-zinc-500 text-xs"}>
                        {output.lyrics.length} / 5000 {t.chars}
                      </span>
                      {output.lyrics.length>5000&&
                        <span className="text-xs text-red-400">{t.tooLong}</span>}
                    </div>
                  </div>
                )}
                {activeTab==="style"&&(
                  <div>
                    <ActionBar onRegen={regenStyle} onOptimize={optimizeStyle}
                      loadingRegen={loadingStyle} loadingOptimize={optimizingStyle} t={t}/>
                    <OutputSection title={t.styleTitle} subtitle={t.styleSubtitle}
                      icon="🎨" content={output.style} t={t}/>
                    <div className="mt-2 flex justify-end items-center gap-2">
                      <span className={
                        output.style.length>1000?"text-red-400 font-semibold text-xs":
                        output.style.length>850?"text-yellow-400 text-xs":"text-zinc-500 text-xs"}>
                        {output.style.length} / 1000 {t.chars}
                      </span>
                      {output.style.length>1000&&
                        <span className="text-xs text-red-400">{t.tooLong}</span>}
                    </div>
                    <div className="mt-4">
                      <OutputSection title={t.excludeTitle} subtitle={t.excludeSubtitle}
                        icon="🚫" content={output.exclude||""} t={t}/>
                      <div className="mt-2 flex justify-end items-center gap-2">
                        <span className={
                          (output.exclude||"").length>1000?"text-red-400 font-semibold text-xs":
                          (output.exclude||"").length>850?"text-yellow-400 text-xs":"text-zinc-500 text-xs"}>
                          {(output.exclude||"").length} / 1000 {t.chars}
                        </span>
                        {(output.exclude||"").length>1000&&
                          <span className="text-xs text-red-400">{t.tooLong}</span>}
                      </div>
                    </div>
                  </div>
                )}
                {activeTab==="meta"&&(
                  <div className="space-y-4">
                    <AdvancedDisplay content={output.advanced} t={t} isEn={isEn}/>
                    <OutputSection title={t.titleSectionTitle} subtitle={t.titleSectionSubtitle}
                      icon="✏️" content={output.title} t={t}/>
                    <div className="flex justify-end items-center gap-2">
                      <span className={
                        output.title.length>100?"text-red-400 font-semibold text-xs":
                        output.title.length>85?"text-yellow-400 text-xs":"text-zinc-500 text-xs"}>
                        {output.title.length} / 100 {t.chars}
                      </span>
                      {output.title.length>100&&
                        <span className="text-xs text-red-400">{t.tooLong}</span>}
                    </div>
                  </div>
                )}
                {activeTab==="all"&&(
                  <div className="space-y-4">
                    <OutputSection title={t.lyricsTitle} subtitle={t.lyricsSubtitle}
                      icon="🎤" content={output.lyrics} t={t}/>
                    <OutputSection title={t.styleTitle} subtitle={t.styleSubtitle}
                      icon="🎨" content={output.style} t={t}/>
                    <OutputSection title={t.excludeTitle} subtitle={t.excludeSubtitle}
                      icon="🚫" content={output.exclude||""} t={t}/>
                    <AdvancedDisplay content={output.advanced} t={t} isEn={isEn}/>
                    <OutputSection title={t.titleSectionTitle} subtitle={t.titleSectionSubtitle}
                      icon="✏️" content={output.title} t={t}/>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}