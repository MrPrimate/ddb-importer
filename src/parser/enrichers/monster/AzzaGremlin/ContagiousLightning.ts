import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * Contagious Lightning: a failed save makes the creature attract lightning for 1 minute. AC5e reads
 * the damage types of the roll, so attacks dealing lightning damage get Advantage against it and it
 * has Disadvantage on saves against lightning damage; without AC5e the effect is a marker. The
 * Paralyzed condition when it takes lightning damage is by hand.
 */
export default class ContagiousLightning extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    return [
      {
        name: "Attract Lightning",
        options: {
          durationSeconds: 60,
          description: "Attacks that deal lightning damage have Advantage against it, it has Disadvantage on saves against lightning damage, and taking lightning damage paralyzes it until the end of its next turn. Repeat the save at the end of each turn.",
        },
        ac5eChanges: [
          DDBEnricherData.ChangeHelper.ac5eChange("damageTypes.lightning", 20, "flags.automated-conditions-5e.grants.attack.advantage"),
          DDBEnricherData.ChangeHelper.ac5eChange("damageTypes.lightning", 20, "flags.automated-conditions-5e.save.disadvantage"),
        ],
      },
    ];
  }

}
