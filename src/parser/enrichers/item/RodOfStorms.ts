import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, setItemCastDetails } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Rod of Storms (The Griffon's Saddlebag: Book Two): 3 charges, all back at dawn (DDB's). When a
 * creature you can see within 30 feet takes lightning damage, your reaction halves that damage and
 * redirects it: another creature you can see within 30 feet makes a DC 15 Dexterity save or takes
 * lightning damage equal to what the first creature took (Redirect Lightning, the amount entered as a
 * situational bonus; DDB's save had a 30-foot area and spent a charge). An action and a charge cast
 * lightning bolt, or call lightning if it is on your spell list (both DC 15, DDB's); a bolt you call
 * down that deals you lightning damage returns a charge (by hand).
 */
export default class RodOfStorms extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty("Redirect Lightning", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "15" },
        damageParts: [DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["lightning"] })],
        activationType: "reaction",
        condition: "While holding the rod, a creature you can see within 30 feet of you takes lightning damage: halve that damage (by hand) and choose another target you can see within 30 feet. Enter the damage the first creature took as a situational bonus",
        range: { value: "30", units: "ft" },
        data: { duration: instantDuration() },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    setItemCastDetails(this.data, {
      "Lightning Bolt": { activation: { type: "action", value: 1, condition: "While holding the rod" }, dc: 15 },
      "Call Lightning": {
        activation: {
          type: "action",
          value: 1,
          condition: "While holding the rod, if call lightning is on your spell list. When a bolt you call down deals you lightning damage, the rod regains 1 expended charge (by hand)",
        },
        dc: 15,
      },
    });
  }

}
