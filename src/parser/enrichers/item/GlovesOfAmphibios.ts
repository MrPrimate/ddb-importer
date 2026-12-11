import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges } from "./_ItemActivities";
import { instantDuration, specialRange, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Gloves of Amphibios (The Griffon's Saddlebag: Book Two): climbing costs no extra movement (DDB's
 * climb speed equal to your walking speed). The +1 applies only to Strength (Athletics) checks made
 * to grapple: DDB's always-on Athletics bonus becomes an AC5e opt-in, or without AC5e a disabled
 * effect. At the end of each of your turns, each creature you grapple that isn't wearing armor takes
 * 1d4 poison damage (DDB's damage activity, retimed).
 */
export default class GlovesOfAmphibios extends DDBEnricherData {

  static NAME = "Gloves of Amphibios: Grappling Grip";

  override get activity(): IDDBActivityData {
    return {
      name: "Toxic Grip",
      activationType: "special",
      activationCondition: "At the end of each of your turns: each creature grappled by you that isn't wearing armor",
      overrideActivation: true,
      data: {
        range: specialRange("Each creature you are grappling"),
        target: targetPatch({
          type: "creature",
          count: "",
          choice: false,
          special: "Each creature grappled by you that isn't wearing armor",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
        duration: instantDuration(),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "+1 bonus to Strength (Athletics) checks made to grapple a creature.";
    return [
      {
        name: GlovesOfAmphibios.NAME,
        ac5eOnly: true,
        ac5eChanges: [
          helper.ac5eChange("optin; skill.ath; bonus=1; name=Grappling Grip; description=A Strength (Athletics) check made to grapple a creature", 20, "flags.automated-conditions-5e.skill.bonus"),
        ],
        options: { transfer: true, durationSeconds: null, expiry: null, description },
      },
      {
        name: GlovesOfAmphibios.NAME,
        ac5eNever: true,
        changes: [helper.unsignedAddChange("1", 20, "system.skills.ath.roll.bonus")],
        options: { transfer: true, disabled: true, durationSeconds: null, expiry: null, description: `${description} Enable this effect for a grapple check.` },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => dropAutoChanges(enricher.data, ["system.skills.ath.roll.bonus"]),
    };
  }

}
