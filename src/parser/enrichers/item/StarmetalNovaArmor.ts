import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemText } from "./_ItemActivities";

/**
 * Starmetal Nova Armor (The Griffon's Saddlebag: Book Two), one record per part (a chain shirt and
 * half plate, worn together) and the root: +2 AC and lightning resistance (DDB's), and you always know
 * which way is north. Wearing the chain shirt, an action dons or doffs the half plate from within 30
 * feet (Don or Doff Half Plate, on the records whose text says so). When a creature you can see holding
 * or wearing metal first moves within 10 feet of you on its turn, your reaction repels you up to 10
 * feet from it without provoking opportunity attacks (Polarity Repulsion). Wearing both, an action
 * blasts the half plate off you (Supernova Burst, DDB's save as an action): you end any grapple on
 * yourself, and every other creature in the 30-foot burst of bright light not behind total cover makes
 * a DC 17 Constitution save, 3d8 radiant or half.
 */
export default class StarmetalNovaArmor extends DDBEnricherData {

  override get activity(): IDDBActivityData {
    return {
      name: "Supernova Burst",
      activationType: "action",
      activationCondition: "While wearing both the chain shirt and the half plate: speak the armor's other command word. You end any grapple on yourself, and the half plate falls at your feet. Creatures behind total cover are unaffected",
      data: {
        range: { value: null, units: "self", special: "", override: true },
        target: {
          override: true,
          affects: { type: "creature", count: "", choice: false, special: "Every creature other than you in the light" },
          template: { count: "", contiguous: false, type: "radius", size: "30", width: "", height: "", units: "ft" },
          prompt: false,
        },
        duration: { value: "", units: "inst", special: "", override: true },
        damage: { onSave: "half" },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const doff = itemText(this).includes("don or doff")
      ? [itemFeature("Don or Doff Half Plate", {
        activationType: "action",
        condition: "While wearing the chain shirt, within 30 feet of the half plate: speak the command word to have it assemble itself around you, or fall to the ground at your feet",
        range: { value: "30", units: "ft" },
      })]
      : [];
    return [
      itemFeature("Polarity Repulsion", {
        activationType: "reaction",
        condition: "A creature you can see holding or wearing a metal object moves within 10 feet of you for the first time on its turn: you are repelled up to 10 feet away from it without provoking opportunity attacks",
      }),
      ...doff,
    ];
  }

}
