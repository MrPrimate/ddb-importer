import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemProperty } from "./_ItemActivities";
import { activityRange, damagePatch, feetRange, instantDuration } from "../data/ActivityShapes";

/**
 * Sundersludge Net (The Griffon's Saddlebag: Book One): a gray ooze net thrown as a Net (Throw the Net,
 * the 2024 Net's Dexterity save against 8 + Dexterity modifier + Proficiency Bonus, Restrained on a
 * failure). A creature takes 1d6 Acid when Restrained by it and at the end of each of its turns while it
 * stays so (Corroding Grip, DDB's damage given one part and one creature); nonmagical metal armor
 * corroding is description only. Anyone else touching it takes 1d6 Acid (Touch the Net). Escaping takes a
 * DC 13 Strength (Athletics) check (Escape Check, rebuilt: DDB's parsed check goes with the enricher's
 * own activities). No Acid damage while no one is attuned to it, and none to you while you are.
 */
export default class SundersludgeNet extends DDBEnricherData {

  static THROW = "Throw the Net";

  static ACID = DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["acid"] });

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Corroding Grip",
      activationType: "special",
      activationCondition: "A creature gains the Restrained condition from the net, and at the end of each of its turns until that ends. Armor penalties from corrosion are tracked by hand",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      overrideTarget: true,
      data: {
        range: activityRange({ units: "spec", value: "", special: "The Restrained creature" }),
        duration: instantDuration(),
        damage: damagePatch({ parts: [SundersludgeNet.ACID] }),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const activities = [
      itemProperty(SundersludgeNet.THROW, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationType: "action",
        condition: "Throw the net as the Net weapon at a Large or smaller creature. On a failure, apply Restrained, and use Corroding Grip while a creature is attuned to the net",
        save: { ability: ["dex"], calculation: "dex", dc: "" },
        range: feetRange("15"),
        data: { duration: instantDuration() },
      }),
      itemCheck("Escape Check", {
        ability: "str",
        skill: "ath",
        dc: "13",
        condition: "The Restrained creature, or a creature within 5 feet of it, tries to free it: success frees the Restrained creature",
      }),
      itemProperty("Touch the Net", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        condition: "A creature other than you touches the net",
        damageParts: [SundersludgeNet.ACID],
        range: activityRange({ units: "touch", value: "" }),
        noeffect: true,
        data: { duration: instantDuration() },
      }),
    ];
    // only the acid needs attunement: throwing the net and escaping it work on any net
    for (const activity of activities.slice(0, 2)) {
      foundry.utils.setProperty(activity, "overrides.requireMagic", false);
    }
    return activities;
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Sundersludge Net: Restrained",
      activityMatch: SundersludgeNet.THROW,
      statuses: ["Restrained"],
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "Restrained by the net, taking 1d6 Acid damage at the end of each turn while a creature is attuned to it. Escaping takes a DC 13 Strength (Athletics) check, made by you or a creature within 5 feet as an action.",
      },
    }];
  }

}
