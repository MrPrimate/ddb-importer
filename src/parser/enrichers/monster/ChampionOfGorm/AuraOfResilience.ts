import _ActivatedAllyAura from "../Generic/_ActivatedAllyAura";

/** "the champion and each creature of its choice within the aura have advantage on saving throws" */
export default class AuraOfResilience extends _ActivatedAllyAura {

  get grantsBenefit(): boolean {
    return (/\bwithin the aura have advantage on saving throws\b/i).test(this.text);
  }

  get auraEffect(): Omit<IDDBEffectHint, "name"> {
    return {
      changes: [_ActivatedAllyAura.ChangeHelper.ruleAdvantageChange("save")],
      options: { description: "Advantage on saving throws while inside the champion's aura." },
    };
  }

}
