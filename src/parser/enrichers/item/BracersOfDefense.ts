import DDBEnricherData from "../data/DDBEnricherData";
import EffectGenerator from "../effects/EffectGenerator";

/**
 * Bracers of Defense: +2 AC while you wear no armor and use no shield. DDB's unarmored AC bonus
 * only knows about armor, so the worn effect is rebuilt here with both gates (dnd5e 6.1 gathers the
 * equipped armor and shield before effects apply; earlier releases leave the bonus ungated).
 */
export default class BracersOfDefense extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const change = DDBEnricherData.ChangeHelper.unsignedAddChange("2", 18, "system.attributes.ac.bonus");
    // null before dnd5e 6.1, which knows the equipped armor and shield only after effects apply
    const unarmored = EffectGenerator.UNARMORED_AC_CONDITION;
    if (unarmored) {
      change.conditions = DDBEnricherData.ChangeHelper.conditions([
        unarmored,
        { k: "attributes.ac.equippedShield", o: "empty", v: true },
      ]);
    }
    return [
      {
        name: "Bracers of Defense",
        options: { transfer: true, durationSeconds: null, expiry: null, description: "+2 bonus to AC while you wear no armor and use no shield." },
        changes: [change],
      },
    ];
  }

}
