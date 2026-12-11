import _ArcaneShot2024Option from "./_ArcaneShot2024Option";
import { targetPatch, templatePatch } from "../../data/ActivityShapes";

export default class BurstingShot extends _ArcaneShot2024Option {

  protected override get diceCount(): number {
    return 2;
  }

  protected override get damageType(): string {
    return "force";
  }

  override get activity(): IDDBActivityData | null {
    const base = super.activity ?? {};
    return {
      ...base,
      data: {
        ...base.data,
        target: targetPatch({
          type: "creature",
          template: templatePatch({ type: "radius", size: "10", units: "ft" }),
        }),
      },
    };
  }

}
