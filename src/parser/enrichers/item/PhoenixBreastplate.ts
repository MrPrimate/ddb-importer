import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, itemProperty, itemUses } from "./_ItemActivities";
import { activityTemplate, instantDuration, selfRange } from "../data/ActivityShapes";

/**
 * Phoenix Breastplate (The Griffon's Saddlebag: Book Two): DDB's +1 AC and fire resistance. When you
 * drop to 0 hit points but aren't killed outright, you can drop to 1 hit point instead in a fiery
 * explosion: hostile creatures within 30 feet make a DC 16 Dexterity save, 3d10 fire, half on a
 * success (Phoenix Burst); you and friendly creatures in the area regain hit points equal to the
 * damage rolled instead (Phoenix Renewal, a "0" heal plus the rolled amount). Usable again after
 * 1d6 + 1 days, a period dnd5e lacks: one use, restored by hand.
 */
export default class PhoenixBreastplate extends DDBEnricherData {

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const instant = { duration: instantDuration() } as Partial<I5eActivity>;
    return [
      itemProperty("Phoenix Burst", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "16" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 3, denomination: 10, types: ["fire"] })],
        onSave: "half",
        activationType: "special",
        condition: "You are reduced to 0 hit points but not killed outright: you drop to 1 hit point instead, and hostile creatures within 30 feet make the save. Usable again after 1d6 + 1 days: restore the use by hand",
        template: activityTemplate({ type: "radius", size: "30" }),
        range: selfRange(),
        charges: "1",
        noeffect: true,
        data: instant,
      }),
      itemHeal("Phoenix Renewal", DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["healing"] }), {
        condition: "After Phoenix Burst: you and each friendly creature within 30 feet regain hit points equal to the fire damage rolled (enter it as a situational bonus)",
        range: selfRange(),
        template: activityTemplate({ type: "radius", size: "30" }),
        data: instant,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "1");
  }

}
