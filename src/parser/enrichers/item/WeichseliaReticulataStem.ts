import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Weichselia reticulata Stem (Dr Dhrolin's Dictionary of Dinosaurs): chewing it gives Resistance to
 * Thunder damage and Disadvantage on Perception checks that involve sound, both for 24 hours. The
 * Disadvantage is an AC5e opt-in on Perception checks; without AC5e it is described. The rash from
 * touching the leaves does nothing mechanical. DDB's parse applied nothing.
 */
export default class WeichseliaReticulataStem extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return { name: "Chew the Stem" };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const name = "Congestant";
    const description = "Resistance to Thunder damage. Disadvantage on Wisdom (Perception) checks that involve sound.";
    return [{
      name,
      options: { transfer: false, durationSeconds: 86400, description },
      changes: [helper.damageResistanceChange("thunder")],
      ac5eChanges: [
        helper.ac5eChange(`optin; skill.prc; name=${name}; description=The check involves sound`, 20, "flags.automated-conditions-5e.skill.disadvantage"),
      ],
    }];
  }

}
