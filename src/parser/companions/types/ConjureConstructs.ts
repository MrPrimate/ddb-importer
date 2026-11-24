import logger from "../../../lib/Logger";
import DDBCompanionMixin from "../DDBCompanionMixin";
import { SUMMONS_ACTOR_STUB } from "./_data";

/**
 * The spell prints its first effect as "The target makes a Dexterity saving throw, taking 3d6
 * Force damage on a failed save or half as much damage on a successful one", which the monster
 * parser reads as a plain damage roll with no save. Rewritten in the summon stat block wording
 * ("Dexterity Saving Throw: DC equals your spell save DC"), it becomes a save at the summoner's DC
 * (the summon matches saves), and the summon's save damage bonus then adds the higher-level dice.
 */
export function clockworkForceAction(text: string): string {
  const name = text.match(/<strong>(?<name>[^<]+?)\.?<\/strong>/)?.groups?.name ?? "Clockwork Force";
  const damage = text.match(/(?<number>\d+)d(?<denomination>\d+) (?<type>\w+) damage/i)?.groups;
  if (!damage || !(/saving throw/i).test(text)) return `${text}</p>`;
  const ability = text.match(/makes an? (?<ability>\w+) saving throw/i)?.groups?.ability ?? "Dexterity";
  const average = Math.floor(Number(damage.number) * (Number(damage.denomination) + 1) / 2);
  return `<p><em><strong>${name}.</strong></em> ${ability} Saving Throw: DC equals your spell save DC, one creature or object within 5 feet. Failure: ${average} (${damage.number}d${damage.denomination}) ${damage.type} damage. Success: Half damage.</p>`;
}

export async function getConjureConstructs2024({
  ddbParser, // this,
  document, // this.data,
  raw, // this.ddbDefinition.description,
  text, // this.data.system.description,
}: ICompanionData): Promise<ICompanionResult> {

  logger.verbose("getConjureConstructs2024", {
    ddbParser,
    document,
    raw,
    text,
  });

  const result: ICompanionResult = {};

  let stub: I5eMonsterData = foundry.utils.mergeObject(foundry.utils.deepClone(SUMMONS_ACTOR_STUB()), {
    "name": `Conjured Construct`,
    "prototypeToken": {
      name: `Conjured Construct`,
      width: 2,
      height: 2,
      disposition: 1,
      alpha: 0.7,
      texture: {
        src: "icons/creatures/magical/construct-stone-earth-gray.webp",
        scaleX: 1,
        scaleY: 1,
        tint: "#528e6c",
      },
    },
    system: {
      traits: {
        size: "lg",
      },
      details: {
        type: {
          value: null,
          custom: "Summon",
        },
      },
    },
    img: "icons/creatures/magical/construct-stone-earth-gray.webp",
  }) as I5eMonsterData;

  const text1 = raw.split("effects:</p>\r\n").pop()?.split("</p>\r\n")[0] ?? "";
  const action1 = clockworkForceAction(text1);
  const text2 = raw.split("successful one.</p>\r\n").pop()?.split("</p>\r\n")[0] ?? "";
  const action2 = `${text2}</p>`;

  const manager = new DDBCompanionMixin(raw, {}, { addMonsterEffects: true });
  manager.npc = stub;
  const features1 = await manager.getFeature(action1, "action");
  const features2 = await manager.getFeature(action2, "action");
  // the ward's "gains Temporary Hit Points equal to 1d6 plus ..." builds a heal with no type,
  // which would restore Hit Points
  if ((/temporary hit points/i).test(text2)) {
    for (const feature of features2) {
      const activities = (feature.system as { activities?: Record<string, { type?: string; healing?: { types?: string[] } }> }).activities ?? {};
      for (const activity of Object.values(activities)) {
        if (activity.type === "heal" && activity.healing) activity.healing.types = ["temphp"];
      }
    }
  }

  stub.items = features1.concat(features2);
  stub = await DDBCompanionMixin.addEnrichedImageData(stub, ddbParser.is2014 ? "2014" : "2024");
  const enriched = foundry.utils.getProperty(document, "flags.monsterMunch.enrichedImages");

  result[`ConjureConstructs2024`] = {
    name: `Conjure Constructs`,
    // raised when the stat block changes, so a stored actor below it is rebuilt
    version: enriched ? "4" : "3",
    required: null,
    isJB2A: false,
    needsJB2A: false,
    needsJB2APatreon: false,
    folderName: `Conjure Constructs (2024)`,
    data: stub,
  };


  logger.verbose("Conjure Constructs result", result);
  return result;
}
