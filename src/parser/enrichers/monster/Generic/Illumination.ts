import DDBEnricherData from "../../data/DDBEnricherData";

export default class Illumination extends DDBEnricherData {

  /**
   * A monster that turns its light on or off ("can extinguish or restore this light as a bonus
   * action") gets an activity from the parser, which reads the light's radius as an area to place.
   * The light is the monster's own, so that activity targets itself.
   */
  override get activity(): IDDBActivityData {
    return {
      targetType: "self",
      noTemplate: true,
    };
  }

  override get effects(): IDDBEffectHint[] {

    // The myrmidon sheds bright light in a 20-foot radius and dim light in a 40-foot radius
    // The elemental sheds bright light in a 30-foot radius and dim light in an additional 30 feet.
    // ... and dim light to an additional 30 feet / for another 10 feet
    // The councilor magically sheds bright light in a 15-foot radius and dim light for an additional 15 feet
    // The walker sheds bright light in a 20-foot radius and dim light for an additional 20 feet.
    // The hybrid sheds bright light in a 10-foot radius and dim light for an additional 10 feet
    // The myrmidon sheds bright light in a 20-foot radius and dim light in a 40-foot radius.
    // The soldier magically sheds bright light in a 10-foot radius and dim light for an additional 10 feet.
    // The star angler’s lure sheds bright light in a 30- foot radius and dim light for an additional 30 feet
    // The lightning hulk sheds bright light in a 20-foot radius and dim light for an additional 20 feet.
    // The golem magically sheds bright light in a 30-foot radius and dim light for an additional 30 feet.
    // Maegera sheds bright light in a 120-foot radius and dim light for an additional 120 feet
    // Trenzia sheds either dim light in a 15-foot radius, or bright light in a 15-foot radius and dim light for an additional 15 feet.
    // The swarm sheds dim light from its brains in a 5-foot radius, increases the illumination to bright light in a 5- to 20-foot radius and dim light for an additional number of feet equal to the chosen radius, or extinguishes the light.
    // The sphere is bright light, sheds dim light for an additional 30 feet, and moves with the faerie
    // The faerie sheds dim light in a 15-foot radius.
    // The weasel's eyes emit bright light out in a 20-foot radius and dim light for an additional 20 feet.
    // The emberbat sheds bright light in a 5-foot-radius and dim light in another 5 feet beyond this.
    // The aspect gives off bright light in a 60-foot radius and dim light for an additional 60 feet.
    // a radius the monster picks ("in a 5- to 20-foot radius", Variable Illumination) is lit at its
    // largest, and "dim light for an additional number of feet equal to the chosen radius" matches it
    const basicRegex = /(?:sheds|emits?|gives off) bright light (?:out )?in a (?:\d+-\s?to )?(?<bright>\d+)-\s?foot[- ]radius and dim light (?:(?<additional>(?:for|in|to) (?:an additional|another))|in a) (?:(?<dim>\d+)-?\s?(?:foot radius|feet)|number of feet equal to the chosen radius)/i;
    const basicMatch = basicRegex.exec(this.ddbParser.strippedHtml ?? "");

    // The faerie sheds dim light in a 15-foot radius.
    // ... sheds dim light within N feet of itself
    const justDimRegex = /sheds dim light (?:in a (?:\d+-\s?to )?|within )(?<dim>\d+)(?:-\s?foot radius| feet)/i;
    const justDimMatch = justDimRegex.exec(this.ddbParser.strippedHtml ?? "");

    // console.warn("Illumination", {
    //   this: this,
    //   match,
    //   atlACtove: DDBEnricherData.AutoEffects.effectModules().atlInstalled,
    // });

    const match = basicMatch ?? justDimMatch;
    if (match) {
      const groups = match.groups ?? {};
      const effect = {
        options: {
          transfer: true,
        },
        name: `Illumination`,
        changes: [
          DDBEnricherData.ChangeHelper.overrideChange("#ffffff", 20, "token.light.color"),
          DDBEnricherData.ChangeHelper.overrideChange("0.25", 20, "token.light.alpha"),
        ],
      };
      if (groups.bright) {
        effect.changes.push(
          DDBEnricherData.ChangeHelper.upgradeChange(groups.bright, 10, "token.light.bright"),
        );
      }
      if (groups.bright || groups.dim) {
        // "dim light for an additional 30 feet" reaches past the bright light; "dim light in a
        // 40-foot radius" is the whole radius
        const dim = groups.bright && groups.additional
          ? parseInt(groups.bright) + parseInt(groups.dim ?? groups.bright)
          : groups.dim ?? groups.bright;
        effect.changes.push(
          DDBEnricherData.ChangeHelper.upgradeChange(dim, 10, "token.light.dim"),
        );
      }
      return [effect];
    }
    // else if (match) {
    //   if (match.groups.bright) {
    //     this.ddbParser.ddbMonster.npc.prototypeToken.light.bright = parseInt(match.groups.bright);
    //     // foundry.utils.setProperty(this.ddbParser.ddbMonster.npc, "flags.lights.bright", parseInt(match.groups.bright));
    //   }
    //   if (match.groups.dim) {
    //     const dim = match.groups.bright ? parseInt(match.groups.bright) + parseInt(match.groups.dim) : match.groups.dim;
    //     this.ddbParser.ddbMonster.npc.prototypeToken.light.dim = parseInt(`${dim}`);
    //     // foundry.utils.setProperty(this.ddbParser.ddbMonster.npc, "flags.lights.dim", dim);
    //   }
    // }

    return [];
  }

}
