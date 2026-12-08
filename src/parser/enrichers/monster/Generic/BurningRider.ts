import StatusRider from "./StatusRider";

type TBurningRider = ReturnType<typeof StatusRider.burning>[number];

/**
 * A feature whose text sets its target alight in the 2024 wording, whatever its name: "If the
 * target is a creature or a flammable object that isn't being worn or carried, it starts burning"
 * (the Magmin's Touch), "Failure: ... and the target has the Burning condition". The Burning
 * riders of the status table apply, beside whatever the parser made of the feature. Immunity to
 * the condition is not a source of it.
 */
export default class BurningRider extends StatusRider {

  static matches(text: string): boolean {
    if ((/\bimmun\w*\b[^.]*\bBurning\b/i).test(text)) return false;
    return (/\bstarts? burning\b|\b(?:is|has the) Burning\b/).test(text);
  }

  override get riderEntry(): ReturnType<typeof StatusRider.burning> {
    return StatusRider.burning();
  }

  override get clearAutoEffects(): boolean {
    return false;
  }

  /**
   * The parser's option names passing `test`; none for a vehicle component, which shares the
   * monster feature enricher but has no save sections.
   */
  #sectionNames(test: (text: string) => boolean): string[] {
    return "saveSectionActivityNames" in this.parser ? this.parser.saveSectionActivityNames(test) : [];
  }

  /** Whether a rider's wording is in the text, or, on a multi-mode feature, in any one option's. */
  #riderApplies(rider: TBurningRider): boolean {
    if (!rider.requires) return true;
    const requires = rider.requires;
    return requires.test(this.text) || this.#sectionNames((text) => requires.test(text)).length > 0;
  }

  /**
   * Both riders read per option on a feature offering a choice of saves, so one option's "(4d4
   * Acid)" does not take the plain Burning status from another.
   */
  override get riders(): TBurningRider[] {
    return this.riderEntry.filter((rider) => this.#riderApplies(rider));
  }

  /**
   * On a feature offering a choice of saves (the Tanker's Chemical Spray: Sulfuric Acid, Liquid
   * Nitrogen, Chlorine Gas), each rider links only to the options whose own text sets the target
   * alight, rather than to every option.
   */
  override get effects(): IDDBEffectHint[] {
    const riders = this.riders;
    return super.effects.map((effect, i) => {
      const requires = riders[i]?.requires;
      const names = requires ? this.#sectionNames((text) => requires.test(text)) : [];
      return names.length > 0 ? { ...effect, activitiesMatch: names } : effect;
    });
  }

}
