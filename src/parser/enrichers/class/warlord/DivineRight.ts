import _Warlord from "./_Warlord";
import EffectGenerator from "../../effects/EffectGenerator";

/**
 * Noble's Presence level 3. Leadership Dice (up to the per-turn limit) cast Command at a level equal
 * to the dice spent, save DC 8 + Charisma modifier + proficiency bonus; DDB's slot-less copies of
 * the spell are dropped by FEATURE_SPELLS_IGNORE in favour of these casts. While not wearing heavy
 * armor or using a shield, the Charisma modifier (maximum 2) is added to AC; dnd5e gathers the
 * equipped armor before effects apply only from 6.1.0, so the gate is left off before that.
 */
export default class DivineRight extends _Warlord {

  override get type(): IDDBActivityType | null {
    return _Warlord.ACTIVITY_TYPES.NONE;
  }

  override get useDefaultAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return _Warlord.diceCastActivities("Command", { ability: "cha" });
  }

  override get effects(): IDDBEffectHint[] {
    const change = _Warlord.ChangeHelper.signedAddChange("max(0, min(2, @abilities.cha.mod))", 20, "system.attributes.ac.bonus");
    if (EffectGenerator.ARMORED_AC_CONDITION) {
      change.conditions = _Warlord.ChangeHelper.conditions([
        { o: "NOT", v: { k: "attributes.ac.equippedArmor.system.type.value", o: "exact", v: "heavy" } },
        { k: "attributes.ac.equippedShield", o: "empty", v: true },
      ]);
    }
    return [
      {
        name: "Divine Right: AC Bonus",
        options: {
          transfer: true,
          description: "Add your Charisma modifier (maximum 2) to your AC while you aren't wearing heavy armor or using a shield.",
        },
        changes: [change],
      },
    ];
  }

}
