import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Kobbold Flaymefrower (Heliana's Guide to Monster Hunting: Part 2), the Uncommon record and DDB's
 * unsuffixed one (the Very Rare is KobboldFlaymefrowerColdfire). Dragon's Breath is a DC 13 Dexterity
 * save for 2d10 fire, half on a success, in a 10-foot cone or a 5-foot-wide, 20-foot line, for one of
 * the 12 charges plus up to 3 more squeezed in (consumption scaling): each extra charge widens the cone
 * by 5 feet or lengthens the line by 20 (the template size), not the damage. Backfire, when the fire
 * dice total 19 or more, is a DC 13 Dexterity save for 4d6 fire on every creature within 10 feet, you
 * included. Refuelling over an hour restores charges by the fuel's quality (by hand).
 */
export default class KobboldFlaymefrower extends DDBEnricherData {

  // DDB's item duration (an hour, from refuelling) would otherwise stamp every activity
  static INSTANT = { duration: instantDuration() } as Partial<I5eActivity>;

  // the scaling value is the number of charges spent (1 to 4); extra charges grow the area, not the
  // damage, so the dice do not scale and the template size reads @scaling.increase
  static breath(shape: string, template: I5eActivityTarget["template"]): IDDBAdditionalActivity {
    return itemProperty(`Dragon's Breath (${shape})`, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
      save: { ability: ["dex"], formula: "13" },
      damageParts: [DDBEnricherData.basicDamagePart({ number: 2, denomination: 10, types: ["fire"], scalingMode: "none" })],
      onSave: "half",
      activationType: "action",
      charges: "1",
      scalingMax: "4",
      condition: "While holding the maw, speak a command word. Each extra charge squeezed in widens the cone by 5 feet or lengthens the line by 20 feet; the fire ignites unattended flammable objects. On a damage total of 19 or more, it backfires",
      template,
      range: { value: null, units: "self" },
      noeffect: true,
      data: KobboldFlaymefrower.INSTANT,
    });
  }

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      KobboldFlaymefrower.breath("Cone", { type: "cone", size: "10 + 5 * @scaling.increase" } as I5eActivityTarget["template"]),
      KobboldFlaymefrower.breath("Line", { type: "line", size: "20 + 20 * @scaling.increase", width: "5" } as I5eActivityTarget["template"]),
      itemProperty("Backfire", DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], formula: "13" },
        damageParts: [DDBEnricherData.basicDamagePart({ number: 4, denomination: 6, types: ["fire"] })],
        condition: "Dragon's Breath's fire damage dice total 19 or more: each creature within 10 feet of you, including you",
        template: { type: "radius", size: "10" } as I5eActivityTarget["template"],
        range: { value: null, units: "self" },
        noeffect: true,
        data: KobboldFlaymefrower.INSTANT,
      }),
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "12");
  }

}
