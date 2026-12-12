import _ActivatedAllyAura from "../Generic/_ActivatedAllyAura";

/**
 * "creatures have disadvantage on attack rolls against the champion and any of the champion's
 * allies that are in the aura": attackers' Disadvantage is a grant on the creatures inside, which
 * only midi-qol and AC5e can express.
 */
export default class AuraOfDeception extends _ActivatedAllyAura {

  get grantsBenefit(): boolean {
    return (/\bcreatures have disadvantage on attack rolls against the [\w ]+? and any of [\w' ]+? allies that are in the aura\b/i).test(this.text);
  }

  get auraEffect(): Omit<IDDBEffectHint, "name"> {
    const C = _ActivatedAllyAura.ChangeHelper;
    return {
      midiChanges: [C.customChange("1", 20, "flags.midi-qol.grants.disadvantage.attack.all")],
      ac5eChanges: [C.ac5eChange("1", 20, "flags.automated-conditions-5e.grants.attack.disadvantage")],
      options: { description: "Attack rolls against this creature have Disadvantage while it is inside the champion's aura." },
    };
  }

}
