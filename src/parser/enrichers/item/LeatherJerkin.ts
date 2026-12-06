import DDBEnricherData from "../data/DDBEnricherData";
import EffectGenerator from "../effects/EffectGenerator";

/**
 * Leather Jerkin +1, +2 and +3 (The Pugilist Class, by NAME_HINTS): the bonus to AC applies only
 * while you wear no armor, a shield being fine (DDB's bonus applied in armor too). Gated on dnd5e 6.1,
 * and described before it.
 */
export default class LeatherJerkin extends DDBEnricherData {

  get bonus(): string {
    return (/\+(\d)/).exec(this.ddbParser?.originalName ?? this.data.name)?.[1] ?? "1";
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    // null before dnd5e 6.1, which knows the equipped armor only after effects apply
    const unarmored = EffectGenerator.UNARMORED_AC_CONDITION;
    const change = DDBEnricherData.ChangeHelper.unsignedAddChange(this.bonus, 20, "system.attributes.ac.bonus");
    if (unarmored) change.conditions = DDBEnricherData.ChangeHelper.conditions([unarmored]);
    return [
      {
        name: "Leather Jerkin",
        changes: [change],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: `+${this.bonus} bonus to AC while you wear the jerkin and no armor; you can use a Shield.${unarmored ? "" : " Disable it while you wear armor."}`,
        },
      },
    ];
  }

}
