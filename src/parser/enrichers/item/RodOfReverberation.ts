import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityRoll, instantDuration, specialRange } from "../data/ActivityShapes";

/**
 * Rod of Reverberation (The Griffon's Saddlebag: Book Two): 3 charges, all back at dawn (DDB's). When
 * another creature hits you with a melee attack, your reaction and a charge raise your AC by 1d6 against
 * that attack (Reverberating Guard, a roll). If it then misses, the attacker makes a DC 15 Constitution
 * save: 1d10 lightning and 1d10 thunder and Disadvantage on its next attack roll before the end of its
 * next turn on a failure, half the damage and no Disadvantage on a success (Reverberation).
 */
export default class RodOfReverberation extends DDBEnricherData {

  static REVERBERATION = "Reverberation";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Reverberating Guard", {
        activationType: "reaction",
        condition: "While holding the rod, another creature hits you with a melee attack: add the roll to your AC against that attack. If it now misses, the attacker makes the Reverberation save",
        charges: "1",
        roll: activityRoll({ formula: "1d6", name: "AC Bonus" }),
      }),
      itemProperty(RodOfReverberation.REVERBERATION, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["con"], dc: "15" },
        damageParts: [
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["lightning"] }),
          DDBEnricherData.basicDamagePart({ number: 1, denomination: 10, types: ["thunder"] }),
        ],
        onSave: "half",
        activationType: "special",
        condition: "The attack misses you because of the Reverberating Guard",
        range: specialRange("The attacker"),
        data: { duration: instantDuration() },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Rod of Reverberation: Reeling",
        activityMatch: RodOfReverberation.REVERBERATION,
        changes: [DDBEnricherData.ChangeHelper.ruleDisadvantageChange("attack")],
        daeSpecialDurations: ["1Attack"],
        options: { transfer: false, expiry: "targetEnd", description: "Disadvantage on the next attack roll it makes before the end of its next turn (DAE's 1Attack ends it only with midi-qol: otherwise delete it after that attack)." },
      },
    ];
  }

}
