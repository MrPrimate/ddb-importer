import DDBEnricherData from "../data/DDBEnricherData";
import { itemCast, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";
import { activityRange, damagePatch, feetRange, instantDuration, rangedSpellAttack, reactionActivation, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Great Owl's Shroud (The Griffon's Saddlebag: Book Two): 10 charges, all back at dawn (DDB's). When
 * you take the Attack action, you can replace attacks with a ranged spell attack of feathers from the
 * cloak, 1 charge each: +5 to hit, range 30/120 feet, 2d4 + 3 force (an attack in place of DDB's
 * damage roll). A reaction when you fall casts feather fall on yourself only, once per dawn.
 */
export default class GreatOwlsShroud extends DDBEnricherData {

  static SPELL = "Feather Fall";
  static CONDITION = "When you fall: targeting only yourself";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ATTACK;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Feather Barrage",
      activationType: "special",
      activationCondition: "Replace one attack of your Attack action. Normal range 30 feet, long range 120 feet (Disadvantage beyond 30 feet)",
      overrideActivation: true,
      noTemplate: true,
      targetType: "creature",
      targetCount: "1",
      // the default attunement gate skips attacks, which an unattuned magic weapon can still make
      requireMagic: true,
      data: {
        attack: rangedSpellAttack({ ability: "none", bonus: "5", flat: true }),
        damage: damagePatch({ includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, bonus: "3", types: ["force"] })] }),
        range: feetRange("120"),
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...(shippedItemSpellNames(this).includes(GreatOwlsShroud.SPELL) ? [] : [itemCast(GreatOwlsShroud.SPELL, { perPeriod: "dawn" })]),
    ];
  }

  // an activity range has no long range, so AC5e gets the 30/120 split; whether long range imposes
  // Disadvantage and past 120 feet fails follows the world's AC5e range settings, as for any weapon
  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Great Owl's Shroud: Feather Range",
        ac5eOnly: true,
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange(`short=30; long=120; ${DDBEnricherData.ChangeHelper.ac5eSelfItemCondition()}`, 20, "flags.automated-conditions-5e.range"),
        ],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "The cloak's feather attacks have a normal range of 30 feet and a long range of 120 feet. Long-range Disadvantage and out-of-range failure follow the world's AC5e range check settings.",
        },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      [GreatOwlsShroud.SPELL]: {
        activation: reactionActivation(GreatOwlsShroud.CONDITION),
        range: activityRange({ units: "self", value: "" }),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
        }) as Omit<I5eActivityTarget, "override">,
      },
    });
  }
}
