import DDBEnricherData from "../data/DDBEnricherData";
import { itemCheck, itemHeal } from "./_ItemActivities";

/**
 * Crawly & Rolly Turrit (Heliana's Guide to Monster Hunting: Part 2): Deploy (an action, once per dawn)
 * animates the turret for 10 minutes under your mental control within 100 feet: a Rolly Turrit (Rare)
 * or a Crawly Turrit (Very Rare), sharing your initiative and acting after you (Dodge unless you command
 * it with a bonus action). Neither is an SRD stat block, so the summon carries a blank profile named for
 * the turret, as the Orc Stone does; DDB's parse read saves out of the stat block printed in the text.
 * Mending heals it 2d6 while it has a hit point; at 0 hit points it shatters until an hour's DC 15 (16)
 * Dexterity check with smith's or tinker's tools restores 1 hit point. DDB's unsuffixed record names the
 * rolly turrit as the base item.
 */
export default class CrawlyAndRollyTurrit extends DDBEnricherData {

  get crawly(): boolean {
    return (this.ddbParser?.originalName ?? this.name) === "Crawly Turrit";
  }

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SUMMON;
  }

  override get addAutoAdditionalActivities(): boolean {
    return false;
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Deploy",
      type: "summon",
      activationType: "action",
      activationCondition: "The turret animates under your mental control while within 100 feet, sharing your initiative and taking its turn after yours. It takes the Dodge action unless you use a bonus action to command another, or any action if you are incapacitated",
      overrideActivation: true,
      noTemplate: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "dawn", type: "recoverAll", formula: "" }] },
        summon: { mode: "", prompt: true },
        profiles: [{ name: this.crawly ? "Crawly Turrit" : "Rolly Turrit", count: "1" }],
        match: { proficiency: false, attacks: false, saves: false, disposition: true },
        bonuses: { ac: "", hp: "", attackDamage: "", saveDamage: "", healing: "" },
        // the 100 feet is the mental control's reach; the turret is set down beside you
        range: { value: "5", units: "ft", special: "", override: true },
        duration: { value: "10", units: "minute", special: "", override: true },
      } as Partial<I5eActivity>,
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    const repair = itemCheck("Repair", {
      ability: "dex",
      dc: this.crawly ? "16" : "15",
      activationType: "hour",
      condition: "The turret is shattered at 0 hit points: a creature proficient with smith's or tinker's tools spends 1 hour. On a success, it regains 1 hit point and can be activated as normal",
      self: true,
    });
    foundry.utils.setProperty(repair, "build.checkOverride.associated", ["smith", "tinker"]);
    return [
      itemHeal("Mending", DDBEnricherData.basicDamagePart({ number: 2, denomination: 6, types: ["healing"] }), {
        condition: "The mending spell is cast on the turret while it has at least 1 hit point",
        range: { value: null, units: "touch" },
        template: "creature",
        data: { duration: { value: "", units: "inst", special: "", override: true } },
      }),
      repair,
    ];
  }

}
