import { DICTIONARY } from "../../../config/_module";
import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";

/**
 * Blessed Reliquary (Grim Hollow Campaign Guide): Advantage on saving throws caused by Undead (AC5e
 * reads the creature behind the save; without it a disabled effect to enable). Each Channel
 * Divinity feature can be used one additional time, approximated as one use of a cleric's or
 * paladin's pool back once per Long Rest (an effect can't raise that feature's pool). Once per
 * Long Rest, the targets of your Turn Undead have Disadvantage on their saves: a use to spend, the
 * Disadvantage given by hand.
 */
export default class BlessedReliquary extends DDBEnricherData {

  static UNDEAD = "Blessed Reliquary: Undead";

  /** One more use of a class's Channel Divinity pool, shown only to that class at the level it gains it. */
  static extraChannel(name: string, classIdentifier: string, level: number): IDDBAdditionalActivity {
    return itemActivity(name, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
      addActivityConsume: true,
      noConsumeTargets: false,
      additionalConsumptionTargets: [{ type: "itemUses", target: `feat:channel-divinity-${classIdentifier}`, value: "-1", scaling: { mode: "", formula: "" } }],
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] },
        duration: { value: "", units: "inst", special: "", override: true },
        visibility: { identifier: classIdentifier, level: { min: level, max: null } },
      },
    }, {
      activationOverride: { type: "special", value: null, condition: "Use your Channel Divinity one additional time: regain one use (an approximation of one more use in the pool)" },
    });
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Turn Undead: Disadvantage",
      activationType: "special",
      activationCondition: "When you use Turn Undead, you may choose for the targets to have Disadvantage on their saving throws (roll them with Disadvantage by hand)",
      overrideActivation: true,
      addActivityConsume: true,
      targetSelf: true,
      rangeSelf: true,
      noTemplate: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "lr", type: "recoverAll", formula: "" }] },
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      BlessedReliquary.extraChannel("Extra Channel Divinity (Cleric)", "cleric", 2),
      BlessedReliquary.extraChannel("Extra Channel Divinity (Paladin)", "paladin", 3),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, replaceActivityUses: true };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Advantage on saving throws caused by Undead creatures.";
    return [
      {
        name: BlessedReliquary.UNDEAD,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("opponentActor.creatureType.includes('undead')", 20, "flags.automated-conditions-5e.save.advantage"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: BlessedReliquary.UNDEAD,
        ac5eNever: true,
        changes: DICTIONARY.actor.abilities.map((ability) => helper.abilitySaveRollModeChange(ability.value, helper.ADVANTAGE)),
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a qualifying save.` },
      },
    ];
  }

}
