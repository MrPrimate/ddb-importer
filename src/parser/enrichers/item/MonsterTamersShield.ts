import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemProperty } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Monster Tamer's Shield (The Griffon's Saddlebag: Book Two): while holding it, a beast or
 * monstrosity that damages you with a melee attack takes 1d4 psychic (Punish the Beast), and you
 * have Advantage on Animal Handling (DDB's). Also attuned to a monster tamer's sword, a creature it
 * captured gains +1 AC and can't be charmed while you hold the shield (Tamer's Protection, an effect
 * to apply to it).
 */
export default class MonsterTamersShield extends DDBEnricherData {

  static PROTECTION = "Tamer's Protection";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Punish the Beast", DDBEnricherData.ACTIVITY_TYPES.DAMAGE, {
        damageParts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 4, types: ["psychic"] })],
        condition: "While holding the shield, you take damage from a melee attack made by a beast or monstrosity",
        range: { value: null, units: "spec", special: "The attacking beast or monstrosity" },
        noeffect: true,
        data: { duration: instantDuration() },
      }),
      itemFeature(MonsterTamersShield.PROTECTION, {
        condition: "While you hold the shield and are attuned to a monster tamer's sword: apply this to the creature the sword captured",
        targetCreature: true,
        rangeSpecial: "The creature captured by your monster tamer's sword",
        duration: { value: "", units: "spec", special: "While you hold the shield and stay attuned to the sword" },
        effects: true,
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Monster Tamer's Shield: Tamer's Protection",
        activityMatch: MonsterTamersShield.PROTECTION,
        changes: [
          helper.unsignedAddChange("1", 20, "system.attributes.ac.bonus"),
          helper.conditionImmunityChange("charmed"),
        ],
        options: {
          transfer: false,
          durationSeconds: null,
          expiry: null,
          description: "+1 bonus to AC and can't be charmed while the monster tamer holds the shield and stays attuned to the sword that captured you.",
        },
      },
    ];
  }

}
