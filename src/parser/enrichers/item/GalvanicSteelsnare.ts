import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCheck, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Galvanic Steelsnare (The Griffon's Saddlebag: Book One): a magic Net with the Heavy property. Thrown
 * as a Net it makes a Dexterity save against 8 + your Dexterity modifier + Proficiency Bonus (Throw the
 * Net), Restrained on a failure, and a Restrained creature can make only one attack on its turn. While a
 * creature within 30 feet is Restrained by it, a Bonus Action and a command word shock it for 1d6
 * Lightning damage, 2d6 if it is made of metal or wears metal armor (Shock, Shock: Metal), once until
 * the start of your next turn (the item's one use, recovered at the start of your turn). The target or a creature within 5 feet frees it with a DC 15 Strength
 * (Athletics) check, Small or smaller with Disadvantage (Escape the Net).
 */
export default class GalvanicSteelsnare extends DDBEnricherData {

  static THROW = "Throw the Net";

  static SHOCK_CONDITION = "Speak the command word while a creature within 30 feet of you is Restrained by the Net. Once used, not again until the start of your next turn";

  // DDB's own Escape Check is rebuilt with its DC and skill
  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: GalvanicSteelsnare.THROW,
      activationType: "action",
      activationCondition: "Throw the net at a Large or smaller creature, in place of one of your attacks when you take the Attack action",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      overrideTarget: true,
      targetType: "creature",
      targetCount: "1",
      data: {
        range: { value: "15", units: "ft", special: "", override: true },
        save: { ability: ["dex"], dc: { calculation: "", formula: "8 + @abilities.dex.mod + @prof" } },
        damage: { onSave: "none", parts: [] },
        duration: { value: "", units: "spec", special: "Until freed", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const shock = (name: string, number: number, condition: string) => itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
      noConsumeTargets: false,
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        damage: { parts: [DDBEnricherData.basicDamagePart({ number, denomination: 6, type: "lightning" })] },
        duration: instantDuration(),
      } as Partial<I5eActivity>,
    }, {
      generateDamage: true,
      activationOverride: { type: "bonus", value: 1, condition },
      rangeOverride: { override: true, value: "30", units: "ft", special: "" },
      targetOverride: { override: true, affects: { type: "creature", count: "1", choice: false }, template: {} } as IDDBActivityBuild["targetOverride"],
    });
    return [
      shock("Shock", 1, GalvanicSteelsnare.SHOCK_CONDITION),
      shock("Shock: Metal", 2, `${GalvanicSteelsnare.SHOCK_CONDITION}. The target is made of metal or wears metal armor`),
      itemCheck("Escape the Net", {
        ability: "str",
        skill: "ath",
        dc: "15",
        condition: "The Restrained creature or a creature within 5 feet of it takes an action to free it. A Small or smaller creature has Disadvantage",
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [{
      name: "Galvanic Steelsnare: Restrained",
      activityMatch: GalvanicSteelsnare.THROW,
      statuses: ["Restrained"],
      // lasts until the creature is freed, never on another activity's timer
      options: { transfer: false, durationSeconds: null, expiry: null, description: "Restrained by the net: you can't make more than one attack on your turn. A DC 15 Strength (Athletics) check frees you." },
    }];
  }

  // the item's single use is the shock's once-per-turn limit, shared by both shock activities
  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "turnStart", type: "recoverAll" }]);
  }

}
