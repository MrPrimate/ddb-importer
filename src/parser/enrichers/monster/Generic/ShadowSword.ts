import _MonsterFeatureSupport from "./_MonsterFeatureSupport";
import { durationPatch, rangePatch, specialActivation, targetPatch, templatePatch } from "../../data/ActivityShapes";

const DARKNESS_ID = "ddbShadowSwrdDrk";

/**
 * Shadow Sword (the drow shadowblade's first printing): "The drow can then fill an unoccupied 5-foot
 * cube within 5 feet of the target with magical darkness, which remains for 1 minute." The attack
 * hits one target, so it keeps no area; the darkness is a special use beside it that places the cube
 * for its duration, measured from the target rather than the drow. The cube is only a marker: the
 * darkness itself and its removal are left to the GM. The reprint and Sion's sword have
 * no darkness and are plain attacks, left to the parser.
 */
export default class ShadowSword extends _MonsterFeatureSupport {

  /** The darkness sentence, with the cube's size and distance. */
  get darkness(): { size: string; within: string; sentence: string } | null {
    const sentence = this.sentences(this.text)
      .find((part) => (/\bfill an unoccupied \d+-foot cube within \d+ feet of the target with magical darkness\b/i).test(part));
    if (!sentence) return null;
    const match = (/\b(\d+)-foot cube within (\d+) feet\b/i).exec(sentence);
    return match ? { size: match[1], within: match[2], sentence } : null;
  }

  override get activity(): IDDBActivityData | null {
    if (!this.darkness) return null;
    return {
      noTemplate: true,
      data: {
        target: targetPatch({
          type: "creatureOrObject",
          count: "1",
          choice: false,
          special: "",
          override: true,
        }),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const darkness = this.darkness;
    if (!darkness) return [];
    const duration = (/\bremains for (\d+) minutes?\b/i).exec(darkness.sentence)?.[1];
    return [
      this.extra(`${this.key}: Darkness`, DARKNESS_ID, "utility", {
        activationOverride: specialActivation(`After a ${this.key} hit`),
        targetOverride: targetPatch({
          type: "space",
          count: "",
          choice: false,
          template: templatePatch({ count: "1", type: "cube", size: darkness.size, units: "ft" }),
        }),
        rangeOverride: rangePatch({
          units: "spec",
          value: null,
          special: `Within ${darkness.within} feet of the target`,
        }),
        ...(duration ? { durationOverride: durationPatch({ units: "minute", value: duration }) } : {}),
      }),
    ];
  }

}
