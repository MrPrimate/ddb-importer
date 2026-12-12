import DDBEnricherData from "../data/DDBEnricherData";
import { consumableStub, shippedItemSpellNames, usedUpItemUses } from "./_ItemActivities";
import { activityRoll, activitySave, castSpellPatch, consumptionPatch, damagePatch, itemUsesTarget, rangePatch, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Necklace of Fireballs: a thrown bead detonates as a level 3 Fireball with a fixed save DC 15, and
 * more beads thrown at once raise it. Where DDB's item spells include Fireball (the 2024 item), that
 * cast takes the DC, the 60 ft throw and one bead per extra level; its own roll is the bead count.
 * A record without that cast has its Dexterity save as its own activity instead. The beads are the
 * uses (1d6 + 3, taken at their most: 9) of a consumable, gone with the last bead.
 */
export default class NecklaceOfFireballs extends DDBEnricherData {

  override get documentStub(): IDDBDocumentStub {
    return consumableStub();
  }

  get #castsFireball(): boolean {
    return shippedItemSpellNames(this).includes("Fireball");
  }

  override get type(): IDDBActivityType | null {
    return this.#castsFireball ? DDBEnricherData.ACTIVITY_TYPES.UTILITY : DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    if (this.#castsFireball) {
      return {
        name: "Determine Number of Beads",
        noConsumeTargets: true,
        noTemplate: true,
        activationType: "special",
        data: {
          roll: activityRoll({ formula: "1d6 + 3", name: "Beads" }),
        },
      };
    }
    return {
      name: "Throw Bead",
      activationType: "action",
      addItemConsume: true,
      data: {
        range: rangePatch({ units: "ft", value: "60" }),
        save: activitySave({ ability: ["dex"], dc: "15" }),
        damage: damagePatch({
          onSave: "half",
          parts: [DDBEnricherData.basicDamagePart({ number: 8, denomination: 6, types: ["fire"] })],
        }),
        target: targetPatch({
          type: "creature",
          template: templatePatch({ count: "1", type: "sphere", size: "20", units: "ft" }),
        }),
      },
    };
  }

  override get override(): IDDBOverrideData {
    return usedUpItemUses(this, "9");
  }

  override async customFunction({ name, activity }: ICustomFunctionOptions) {
    if (name !== "Fireball" || !activity) return;
    const update = {
      name: "Throw Bead",
      range: rangePatch({ units: "ft", value: "60", override: true }),
      spell: castSpellPatch({ level: 3, challengeSave: "15", challengeOverride: true }),
      // "increase the damage of the Fireball by 1d6 for each bead after the first (maximum 12d6)"
      consumption: consumptionPatch({
        targets: [itemUsesTarget("1", "", { scalingMode: "amount" })],
        scaling: "min(5, @item.uses.value)",
      }),
    } as Partial<I5eCastActivity>;
    activity.data = foundry.utils.mergeObject(activity.data as I5eCastActivity, update) as I5eCastActivity;
  }

}
