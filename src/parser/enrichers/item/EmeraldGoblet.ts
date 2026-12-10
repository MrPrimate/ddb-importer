import DDBEnricherData from "../data/DDBEnricherData";
import { dropAutoChanges } from "./_ItemActivities";
import { activityDuration } from "../data/ActivityShapes";

/**
 * Emerald Goblet (Book of Ebon Tides): a creature that drinks from the goblet is protected from shadow
 * corruption for a day, with darkvision 30 feet (or 30 more) and Advantage on Survival checks to
 * gather food in the Shadow Realm. DDB gave the goblet's holder the darkvision, so it moves to the
 * drinker's applied effect, with the Survival Advantage as an AC5e opt-in on it.
 */
export default class EmeraldGoblet extends DDBEnricherData {

  static DRINK = "Drink from the Goblet";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.UTILITY;
  }

  override get activity(): IDDBActivityData {
    return {
      name: EmeraldGoblet.DRINK,
      activationType: "action",
      activationCondition: "Fill the goblet with any liquid; the creature that drinks it",
      overrideActivation: true,
      targetType: "creature",
      targetCount: 1,
      overrideTarget: true,
      noTemplate: true,
      data: {
        range: { value: null, units: "touch", special: "", override: true },
        duration: activityDuration({ units: "day", value: "1" }),
      },
    };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const description = "Protected against shadow corruption for a day, with darkvision out to 30 feet (or 30 feet more), and Advantage on Wisdom (Survival) checks to gather food within the Shadow Realm.";
    return [
      {
        name: "Emerald Goblet: Protection",
        activityMatch: EmeraldGoblet.DRINK,
        options: { transfer: false, durationSeconds: 86400, description },
        changes: [helper.addChange("30", 20, "system.attributes.senses.ranges.darkvision")],
        ac5eChanges: [
          helper.ac5eChange("optin; skill.sur; name=Emerald Goblet; description=Survival check to gather food within the Shadow Realm", 20, "flags.automated-conditions-5e.skill.advantage"),
        ],
      },
    ];
  }

  override get override(): IDDBOverrideData {
    return {
      func: ({ enricher }) => {
        dropAutoChanges(enricher.data, ["system.attributes.senses.ranges.darkvision"]);
        // the darkvision was DDB's only change on the goblet
        enricher.data.effects = (enricher.data.effects ?? []).filter((effect: I5eEffectData) => effect.name !== enricher.data.name
          || ((foundry.utils.getProperty(effect, "system.changes") as unknown[] | undefined) ?? []).length > 0);
      },
    };
  }

}
