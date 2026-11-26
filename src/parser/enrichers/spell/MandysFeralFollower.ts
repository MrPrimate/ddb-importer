import DDBEnricherData from "../data/DDBEnricherData";
import { slotFreeActivity } from "./_SlotFreeActivity";

/**
 * The cast touches one Medium or smaller beast, plus one more per slot level above 4th. Transform
 * (slot-free) turns each into DDB's 2024 Commoner, linked from the monster compendium (and munched
 * into it if absent) by resolveTransformProfileUuids, keeping its own hit points; its hit point dice
 * and the Commoner's skill pick are set by hand. Temporary Hit Points (slot-free, after the
 * transformation) gives the 10 temporary hit points that end the spell when they are gone. The
 * duration (until the next midnight, or 24 hours) and reverting are handled from the sheet.
 */
export default class MandysFeralFollower extends DDBEnricherData {

  // DDB monster id, as a "Name#ddbId" profile name
  static COMMONER_2024 = "Commoner#5194951";

  static TOUCH: I5eActivityRange = { override: true, units: "touch", value: null };

  static TARGET: I5eActivityTarget = {
    override: true,
    affects: { count: "1", type: "creature", choice: false, special: "A beast you touched with the spell" },
    template: {},
  };

  override get activity(): IDDBActivityData {
    return {
      name: "Cast",
      data: {
        sort: 1,
        range: MandysFeralFollower.TOUCH,
        target: {
          override: true,
          affects: { count: "@item.level - 3", type: "creature", choice: false, special: "A Medium or smaller beast you touch, plus one per slot level above 4th" },
          template: {},
        },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      {
        init: {
          name: "Transform",
          type: DDBEnricherData.ACTIVITY_TYPES.TRANSFORM,
        },
        build: {
          noSpellslot: true,
          noConcentration: true,
        },
        overrides: {
          noConsumeTargets: true,
          removeSpellSlotConsume: true,
          name: "Transform",
          data: {
            sort: 2,
            range: MandysFeralFollower.TOUCH,
            target: MandysFeralFollower.TARGET,
            transform: {
              customize: true,
              mode: "",
              preset: "",
            },
            settings: {
              effects: ["origin", "otherOrigin", "spell"],
              keep: ["hp"],
              merge: [],
              other: [],
              spellLists: [],
              tempFormula: "",
              minimumAC: "",
              preset: "",
              transformTokens: true,
            },
            profiles: [
              {
                name: MandysFeralFollower.COMMONER_2024,
                cr: "",
                level: { min: null, max: null },
                sizes: [],
                types: [],
                movement: [],
              },
            ],
          },
        },
      },
      slotFreeActivity({
        name: "Temporary Hit Points",
        type: DDBEnricherData.ACTIVITY_TYPES.HEAL,
        activation: { type: "special", value: 1, condition: "After the beast transforms" },
        target: MandysFeralFollower.TARGET,
        build: {
          generateRange: true,
          rangeOverride: MandysFeralFollower.TOUCH,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ bonus: "10", type: "temphp", scalingMode: "none", scalingNumber: null }),
        },
        overrides: {
          data: {
            sort: 3,
            description: { chatFlavor: "The spell ends on this creature when it has no temporary hit points left." },
          },
        },
      }),
    ];
  }

}
