import DDBEnricherData from "../data/DDBEnricherData";
import { removeItemCasts, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { actionActivation, permanentDuration, targetPatch, templatePatch } from "../data/ActivityShapes";

/**
 * Deathly Diadem (The Griffon's Saddlebag: Book Two): necrotic resistance (DDB's), always under the
 * effects of tongues (a worn effect rather than a cast), speak with dead at will (one yes, no or maybe
 * question), and undead have Disadvantage on attack rolls against you (AC5e). Its curse, revealed when
 * you die, returns you to life with 1 hit point and makes you undead and evil (by hand).
 */
export default class DeathlyDiadem extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Curse: Lich's Return",
      activationType: "special",
      activationCondition: "The first time you die while attuned: you return to life with 1 hit point, your alignment becomes evil and your creature type gains undead, until a wish or divine intervention ends it (by hand)",
      overrideActivation: true,
      noConsumeTargets: true,
      rangeSelf: true,
      targetType: "self",
      data: {
        duration: permanentDuration(),
        target: targetPatch({
          type: "self",
          count: "",
          choice: false,
          special: "",
          template: templatePatch({ count: "", contiguous: false, type: "", size: "", units: "ft" }),
          override: true,
        }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [
      {
        name: "Deathly Diadem: Tongues",
        changes: [helper.unsignedAddChange(";All spoken languages (tongues)", 20, "system.traits.languages.custom")],
        options: {
          transfer: true,
          durationSeconds: null,
          expiry: null,
          description: "You are always under the effects of the tongues spell: you understand any spoken language you hear, and any creature that knows a language understands you.",
        },
      },
      {
        name: "Deathly Diadem: Dread of the Dead",
        ac5eOnly: true,
        ac5eChanges: [helper.ac5eChange("rollingActor.creatureType.includes('undead')", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
        options: { transfer: true, durationSeconds: null, expiry: null, description: "Undead creatures have Disadvantage on attack rolls against you." },
      },
    ];
  }

  override async cleanup(): Promise<void> {
    // tongues is a standing effect, not a spell the wearer casts
    removeItemCasts(this.data, ["Tongues"]);
    setItemCastUses(this.data, { unlimited: ["Speak with Dead"] });
    setItemCastDetails(this.data, {
      "Speak with Dead": {
        activation: actionActivation("You can ask the target only 1 question, answered \"yes\", \"no\" or \"maybe\"; a question that can't be answered this way ends the spell"),
      },
    });
  }

}
