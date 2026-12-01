import _DreadfulTerror from "./_DreadfulTerror";

/**
 * Dreadful Terror: the target spends its Reaction to move up to half its Speed away. The book names
 * no cost; "expend Demoralization Dice" means at least one, as the other two options cost 2 and 3.
 */
export default class DreadfulTerrorPanickedTerror extends _DreadfulTerror {

  get cost(): number {
    return 1;
  }

  get status(): null {
    return null;
  }

}
