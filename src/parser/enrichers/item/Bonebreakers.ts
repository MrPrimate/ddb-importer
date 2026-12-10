import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty } from "./_ItemActivities";
import { specialDuration } from "../data/ActivityShapes";

/**
 * Bonebreakers (The Pugilist Class): DDB's +3. Once per dawn (DDB's use), a hit can maim the creature:
 * DDB's DC 19 Constitution save, now Maim, offering one effect per injury, which lasts until a Greater
 * Restoration or similar magic. Midi-QOL lets you pick the one to apply.
 */
export default class Bonebreakers extends DDBEnricherData {

  static MAIM = "Maim";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const maim = itemProperty(Bonebreakers.MAIM, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      condition: "You hit a creature with the weapon: on a failure it is maimed in one way of your choice",
      save: { ability: ["con"], formula: "19", calculation: "" },
      range: { value: null, units: "spec", special: "The creature hit" },
      charges: "1",
      data: { duration: specialDuration("Until it is targeted by a Greater Restoration spell or similar magic") },
    });
    // one injury applies: midi would apply every linked effect without the choice
    foundry.utils.setProperty(maim, "overrides.data.midiProperties", { chooseEffects: true });
    return [maim];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const injury = (name: string, changes: IActiveEffectChangeData[], description: string): IDDBEffectHint => ({
      name: `Bonebreakers: ${name}`,
      activityMatch: Bonebreakers.MAIM,
      changes,
      options: { transfer: false, durationSeconds: null, expiry: null, description: `${description} Until the creature is targeted by a Greater Restoration spell or similar magic.` },
    });
    const checksAndSaves = (abilities: string[]) => abilities.flatMap((ability) => [
      helper.abilityCheckRollModeChange(ability, helper.DISADVANTAGE),
      helper.abilitySaveRollModeChange(ability, helper.DISADVANTAGE),
    ]);
    return [
      injury("Broken Arm", [helper.disadvantageAttackChange("mwak"), helper.disadvantageAttackChange("rwak")], "Disadvantage on attack rolls with weapons and Unarmed Strikes."),
      injury("Broken Leg", [helper.movementMultiplierChange("0.5")], "Speed halved."),
      injury("Broken Ribs", checksAndSaves(["str", "dex"]), "Disadvantage on Strength and Dexterity ability checks and saving throws."),
      injury("Broken Skull", checksAndSaves(["int", "wis"]), "Disadvantage on Intelligence and Wisdom ability checks and saving throws."),
    ];
  }

}
