import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemFeature } from "./_ItemActivities";
import { damagePatch } from "../data/ActivityShapes";

/**
 * Rope Caster (The Griffon's Saddlebag: Book Two): a hand crossbow loaded only with rope (Load Rope, a
 * bonus action). Its attack fires the rope at a willing creature or an unattended object in range and
 * deals no damage (Fire Rope, DDB's attack): a hit ties the rope around an object, or around a willing
 * creature's chest or waist as a harness without restraining it; on an unwilling creature it falls
 * away. A creature frees a bound object within its reach with an action and a DC 10 Strength or
 * Dexterity check (Escape Check, rebuilt from DDB's). It loses the hand crossbow's Ammunition property.
 */
export default class RopeCaster extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Fire Rope",
      activationCondition: "A ranged attack with a loaded rope against a willing creature or an object that isn't worn or carried: a hit binds it with the rope (a harness on a willing creature, without restraining it). It deals no damage",
      noeffect: true,
      data: {
        damage: damagePatch({ includeBase: false, parts: [] }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        const system = enricher.data.system as { properties?: string[] };
        // it fires rope, never bolts: no ammunition for dnd5e to pick and spend
        if (system.properties) system.properties = system.properties.filter((property) => property !== "amm");
      },
    };
  }

  get escapeCheck(): IDDBAdditionalActivity {
    const check = itemCheck("Escape Check", {
      ability: "str",
      dc: "10",
      condition: "A creature frees an object bound by the rope within its reach: Strength or Dexterity, the creature's choice (switch the ability)",
    });
    // otherwise it takes the crossbow's range
    foundry.utils.setProperty(check, "overrides.data.range", { override: true, value: null, units: "spec", special: "An object bound by the rope within the creature's reach" });
    return check;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Load Rope", {
        activationType: "bonus",
        condition: "Load a length of rope into the crossbow: its strands latch onto the limbs and pull the mechanism taut",
      }),
      this.escapeCheck,
    ];
  }

}
