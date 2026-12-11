import Illumination from "../Generic/Illumination";

/**
 * "The walker sheds bright light in a 20-foot radius ... As a bonus action, the walker can target
 * one creature in its bright light that it can see and force it to succeed on a DC 14 Constitution
 * saving throw or be blinded". The light is the walker's own; the save is on one creature within the
 * bright light's radius, not on everything in it.
 */
export default class BlindingLight extends Illumination {

  get brightRadius(): number | null {
    const match = (/\bsheds bright light in a (\d+)-\s?foot radius\b/i).exec(this.ddbParser.strippedHtml ?? "");
    return match ? Number(match[1]) : null;
  }

  get targetsOne(): boolean {
    return (/\btarget one creature in its bright light\b/i).test(this.ddbParser.strippedHtml ?? "");
  }

  override get activity(): IDDBActivityData {
    const radius = this.brightRadius;
    if (!this.targetsOne || !radius) return super.activity;
    return {
      targetType: "creature",
      targetCount: "1",
      noTemplate: true,
      rangeValue: radius,
      rangeType: "ft",
      overrideRange: true,
    };
  }

}
