import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";

/**
 * Scythed Arm Blades (Monsters of Drakkenheim): a pair of +2 shortswords (DDB's) wielded together,
 * keeping their Vex mastery. While attuned you can also use Nick alongside the other mastery, which
 * dnd5e's single mastery field cannot hold: a description-only Nick activity, shown only while
 * attuned, with the paired-wield requirement. The record is the pair: DDB's +2 assumes both blades
 * are wielded together, as the item is described, and is kept as is.
 */
export default class ScythedArmBlades extends DDBEnricherData {

  static NICK = "Nick (Paired Blades)";

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature(ScythedArmBlades.NICK, {
        condition: "While attuned and wielding both blades: use the Nick mastery property in addition to the other mastery property you're using with them. The extra Light attack is part of the Attack action instead of a Bonus Action",
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    for (const activity of Object.values(this.data.system.activities ?? {}) as I5eActivity[]) {
      if (activity.name !== ScythedArmBlades.NICK) continue;
      foundry.utils.setProperty(activity, "visibility.requireMagic", true);
    }
  }

}
