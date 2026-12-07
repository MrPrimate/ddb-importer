import DDBEnricherData from "../data/DDBEnricherData";
import { ACTIVE_CONSUMABLE_OVERRIDE, activeConsumableDrink, activeConsumableEffects } from "./_ActiveConsumable";
import { itemActivityId, itemHeal } from "./_ItemActivities";

/**
 * Wispy Sour (The Griffon's Saddlebag: Book Two), the common and uncommon records and the root, which
 * carries the uncommon text: drinking it gives a 10-foot flying speed for 1 minute, hovering only a
 * foot above the ground (a drink that enchants the potion, whose rider effect the drinker carries).
 * The uncommon variant also heals 1d8 + 2 once on each of your turns when you reduce a hostile creature
 * that is not a construct or undead to 0 hit points (Wisp Fragment, a rider activity usable while the
 * drink lasts, in place of the parse's heal on drinking).
 */
export default class WispySour extends DDBEnricherData {

  static HEAL = "Wisp Fragment";

  get recordName(): string {
    return this.ddbParser?.originalName ?? this.name;
  }

  get isUncommon(): boolean {
    return !this.recordName.includes("(Common)");
  }

  get effectId(): string {
    return this.isUncommon ? "ddbWispySourUnEf" : "ddbWispySourCoEf";
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.ENCHANT;
  }

  override get activity(): IDDBActivityData {
    return activeConsumableDrink({
      activationType: "action",
      duration: { value: "1", units: "minute" },
    });
  }

  // DDB's drink effect is rebuilt as the rider effect
  override get clearAutoEffects(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    if (!this.isUncommon) return [];
    return [
      itemHeal(WispySour.HEAL, DDBEnricherData.basicDamagePart({ number: 1, denomination: 8, bonus: "2", types: ["healing"] }), {
        condition: "Once on each of your turns, when you reduce a hostile creature to 0 hit points; not if it is a construct or undead",
        selfTarget: true,
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return activeConsumableEffects({
      name: this.data.name ?? "Wispy Sour",
      endName: "End Wispy Sour",
      effectId: this.effectId,
      description: this.isUncommon
        ? "A flying speed of 10 feet, hovering only 1 foot above the ground. Once on each of your turns when you reduce a hostile creature to 0 hit points, you regain 1d8 + 2 hit points, unless it is a construct or undead."
        : "A flying speed of 10 feet, hovering only 1 foot above the ground.",
      activityRiders: this.isUncommon ? [itemActivityId(WispySour.HEAL)] : [],
      riderEffect: {
        changes: [
          helper.upgradeChange("10", 20, "system.attributes.movement.speeds.fly"),
          helper.overrideChange("true", 20, "system.attributes.movement.hover"),
        ],
      },
    });
  }

  override get override(): IDDBOverrideData {
    return ACTIVE_CONSUMABLE_OVERRIDE;
  }

}
