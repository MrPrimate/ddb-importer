import DDBEnricherData from "../data/DDBEnricherData";
import { itemUses } from "./_ItemActivities";
import { feetRange } from "../data/ActivityShapes";

/**
 * Bane Shield (The Griffon's Saddlebag: Book Two): 3 charges, regaining 1d3 at dawn. When a creature
 * within 5 feet damages you, your reaction and a charge curse it: its next ability check or attack
 * roll before the end of its next turn subtracts 1d4. The curse is an effect for the target, which
 * AC5e removes after that roll (without AC5e, by hand).
 */
export default class BaneShield extends DDBEnricherData {

  static CURSE = "Curse";

  override get activity(): IDDBActivityData {
    return {
      name: BaneShield.CURSE,
      activationCondition: "When you take damage from a creature within 5 feet of you while holding the shield",
      overrideActivation: true,
      addItemConsume: true,
      noTemplate: true,
      data: {
        range: feetRange("5"),
        target: {
          override: true,
          affects: { count: "1", type: "creature", choice: false, special: "" },
          template: { count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" },
        },
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const options = {
      transfer: false,
      durationSeconds: 12,
      expiry: "targetEnd" as const,
    };
    return [
      {
        // AC5e removes the whole effect after the first penalised roll, check or attack
        name: "Bane Shield: Cursed",
        activityMatch: BaneShield.CURSE,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("bonus=-1d4; usesCount=1", 20, "flags.automated-conditions-5e.attack.bonus"),
          helper.ac5eChange("bonus=-1d4; usesCount=1", 20, "flags.automated-conditions-5e.check.bonus"),
        ],
        options: { ...options, description: "Subtract 1d4 from the next ability check or attack roll you make before the end of your next turn." },
      },
      {
        name: "Bane Shield: Cursed",
        activityMatch: BaneShield.CURSE,
        ac5eNever: true,
        changes: [
          ...["mwak", "rwak", "msak", "rsak"].map((attack) => helper.signedAddChange("-1d4", 20, `system.rolls.attack.${attack}.bonus`)),
          helper.signedAddChange("-1d4", 20, "system.rolls.ability.check.bonus"),
        ],
        options: { ...options, description: "Subtract 1d4 from the next ability check or attack roll you make before the end of your next turn; remove this effect after that roll." },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "3", [{ period: "dawn", type: "formula", formula: "1d3" }]);
  }

}
