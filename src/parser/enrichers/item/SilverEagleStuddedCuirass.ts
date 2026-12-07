import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Silver Eagle Studded Cuirass (The Griffon's Saddlebag: Book Two), studded leather: any critical hit
 * against you becomes a normal hit (midi-qol and AC5e; described without them). Once per dawn (DDB's
 * use), when a creature you can see hits you with a melee attack, your reaction pushes you up to 10
 * feet away from it without provoking opportunity attacks and reduces the damage by 2d6 (Eagle
 * Wings).
 */
export default class SilverEagleStuddedCuirass extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Eagle Wings",
      activationType: "reaction",
      activationCondition: "A creature you can see hits you with a melee attack: speak the command word. Ghostly wings push you up to 10 feet away from the attacker without provoking opportunity attacks, and the damage you take from the attack is reduced",
      targetType: "self",
      noTemplate: true,
      data: {
        range: { value: null, units: "self", special: "", override: true },
        duration: { value: "", units: "inst", special: "", override: true },
        roll: { prompt: false, visible: true, formula: "2d6", name: "Damage Reduction" },
      } as Partial<I5eActivity>,
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: "Silver Eagle Studded Cuirass",
      options: {
        transfer: true,
        durationSeconds: null,
        expiry: null,
        description: "Any critical hit against you becomes a normal hit.",
      },
      midiChanges: [helper.customChange("1", 20, "flags.midi-qol.grants.noCritical.all")],
      ac5eChanges: [helper.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.noCritical")],
    }];
  }

}
