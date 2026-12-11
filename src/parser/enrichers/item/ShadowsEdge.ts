import DDBEnricherData from "../data/DDBEnricherData";
import { itemHeal, setItemCastDetails, setItemCastUses } from "./_ItemActivities";
import { instantDuration, limitedUses } from "../data/ActivityShapes";

/**
 * Shadow's Edge (World of Warcraft: Icecrown Citadel): +3 (DDB's). Drain Soul: a creature it reduces
 * to 0 Hit Points dies and its soul is devoured, giving Temporary Hit Points equal to half the slain
 * creature's Hit Point maximum (entered as the situational bonus). Each infusion adds a Bonus Action
 * cast on a hit, each once per dawn: DDB's casts spent one shared item use, so each gets its own.
 * Only an infused axe has a cast, which the DM grants by hand.
 */
export default class ShadowsEdge extends DDBEnricherData {

  static INFUSIONS: Record<string, string> = {
    "Blight": "When you hit a creature, once the axe has its Unholy Infusion: cast it on the target",
    "Evard's Black Tentacles": "When you hit a creature, once the axe has its Blood Infusion: cast it with an area that includes the target",
    "Cone of Cold": "When you hit a creature, once the axe has its Frost Infusion: cast it with an area that includes the target",
  };

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Drain Soul", DDBEnricherData.basicDamagePart({ customFormula: "0", types: ["temphp"] }), {
        condition: "Whenever you use Shadow's Edge to reduce a creature that isn't a Construct to 0 Hit Points, the axe slays it and devours its soul: Temporary Hit Points equal to half its Hit Point maximum, rounded down (enter it as the situational bonus)",
        selfTarget: true,
        data: { duration: instantDuration() },
      }),
    ];
  }

  override async cleanup(): Promise<void> {
    const data = this.data as { system?: { activities?: Record<string, I5eActivity> } };
    const spells = Object.keys(ShadowsEdge.INFUSIONS);
    setItemCastUses(data, { limited: spells, period: "dawn" });
    setItemCastDetails(data, Object.fromEntries(spells.map((spell) => [
      spell,
      { dc: 19, activation: { type: "bonus", value: 1, condition: ShadowsEdge.INFUSIONS[spell] } },
    ])));
  }

  // each infusion's cast has its own dawn use, and DDB's casts arrive spending one pooled item use
  override get override(): IDDBOverrideData {
    return { retainActivityUseSpent: true, uses: limitedUses({ max: "" }) };
  }

}
