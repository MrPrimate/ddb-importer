import _AdvantageVirtue from "./_AdvantageVirtue";

/** LotR Dark for Dark Business: advantage while in dim light, darkness or underground. */
export default class DarkForDarkBusiness extends _AdvantageVirtue {

  get virtueName(): string {
    return "Dark for Dark Business";
  }

  get virtueCircumstance(): string {
    return "Advantage while you are in dim light, in darkness, or underground.";
  }

}
