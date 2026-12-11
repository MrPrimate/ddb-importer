import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity, itemCast, itemFeature, setItemCastCharges, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { activityRange, durationPatch, feetRange, instantDuration, specialActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Ulmyr's Eye (Grim Hollow Campaign Guide), by tier of attunement. Aspirant: Guidance at will; 12
 * charges (2d4 + 4 at dawn, DDB's) casting Augury (2), Clairvoyance (3), Detect Thoughts (2),
 * Divination (4) or Scrying (5) at DC 18; the curse gives Disadvantage on Wisdom (Perception) and
 * Intelligence (Investigation) checks. Adept: a Reaction gives a creature within 60 feet Advantage
 * or Disadvantage on a D20 Test it rerolls (Proficiency Bonus times per Long Rest); charges equal to
 * a prepared spell's level cast it without a slot; the curse's DC 14 Wisdom save after a Long Rest
 * leaves you only a Short Rest's benefits on a failure. Master: Foresight lasting 1 hour once per
 * Long Rest; the curse casts Phantasmal Killer on you (DC 14) when you roll Initiative.
 */
export default class UlmyrsEye extends DDBEnricherData {

  static CHARGED_SPELLS: Record<string, number> = {
    "Augury": 2,
    "Clairvoyance": 3,
    "Detect Thoughts": 2,
    "Divination": 4,
    "Scrying": 5,
  };

  override get activity(): IDDBActivityData {
    return {
      name: "Restless Dreams",
      activationType: "special",
      activationCondition: "Adept tier curse: when you finish a Long Rest; on a failure you gain only the benefits of a Short Rest instead",
      overrideActivation: true,
      noConsumeTargets: true,
      targetSelf: true,
      rangeSelf: true,
      overrideTarget: true,
      overrideRange: true,
      noTemplate: true,
      noeffect: true,
      data: { duration: instantDuration() },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Twist Fate", {
        activationType: "reaction",
        condition: "Adept tier, while holding the orb: a creature you can see within 60 feet makes a D20 Test; it rerolls with Advantage or Disadvantage (your choice) and uses the new result",
        period: "lr",
        periodUses: "@prof",
        range: feetRange("60"),
        targetCreature: true,
      }),
      itemActivity("Cast a Prepared Spell", DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        addItemConsume: true,
        itemConsumeValue: "1",
        noConsumeTargets: false,
        addScalingMode: "amount",
        addScalingFormula: "1",
        addConsumptionScalingMax: "9",
        data: { duration: instantDuration() },
      }, {
        activationOverride: specialActivation("Adept tier, while holding the orb: expend charges equal to the level of one of your prepared spells to cast it without expending a spell slot"),
      }),
      itemCast("Phantasmal Killer", { dc: 14 }),
    ];
  }

  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Aspirant",
      changes: [helper.disadvantageSkillChange("prc"), helper.disadvantageSkillChange("inv")],
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Aspirant tier curse: Disadvantage on Wisdom (Perception) and Intelligence (Investigation) checks.",
      },
    }];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    setItemCastCharges(data, Object.entries(UlmyrsEye.CHARGED_SPELLS).map(([spell, charges]) => ({ spell, charges, dc: 18 })));
    setItemCastUses(data, { unlimited: ["Guidance", "Phantasmal Killer"], limited: ["Foresight"], period: "lr" });
    setItemCastDetails(data, {
      "Foresight": {
        duration: durationPatch({ units: "hour", value: "1", special: "", concentration: false }),
        ignoreProperties: ["material"],
      },
      "Phantasmal Killer": {
        activation: specialActivation("Master tier curse: when you roll Initiative (or in moments of extreme distress, at the GM's discretion), the orb casts it on you"),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", width: "", height: "", units: "ft" }),
        }) as Omit<I5eActivityTarget, "override">,
      },
    });
  }

}
