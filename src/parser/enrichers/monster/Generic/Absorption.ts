import DDBEnricherData from "../../data/DDBEnricherData";

/**
 * "Whenever the golem is subjected to lightning damage, it takes no damage and instead regains a
 * number of hit points equal to the lightning damage dealt": midi-qol's damage absorption for that
 * type, whole or half. midi reads the value as a signed damage multiplier, so -1 heals the full
 * damage and -0.5 half of it. "he" or "she" for a named creature, and Tome of Beasts' "hp", read
 * the same.
 */
export default class Absorption extends DDBEnricherData {

  override get effects(): IDDBEffectHint[] {
    const absRegEx = /is subjected to (\w+) damage, (?:it|he|she|they) takes? no damage and (?:instead )?regains (?:a number of )?(?:hit points|hp) equal to (half )?the (\w+) damage/i;
    const match = absRegEx.exec(this.ddbParser.strippedHtml ?? "");

    if (!match) return [];
    const value = match[2] ? "-0.5" : "-1";
    return [
      {
        options: {
          transfer: true,
        },
        name: `Absorption: ${match[1]}`,
        midiOnly: true,
        midiChanges: [
          DDBEnricherData.ChangeHelper.overrideChange(value, 20, `system.traits.da.${match[1]}`),
        ],
        img: "icons/svg/downgrade.svg",
      },
    ];
  }

}
