import DDBEnricherData from "../data/DDBEnricherData";
import { castFallbacks, dropCastFallbacks, itemCast, setItemCastDetails, shippedItemSpellNames } from "./_ItemActivities";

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
      data: {
        attack: { ability: "none", bonus: "5", flat: true, type: { value: "ranged", classification: "spell" } },
        damage: { includeBase: false, parts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 4, bonus: "3", types: ["force"] })] },
        range: { value: "120", units: "ft", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        // the default attunement gate skips attacks, which an unattuned magic weapon can still make
        visibility: { requireMagic: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      ...castFallbacks([{ spell: GreatOwlsShroud.SPELL, activationType: "reaction", condition: `${GreatOwlsShroud.CONDITION}, once per dawn` }])
        .map((fallback) => {
          foundry.utils.mergeObject(fallback.overrides ?? {}, {
            noConsumeTargets: false,
            addActivityConsume: true,
            data: { uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] } },
          });
          return fallback;
        }),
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
    dropCastFallbacks(this, [GreatOwlsShroud.SPELL]);
    setItemCastDetails(this.data, {
      [GreatOwlsShroud.SPELL]: {
        activation: { type: "reaction", value: 1, condition: GreatOwlsShroud.CONDITION },
        range: { value: "", units: "self" },
        target: { affects: { type: "self", count: "", choice: false, special: "" }, template: { type: "", size: "", units: "ft", count: "", contiguous: false } } as Omit<I5eActivityTarget, "override">,
      },
    });
  }

}
