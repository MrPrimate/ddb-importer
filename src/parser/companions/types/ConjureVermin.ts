import logger from "../../../lib/Logger";
import DDBCompanionMixin from "../DDBCompanionMixin";
import { SUMMONS_ACTOR_STUB } from "./_data";

/**
 * Conjure Vermin (D&D Beyond Drops, December 2026): a Large swarm of spirit pests. Its only action is
 * the spell's Dexterity save, which a creature makes on entering its space or starting its turn
 * within 5 feet of it.
 */
export async function getConjureVermin({
  ddbParser, // this,
  document, // this.data,
  raw, // this.ddbDefinition.description,
  text, // this.data.system.description,
}: ICompanionData): Promise<ICompanionResult> {

  logger.verbose("getConjureVermin", {
    ddbParser,
    document,
    raw,
    text,
  });

  let stub: I5eMonsterData = foundry.utils.mergeObject(foundry.utils.deepClone(SUMMONS_ACTOR_STUB()), {
    "name": "Conjured Vermin",
    "prototypeToken": {
      name: "Conjured Vermin",
      width: 2,
      height: 2,
      disposition: 1,
      texture: {
        src: "systems/dnd5e/tokens/beast/SwarmRats.webp",
        scaleX: 1,
        scaleY: 1,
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
    img: "systems/dnd5e/tokens/beast/SwarmRats.webp",
  }) as I5eMonsterData;
  // "DC equals your spell save DC" is the wording the monster save parser turns into a spellcasting DC
  const swarmDamage = `<p><em><strong>Vermin Swarm.</strong></em> Dexterity Saving Throw: DC equals your spell save DC, one creature that enters the swarm's space or starts its turn within 5 feet of it. Failure: 16 (3d10) Piercing damage, and the target has the Poisoned condition until the start of its next turn. Success: Half damage.</p>`;
  const manager = new DDBCompanionMixin(swarmDamage, {}, { addMonsterEffects: true });
  manager.npc = stub;
  const features = await manager.getFeature(swarmDamage, "action");
  stub.items = features;
  stub = await DDBCompanionMixin.addEnrichedImageData(stub, ddbParser.is2014 ? "2014" : "2024");
  const enriched = foundry.utils.getProperty(document, "flags.monsterMunch.enrichedImages");

  const result: ICompanionResult = {
    ConjureVermin: {
      name: "Conjure Vermin",
      version: enriched ? "2" : "1",
      required: null,
      isJB2A: false,
      needsJB2A: false,
      needsJB2APatreon: false,
      folderName: "Conjure Vermin",
      data: stub,
    },
  };

  logger.verbose("Conjure Vermin result", result);
  return result;
}
