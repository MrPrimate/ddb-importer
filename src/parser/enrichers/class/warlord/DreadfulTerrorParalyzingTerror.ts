import _DreadfulTerror from "./_DreadfulTerror";

/** Dreadful Terror: 3 Demoralization Dice paralyze the target until the start of the warlord's next turn. */
export default class DreadfulTerrorParalyzingTerror extends _DreadfulTerror {

  get cost(): number {
    return 3;
  }

  get status(): string {
    return "Paralyzed";
  }

}
