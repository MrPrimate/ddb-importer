import ArcaneShotOption from "./ArcaneShotOption";
import { damagePatch, rangePatch } from "../../data/ActivityShapes";

export default class BanishingArrow extends ArcaneShotOption {

  override get activity(): IDDBActivityData {
    return {
      data: {
        damage: damagePatch({
          onSave: "full",
          critical: true,
          parts: [
            BanishingArrow.basicDamagePart({
              customFormula: `@scale.${this.subclassIdentifier("Arcane Archer")}.secondary-damage`,
              types: ["force"],
            }),
          ],
        }),
        range: rangePatch({ units: "spec", value: null }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    if (!this.isAction) return [];
    return [
      {
        name: "Banished",
        statuses: ["Incapacitated"],
        options: {
          expiry: "targetEnd",
        },
      },
    ];
  }

}
