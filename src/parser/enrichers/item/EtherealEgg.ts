import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature } from "./_ItemActivities";
import { permanentDuration } from "../data/ActivityShapes";

/**
 * Ethereal Egg (Dr Dhrolin's Dictionary of Dinosaurs): incubated for 2d4 days, it hatches into a
 * familiar that works as find familiar's, its form picked once at hatching (the book suggests its
 * Microraptor, Falcatakely, Juravenator or Sharovipteryx). Those are this book's stat blocks with no
 * actor of ours, so the summon carries a blank profile for each, as the Orc Stone does. At 0 Hit
 * Points it disappears and is resummoned as an action; the third time it reverts to an egg.
 */
export default class EtherealEgg extends DDBEnricherData {

  static FAMILIARS = ["Microraptor", "Falcatakely", "Juravenator", "Sharovipteryx"];

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Hatch or Resummon",
      type: "summon",
      activationType: "action",
      activationCondition: "The egg hatches after 2d4 days of incubation into a familiar for the creature who incubated it last, its form chosen then and fixed. When the familiar drops to 0 Hit Points it disappears and can be resummoned as an action; the third time it reverts to an egg and must be incubated again",
      overrideActivation: true,
      noTemplate: true,
      data: {
        summon: { mode: "", prompt: true },
        profiles: EtherealEgg.FAMILIARS.map((name) => ({ name, count: "1" })),
        match: { proficiency: false, attacks: false, saves: false, disposition: true },
        bonuses: { ac: "", hp: "", attackDamage: "", saveDamage: "", healing: "" },
        range: { value: "10", units: "ft", special: "", override: true },
        duration: permanentDuration(),
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemFeature("Incubate", {
        condition: "Keep the egg warm: it hatches after the rolled number of days",
        roll: { formula: "2d4", name: "Days to Hatch" },
      }),
    ];
  }

}
