import DDBEnricherData from "../data/DDBEnricherData";
import { itemActivity } from "./_ItemActivities";
import { activityRoll, activitySave, damagePatch, instantDuration } from "../data/ActivityShapes";

const INSTANT = { duration: instantDuration() } as const;

/**
 * Amulet of the Black Skull (Tomb of Annihilation): 6 charges (1d6 back at dawn), one teleporting
 * the wearer to a familiar place within 100 feet. A wearer who isn't undead then makes a DC 16
 * Constitution save, and on a failure rolls on the Black Skull Transformation table. The table's
 * results are effects on the roll, applied by hand: the Symbol of Acererak curse, enlarged or
 * reduced for an hour (as enlarge/reduce), paralyzed for a minute, or petrified; the stripped
 * equipment result is the GM's.
 */
export default class AmuletOfTheBlackSkull extends DDBEnricherData {

  static TABLE = "Black Skull Transformation";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.TELEPORT;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Teleport",
      activationType: "action",
      activationCondition: "To a place within 100 feet you have seen or visited, on your plane (it works in the Tomb of the Nine Gods)",
      addItemConsume: true,
      noTemplate: true,
      targetType: "self",
      rangeType: "ft",
      rangeValue: 100,
      overrideRange: true,
      data: INSTANT,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemActivity("Transformation Save", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        activationCondition: "Each time you teleport with the amulet, unless you are undead; on a failure, roll on the transformation table",
        data: {
          ...INSTANT,
          save: activitySave({ ability: ["con"], dc: "16" }),
          damage: damagePatch({ onSave: "none", parts: [] }),
        },
      }),
      itemActivity(AmuletOfTheBlackSkull.TABLE, DDBEnricherData.ACTIVITY_TYPES.UTILITY, {
        activationCondition: "After a failed transformation save; it takes effect when you arrive. Apply the result's effect from this card",
        noeffect: false,
        data: {
          ...INSTANT,
          // one result applies: midi would apply every linked effect without the choice
          midiProperties: { chooseEffects: true },
          roll: activityRoll({ formula: "1d100", name: AmuletOfTheBlackSkull.TABLE }),
        },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const hint = (name: string, durationSeconds: number | null, description: string, extra: Partial<IDDBEffectHint> = {}): IDDBEffectHint => ({
      name,
      activityMatch: AmuletOfTheBlackSkull.TABLE,
      options: { transfer: false, durationSeconds, description },
      ...extra,
    });
    return [
      hint("Symbol of Acererak", null, "01-20: The symbol of Acererak is burned into your flesh. Until a remove curse spell or similar magic ends the curse, your hit points can't be restored by magic."),
      hint("Black Skull: Enlarged", 3600, "21-35: You grow larger as if affected by an enlarge/reduce spell, for 1 hour.", {
        changes: [
          helper.unsignedAddChange("1d4", 20, "system.rolls.damage.mwak.bonus"),
          helper.unsignedAddChange("1d4", 20, "system.rolls.damage.rwak.bonus"),
          helper.advantageAbilityCheckChange("str"),
          helper.advantageAbilitySaveChange("str"),
          helper.addChange("1", 20, "system.traits.size"),
        ],
      }),
      hint("Black Skull: Reduced", 3600, "36-50: You grow smaller as if affected by an enlarge/reduce spell, for 1 hour.", {
        changes: [
          helper.subtractChange("1d4", 20, "system.rolls.damage.mwak.bonus"),
          helper.subtractChange("1d4", 20, "system.rolls.damage.rwak.bonus"),
          helper.disadvantageAbilityCheckChange("str"),
          helper.disadvantageAbilitySaveChange("str"),
          helper.subtractChange("1", 20, "system.traits.size"),
        ],
      }),
      hint("Black Skull: Paralyzed", 60, "71-95: You are paralyzed for 1 minute or until a lesser restoration spell or similar magic ends it.", {
        statuses: ["Paralyzed"],
      }),
      hint("Black Skull: Petrified", null, "96-00: You become petrified. Only a greater restoration spell or similar magic ends it.", {
        statuses: ["Petrified"],
      }),
    ];
  }

}
