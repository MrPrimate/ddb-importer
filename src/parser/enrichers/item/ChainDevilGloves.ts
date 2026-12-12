import DDBEnricherData from "../data/DDBEnricherData";
import { activitySave, damagePatch, feetRange, instantDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Chain Devil Gloves (The Griffon's Saddlebag: Book Two): an ethereal chain (60 feet) ties each
 * thrown weapon you throw back to you, up to 4. An action retracts them: each creature in a returning
 * weapon's path makes a DC 15 Dexterity save or takes force damage equal to that weapon's damage
 * die (1d6 here, the die of a handaxe, javelin, spear or trident; change it to a d4 for a dagger
 * or light hammer).
 */
export default class ChainDevilGloves extends DDBEnricherData {

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Retract the Chains",
      activationType: "action",
      activationCondition: "Up to 4 chained thrown weapons within 60 feet return to your feet or hand; a solid object or wall blocks a chain. Each creature in a weapon's path saves. The damage is the weapon's damage die",
      overrideActivation: true,
      noConsumeTargets: true,
      noTemplate: true,
      targetType: "creature",
      data: {
        range: feetRange("60"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature in the path of a returning weapon",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        save: activitySave({ ability: ["dex"], dc: "15" }),
        damage: damagePatch({ onSave: "none", parts: [DDBEnricherData.basicDamagePart({ number: 1, denomination: 6, types: ["force"] })] }),
        duration: instantDuration(),
      },
    };
  }

}
