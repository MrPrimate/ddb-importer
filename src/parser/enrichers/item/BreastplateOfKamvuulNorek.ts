import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Breastplate of Kamvuul Norek (Exploring Eberron): DDB's +2 to AC stands. A critical hit against you
 * becomes a normal hit (AC5e `grants.attack.noCritical`, midi-qol `grants.noCritical`), and you have
 * Advantage on saving throws against spells and other magical effects (AC5e on spells or magical
 * sources, midi-qol magic resistance). The dnd5e rules engine cannot tell either apart, so without a
 * module both are described. DDB's own effect carried only the crit immunity, so it is replaced.
 * Reflecting an Aberration's Mind Blast is described.
 */
export default class BreastplateOfKamvuulNorek extends DDBEnricherData {

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Breastplate of Kamvuul Norek",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Any critical hit against you becomes a normal hit, and you have Advantage on saving throws against spells and other magical effects. When you succeed on a saving throw against the Mind Blast of a Mind Flayer or other Aberration, you are unaffected and the cone is reflected back from you, including the Aberration in its area.",
      },
      midiChanges: [
        helper.customChange("1", 20, "flags.midi-qol.grants.noCritical.all"),
        helper.customChange("1", 5, "flags.midi-qol.magicResistance.all"),
      ],
      ac5eChanges: [
        helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.noCritical"),
        helper.ac5eChange("isSpell || isMagical", 20, "flags.automated-conditions-5e.save.advantage"),
      ],
    }];
  }

}
