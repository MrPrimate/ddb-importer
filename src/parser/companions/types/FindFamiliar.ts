import { CompendiumHelper } from "../../../lib/_module";

import logger from "../../../lib/Logger";
import DDBMonsterFactory from "../../DDBMonsterFactory";
import { activitySummon, summonBonusesPatch, summonMatchPatch } from "../../enrichers/data/ActivityShapes";

const animals2014 = [
  {
    name: "Bat",
    id: 16802,
  },
  {
    name: "Cat",
    id: 16820,
  },
  {
    name: "Crab",
    id: 16833,
  },
  {
    name: "Quipper",
    id: 16989,
  },
  {
    name: "Frog",
    id: 16866,
  },
  {
    name: "Hawk",
    id: 16920,
  },
  {
    name: "Lizard",
    id: 16945,
  },
  {
    name: "Octopus",
    id: 16968,
  },
  {
    name: "Owl",
    id: 16974,
  },
  {
    name: "Poisonous Snake",
    id: 16982,
  },
  {
    name: "Rat",
    id: 16991,
  },
  {
    name: "Raven",
    id: 16992,
  },
  {
    name: "Sea Horse",
    id: 17009,
  },
  {
    name: "Spider",
    id: 17018,
  },
  {
    name: "Weasel",
    id: 17052,
  },
];

const pactFamiliars2014 = [
  {
    name: "Imp",
    id: 16933,
  },
  {
    name: "Pseudodragon",
    id: 16986,
  },
  {
    name: "Quasit",
    id: 16988,
  },
  {
    name: "Sprite",
    id: 17020,
  },
];

const pactFamiliars2024 = [
  {
    name: "Imp",
    id: 4775825,
  },
  {
    name: "Pseudodragon",
    id: 4775834,
  },
  {
    name: "Quasit",
    id: 4775835,
  },
  {
    name: "Skeleton",
    id: 4775841,
  },
  {
    name: "Slaad Tadpole",
    id: 4775842,
  },
  {
    name: "Sphinx of Wonder",
    id: 4775843,
  },
  {
    name: "Sprite",
    id: 4775845,
  },
  {
    name: "Venomous Snake",
    id: 4775847,
  },
];

const animals2024 = [
  {
    name: "Bat",
    id: 4775803,
  },
  {
    name: "Cat",
    id: 4775808,
  },
  {
    name: "Crab",
    id: 4775810,
  },
  {
    name: "Frog",
    id: 4775816,
  },
  {
    name: "Hawk",
    id: 4775824,
  },
  {
    name: "Lizard",
    id: 4775827,
  },
  {
    name: "Octopus",
    id: 4775830,
  },
  {
    name: "Owl",
    id: 4775831,
  },
  {
    name: "Rat",
    id: 4775836,
  },
  {
    name: "Raven",
    id: 4775837,
  },
  {
    name: "Spider",
    id: 4775844,
  },
  {
    name: "Weasel",
    id: 4775849,
  },
];

// the Necromancer's special familiar forms (Necromancy Spellbook, AU 2024)
const undeadFamiliars2024 = [
  {
    name: "Skeleton",
    id: 4775841,
  },
  {
    name: "Zombie",
    id: 4775851,
  },
];

// Circle of Vermin (D&D Beyond Drops, December 2026): the special forms Vermin Companions offers
// when Wild Companion casts Find Familiar
const swarmFamiliars2024 = [
  {
    name: "Swarm of Bats",
    id: 5195222,
  },
  {
    name: "Swarm of Piranhas",
    id: 5195227,
  },
  {
    name: "Swarm of Rats",
    id: 5195228,
  },
];

// Strixhaven Mascot's forms, one per Strixhaven college; each keeps its own creature type
const strixhavenMascots2014 = [
  {
    name: "Art Elemental Mascot",
    id: 2160297,
  },
  {
    name: "Fractal Mascot",
    id: 2160304,
  },
  {
    name: "Inkling Mascot",
    id: 2160307,
  },
  {
    name: "Pest Mascot",
    id: 2160317,
  },
  {
    name: "Spirit Statue Mascot",
    id: 2160334,
  },
];

/** Activity name the Find Familiar spell enricher gives the spell Strixhaven Mascot grants. */
const MASCOT_FORMS_ACTIVITY = "Find Familiar (Strixhaven Mascot)";

/** Activity name NecromancySpellbook gives its Skeleton or Zombie summon. */
const UNDEAD_FORMS_ACTIVITY = "Cast Find Familiar (Skeleton or Zombie)";

/** Activity names VerminCompanions gives its swarm familiar summons. */
export const SWARM_FORMS_ACTIVITIES = ["Swarm Familiar (Wild Shape)", "Swarm Familiar (Spell Slot)"];

export async function getFindFamiliarActivityData(activity: I5eActivity, options: any): Promise<IFindFamiliarActivityData> {
  const is2014 = options.is2014;
  const rules = is2014 ? "2014" : "2024";

  const monsterFactory = new DDBMonsterFactory({
    forceUpdate: false,
    bookLore: false,
  });
  const baseMap = is2014 ? animals2014 : animals2024;
  const packMap = is2014 ? pactFamiliars2014 : pactFamiliars2024;

  const isPactActivity = activity.name === "Find Familiar (Expanded Options)";
  const isUndeadFormsActivity = !is2014 && activity.name === UNDEAD_FORMS_ACTIVITY;
  const isMascotActivity = activity.name === MASCOT_FORMS_ACTIVITY;
  const isSwarmActivity = !is2014 && SWARM_FORMS_ACTIVITIES.includes(activity.name ?? "");
  const isPactSpell = foundry.utils.getProperty(options.originDocument, "flags.ddbimporter.dndbeyond.lookupName") === "Pact of the Chain";
  const originalName = foundry.utils.getProperty(options.originDocument, "flags.ddbimporter.originalName") as string | undefined;
  const isPactFeature = originalName?.includes("Pact of the Chain") ?? false;
  // the Necromancer's Undead Familiar lets a normal form take the Undead creature type
  const isNecromancySpellbook = originalName === "Necromancy Spellbook";

  const mapInUse = isMascotActivity
    ? strixhavenMascots2014
    : isSwarmActivity
      ? swarmFamiliars2024
      : isUndeadFormsActivity
        ? undeadFamiliars2024
        : isPactActivity && (isPactSpell || isPactFeature) ? packMap : baseMap;
  // named forms are listed as profiles; the 2024 normal forms are any CR 0 Beast
  const listsNamedForms = is2014 || isPactActivity || isUndeadFormsActivity || isMascotActivity || isSwarmActivity;

  if (game.user.isGM) await monsterFactory.processIntoCompendium(mapInUse.map((i) => i.id));

  const ddbCompendium = CompendiumHelper.getCompendiumType("monster", false);
  const indexOptions = { fields: ["name", "system.source.rules"] }; // as CompendiumCollection.GetIndexOptions<"Actor">;
  await ddbCompendium?.getIndex(indexOptions);

  const profiles = [];

  for (const familiar of mapInUse) {
    // the mascots have one printing, which a 2024 character's grant still summons
    const i = ddbCompendium?.index.find((i) => i.name === familiar.name
      && (isMascotActivity || foundry.utils.getProperty(i, "system.source.rules") === rules));
    if (i) {
      profiles.push({
        name: familiar.name,
        uuid: i.uuid,
      });
    }
  }

  const profilesChoice = listsNamedForms
    ? profiles
    : [
      {
        count: "1",
        cr: "0",
        name: "CR 0 Beast",
        types: ["beast"],
      },
    ];

  // console.warn("data", {
  //   baseMap,
  //   packMap,
  //   isPactSpell,
  //   isPactFeature,
  //   isPactActivity,
  //   profiles,
  //   profilesChoice,
  //   mapInUse,
  //   options,
  //   activity,
  // });

  const activityData: IFindFamiliarActivityData = {
    // Skeleton and Zombie keep their own Undead type
    creatureTypes: isUndeadFormsActivity || isMascotActivity
      ? []
      : isNecromancySpellbook
        ? ["celestial", "fey", "fiend", "undead"]
        : ["celestial", "fey", "fiend"],
    profiles: profilesChoice,
    creatureSizes: [],
    // patches: this is merged over the activity (DDBCompanionFactory.addCRSummoning)
    match: summonMatchPatch({ attacks: false, proficiency: false, saves: false }),
    summon: activitySummon({ mode: listsNamedForms ? "" : "cr" }),
    bonuses: summonBonusesPatch({ ac: "", hp: "", attackDamage: "", saveDamage: "", healing: "" }),
  };

  logger.verbose("Final find familiar Activity Data", activityData);

  return activityData;
}
