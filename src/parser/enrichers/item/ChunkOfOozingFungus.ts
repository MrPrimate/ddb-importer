import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityTemplate, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Chunk of Oozing Fungus (The Crooked Moon Part One). DDB parses Regrow as a second spore cloud,
 * with its area and Poisoned effect, so both properties are built here.
 *
 * - Spore Cloud: thrown up to 30 feet, a 30-foot Sphere DC 14 Constitution save for 3d8 Poison
 *   (half on a success), Poisoned until the start of your next turn; failing by 5 or more also
 *   Incapacitates, from an activity of its own (linked to the save, midi-qol would give it to every
 *   Poisoned creature). The fungus is destroyed.
 * - Regrow: a Bonus Action and a DC 10 Constitution save, the Hit Point maximum dropping by 5 on a
 *   failure (dnd5e's "maximum" damage, which lowers the temporary maximum).
 * - Fungal Curse is DDB's -1 to Constitution saving throws; its rise after each Regrow save is made
 *   by hand.
 */
export default class ChunkOfOozingFungus extends DDBEnricherData {

  static SPORES = "Spore Cloud";

  static INCAPACITATED = "Spore Cloud: Failed by 5 or More";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      itemProperty(ChunkOfOozingFungus.SPORES, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        save: { ability: ["con"], dc: "14" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 8, types: ["poison"] })],
        onSave: "half",
        condition: "Throw the fungus up to 30 feet; it is destroyed. Each creature other than you in the area",
        template: activityTemplate({ type: "sphere", size: "30" }),
        range: feetRange("30"),
        data: instant,
      }),
      itemFeature(ChunkOfOozingFungus.INCAPACITATED, {
        condition: "A creature that failed the Spore Cloud save by 5 or more",
        targetCreature: true,
        rangeSpecial: "Creatures in the spore cloud",
        effects: true,
      }),
      itemProperty("Regrow", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "bonus",
        save: { ability: ["con"], dc: "10" },
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "5", types: ["maximum"] })],
        condition: "Grow another Chunk of Oozing Fungus by coughing spores into your hand. Fungal Curse's penalty then increases by 1",
        selfTarget: true,
        noeffect: true,
        data: instant,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Spore Cloud: Poisoned",
        activityMatch: ChunkOfOozingFungus.SPORES,
        statuses: ["Poisoned"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "sourceStart",
          description: "Poisoned until the start of the thrower's next turn.",
        },
      },
      {
        name: "Spore Cloud: Incapacitated",
        activityMatch: ChunkOfOozingFungus.INCAPACITATED,
        statuses: ["Incapacitated"],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: "sourceStart",
          description: "Failed the save by 5 or more: also Incapacitated until the start of the thrower's next turn.",
        },
      },
    ];
  }

}
