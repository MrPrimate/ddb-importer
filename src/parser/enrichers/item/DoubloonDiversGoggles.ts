import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges, optinSkillAdvantage } from "./_ItemActivities";

/**
 * Doubloon Diver's Goggles (The Griffon's Saddlebag: Book Two): darkvision 120 feet and Advantage on
 * sight-based Perception and Investigation checks, both only underwater. DDB grants the darkvision
 * always; it moves to a disabled effect to enable underwater, and the checks are AC5e opt-ins (or
 * disabled effects without AC5e).
 */
export default class DoubloonDiversGoggles extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Doubloon Diver's Goggles: Underwater",
        changes: [DDBEnricherData.ChangeHelper.upgradeChange("120", 20, "system.attributes.senses.ranges.darkvision")],
        options: {
          transfer: true,
          disabled: true,
          durationSeconds: null,
          expiry: null,
          description: "While underwater you have darkvision out to 120 feet. Enable this effect while you are underwater.",
        },
      },
      ...optinSkillAdvantage(
        "Doubloon Diver's Goggles: Perception",
        "prc",
        "Perception check that relies on sight while underwater",
        "Advantage on Wisdom (Perception) checks that rely on sight while underwater.",
      ),
      ...optinSkillAdvantage(
        "Doubloon Diver's Goggles: Investigation",
        "inv",
        "Investigation check that relies on sight while underwater",
        "Advantage on Intelligence (Investigation) checks that rely on sight while underwater.",
      ),
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.attributes.senses.ranges.darkvision"]);
      },
    };
  }

}
