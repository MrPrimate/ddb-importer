import DDBEnricherData from "../data/DDBEnricherData";

/**
 * Celestial Sunrise (The Griffon's Saddlebag: Book Two), the root and its common and uncommon
 * records: light pours from the drinker's mouth in a cone for 1 hour, bright 20 feet and dim 20
 * more (a token light at a cone's 53 degrees). The uncommon potion doubles it to 40 and 40, and lets
 * the drinker see normally in magical and nonmagical darkness for 8 hours (120 feet of darkvision,
 * as Devil's Sight; dnd5e has no sense for seeing through magical darkness). The root takes the
 * common potion's light.
 */
export default class CelestialSunrise extends DDBEnricherData {

  get uncommon(): boolean {
    return (this.ddbParser?.originalName ?? this.name).includes("(Uncommon)");
  }

  override get activity(): IDDBActivityData {
    return { name: "Drink" };
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    const range = this.uncommon ? 40 : 20;
    return [
      {
        name: "Celestial Sunrise: Radiant Breath",
        tokenChanges: [
          helper.upgradeChange(range, 20, "token.light.bright"),
          helper.upgradeChange(range * 2, 20, "token.light.dim"),
          helper.overrideChange("53", 20, "token.light.angle"),
          helper.overrideChange("#ffd27a", 20, "token.light.color"),
          helper.overrideChange("0.4", 20, "token.light.alpha"),
        ],
        options: {
          transfer: false,
          durationSeconds: 3600,
          description: `Light shines in a cone from your mouth: bright light for ${range} feet and dim light for an additional ${range} feet.`,
        },
      },
      ...(this.uncommon
        ? [{
          name: "Celestial Sunrise: Night Eyes",
          changes: [helper.upgradeChange("120", 20, "system.attributes.senses.ranges.darkvision")],
          options: {
            transfer: false,
            durationSeconds: 28800,
            description: "You can see normally in darkness, both magical and nonmagical.",
          },
        }]
        : []),
    ];
  }

}
