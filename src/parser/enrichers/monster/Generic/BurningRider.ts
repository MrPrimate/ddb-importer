import StatusRider from "./StatusRider";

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

}
