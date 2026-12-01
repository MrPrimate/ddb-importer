import _DreadfulTerror from "./_DreadfulTerror";

/** Dreadful Terror: 2 Demoralization Dice blind the target until the start of the warlord's next turn. */
export default class DreadfulTerrorBlindTerror extends _DreadfulTerror {

  get cost(): number {
    return 2;
  }

  get status(): string {
    return "Blinded";
  }

}
