import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemUses } from "./_ItemActivities";

/**
 * Goose Egg Healing Grenade (One-Shot Wonders: Holiday Adventure Pack): once per day, an action,
 * thrown up to 40 feet: creatures within a 30-foot-radius Sphere regain 2d8 + 4 Hit Points, or 5d8
 * + 4 within 10 feet of where it lands. It heals at most six creatures, lowest Hit Points first, and
 * not Undead or Constructs (by hand). DDB's parse had one heal and no daily use; the 10-foot heal is
 * a second activity spending nothing.
 */
export default class GooseEggHealingGrenade extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Throw (30-Foot Sphere)",
      activationCondition: "Throw it into an unoccupied space: up to six creatures, starting with the lowest Hit Points; no effect on Undead or Constructs",
      addItemConsume: true,
      itemConsumeValue: "1",
      data: {
        range: { value: "40", units: "ft", special: "", override: true },
        target: {
          override: true,
          affects: { count: "6", type: "creature", choice: false, special: "Up to six creatures within the Sphere" },
          template: { count: "", contiguous: false, type: "sphere", size: "30", width: "", height: "", units: "ft" },
        } as I5eActivity["target"],
        duration: { value: "", units: "inst", special: "", override: true },
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Inner Wave (10-Foot Sphere)", DDBEnricherData.basicDamagePart({ number: 5, denomination: 8, bonus: "4", types: ["healing"] }), {
        condition: "The creatures within 10 feet of where the egg lands regain this instead (the six-creature limit counts them too)",
        template: { type: "sphere", size: "10", units: "ft" } as I5eActivityTarget["template"],
        range: { value: "40", units: "ft" },
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1", [{ period: "day", type: "recoverAll" }]);
  }

}
