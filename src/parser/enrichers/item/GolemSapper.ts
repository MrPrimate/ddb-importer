import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";

/**
 * Golem Sapper (The Griffon's Saddlebag: Book Two): an action places it on a construct within reach,
 * which makes a Constitution save or takes 2d10 necrotic damage and is stunned until the start of
 * your next turn, when it repeats the save. Each save after the first lowers the DC by 2 (to a
 * minimum of 10), and the DC stays lowered, rising by 2 for every 24 hours the sapper isn't used (up
 * to 18). The item's 4 uses count those steps: placing it rolls against 18 - 2 per spent use, each
 * repeated save spends one and rolls 2 lower (dnd5e builds the card before spending), and one comes
 * back each day (a daily recovery). Once all 4 are spent (the DC stays 10), skip the consumption in
 * the dialog. On a
 * success the device falls off and can't be used again for 1 hour (by hand).
 */
export default class GolemSapper extends DDBEnricherData {

  static PLACE = "Place the Sapper";
  static REPEAT = "Repeat Save";

  get saveData(): IDDBActivityData {
    return {
      noTemplate: true,
      targetType: "creature",
      targetCount: "1",
      data: {
        damage: { onSave: "none", parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["necrotic"] })] },
        duration: { value: "", units: "spec", special: "Until the start of your next turn", override: true },
      },
    };
  }

  override get activity(): IDDBActivityData {
    const base = this.saveData;
    return {
      ...base,
      name: GolemSapper.PLACE,
      activationType: "action",
      activationCondition: "Place the device on a construct within your reach",
      overrideActivation: true,
      noConsumeTargets: true,
      data: {
        ...base.data,
        save: { ability: ["con"], dc: { calculation: "", formula: "max(10, 18 - (2 * @item.uses.spent))" } },
        range: { value: null, units: "touch", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(GolemSapper.REPEAT, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], formula: "max(10, 16 - (2 * @item.uses.spent))" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["necrotic"] })],
        condition: "At the start of your turn, the stunned construct repeats the save, its DC 2 lower (minimum 10). On a success the device falls off and can't be used again for 1 hour. Once all 4 uses are spent, skip the use in the dialog",
        range: { value: null, units: "spec", special: "The construct wearing the sapper" },
        charges: "1",
        data: { duration: { value: "", units: "spec", special: "Until the start of your next turn", override: true } },
      }),
    ];
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Golem Sapper: Stunned",
        activitiesMatch: [GolemSapper.PLACE, GolemSapper.REPEAT],
        statuses: ["Stunned"],
        options: {
          transfer: false,
          durationSeconds: 6,
          expiry: "sourceStart",
          description: "Stunned by the Golem Sapper until the start of its user's next turn, when it repeats the saving throw.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "4", [{ period: "day", type: "formula", formula: "1" }]);
  }

}
