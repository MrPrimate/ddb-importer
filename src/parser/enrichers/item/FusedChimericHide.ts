import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { activityDuration, instantDuration, limitedUses, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Fused Chimeric Hide (The Griffon's Saddlebag: Book Two): +1 AC (DDB's). When you enter a rage or use
 * Wild Shape to become a beast, you can take on one aspect for 1 minute, each once per dawn:
 * - Dragon: 20 temporary hit points and fire resistance.
 * - Goat: horns; moving at least 20 feet straight toward a target no more than one size larger and
 *   then hitting it with a melee weapon attack forces a DC 15 Strength save or Prone (DDB's parsed
 *   save, made the charge).
 * - Lion: Advantage on melee attack rolls against a creature with one of your allies within 5 feet of
 *   it who isn't incapacitated (AC5e checks the ally; by hand without AC5e).
 */
export default class FusedChimericHide extends DDBEnricherData {

  static DRAGON = "Aspect of the Dragon";
  static GOAT = "Aspect of the Goat";
  static LION = "Aspect of the Lion";
  static CHARGE = "Goat Charge";
  static TRIGGER = "When you enter a rage or use Wild Shape to transform into a beast, choose one aspect";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get clearAutoStatusEffect(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: FusedChimericHide.CHARGE,
      activationType: "special",
      activationCondition: "While the Aspect of the Goat lasts: you move at least 20 feet straight toward a target no more than one size larger than you and immediately make a melee weapon attack against it",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      data: {
        range: specialRange("The creature you charged"),
        target: targetPatch({
          type: "creature",
          count: "1",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const minute = activityDuration({ value: "1", units: "minute" });
    const dragon = itemProperty(FusedChimericHide.DRAGON, DDBEnricherData.ACTIVITY_TYPES.HEAL, {
      condition: `${FusedChimericHide.TRIGGER}: platelike scales`,
      selfTarget: true,
      uses: limitedUses({ max: "1", period: "dawn" }),
      data: { duration: activityDuration({ units: "minute", value: "1" }) },
    });
    return [
      {
        ...dragon,
        build: {
          ...dragon.build,
          generateHealing: true,
          healingPart: DDBEnricherData.basicDamagePart({ bonus: "20", types: ["temphp"] }),
        },
      },
      itemFeature(FusedChimericHide.GOAT, {
        condition: `${FusedChimericHide.TRIGGER}: a pair of ram's horns`,
        period: "dawn",
        duration: minute,
        effects: true,
      }),
      itemFeature(FusedChimericHide.LION, {
        condition: `${FusedChimericHide.TRIGGER}: a shimmering mane and fangs`,
        period: "dawn",
        duration: minute,
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const lion = "Advantage on melee attack rolls against a creature if at least one of your allies is within 5 feet of it and isn't incapacitated.";
    return [
      {
        name: "Prone",
        statuses: ["Prone"],
        activityMatch: FusedChimericHide.CHARGE,
        options: { transfer: false, durationSeconds: null },
      },
      {
        name: FusedChimericHide.DRAGON,
        activityMatch: FusedChimericHide.DRAGON,
        changes: [helper.unsignedAddChange("fire", 20, "system.traits.dr.value")],
        options: { transfer: false, durationSeconds: 60, description: "Platelike scales: 20 temporary hit points and resistance to fire damage. When the aspect ends, remove any of its temporary hit points that remain." },
      },
      {
        name: FusedChimericHide.GOAT,
        activityMatch: FusedChimericHide.GOAT,
        options: { transfer: false, durationSeconds: 60, description: "Ram's horns: after moving at least 20 feet straight toward a target no more than one size larger than you, a melee weapon attack against it forces a DC 15 Strength save or it is knocked Prone (Goat Charge)." },
      },
      {
        name: FusedChimericHide.LION,
        activityMatch: FusedChimericHide.LION,
        ac5eOnly: true,
        ac5eChanges: [
          // an ally of the attacker beside the target, as Pack Tactics: the attacker counts itself when adjacent
          helper.ac5eChange("(actionType.mwak || actionType.msak) && checkNearby(opponentId, 'different', 5, {count: (distance <= 5 ? 2 : 1)})", 20, "flags.automated-conditions-5e.attack.advantage"),
        ],
        options: { transfer: false, durationSeconds: 60, description: lion },
      },
      {
        name: FusedChimericHide.LION,
        activityMatch: FusedChimericHide.LION,
        ac5eNever: true,
        options: { transfer: false, durationSeconds: 60, description: `${lion} Roll such attacks with Advantage by hand.` },
      },
    ];
  }

}
