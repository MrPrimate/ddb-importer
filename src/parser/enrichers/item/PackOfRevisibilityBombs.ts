import DDBEnricherData from "../data/DDBEnricherData";
import { itemProperty, itemUses } from "./_ItemActivities";
import { activityDuration, activityTemplate, feetRange } from "../data/ActivityShapes";

/**
 * Pack of Revisibility Bombs (The Griffon's Saddlebag: Book Two): 1d3 + 3 bombs when found (6, rolled
 * at its maximum); delete the pack by hand after the last (dnd5e destroys only consumables). An
 * action throws one at a point within 60 feet: each creature within 30 feet of it makes a DC 20
 * Dexterity save or becomes visible and can't become invisible for 1 minute (Throw Bomb, condition
 * immunity to Invisible; an Invisible condition is still removed by hand). Unattended invisible
 * objects there become visible the same way. DDB's save had a 60-foot area.
 */
export default class PackOfRevisibilityBombs extends DDBEnricherData {

  static THROW = "Throw Bomb";

  override get stopDefaultActivity(): boolean {
    return true;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemProperty(PackOfRevisibilityBombs.THROW, DDBEnricherData.ACTIVITY_TYPES.SAVE, {
        save: { ability: ["dex"], dc: "20" },
        activationType: "action",
        condition: "Throw a bomb at a point you can see: it explodes in a dispelling vapor. Objects in the area that aren't worn or carried become visible and can't become invisible for 1 minute",
        range: feetRange("60"),
        template: activityTemplate({ type: "sphere", size: "30" }),
        charges: "1",
        noeffect: false,
        data: { duration: activityDuration({ units: "minute", value: "1" }) },
      }),
    ];
  }

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Revisibility Bomb: Revealed",
        activityMatch: PackOfRevisibilityBombs.THROW,
        changes: [DDBEnricherData.ChangeHelper.addChange("invisible", 20, "system.traits.ci.value")],
        options: {
          transfer: false,
          durationSeconds: 60,
          description: "Visible, and can't become invisible for 1 minute. Remove by hand any Invisible condition the creature has or gains during the minute: the immunity does not end it.",
        },
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return itemUses(this, "6");
  }

}
