import DDBEnricherData from "../data/DDBEnricherData";
import { itemFeature, itemHeal } from "./_ItemActivities";
import { instantDuration } from "../data/ActivityShapes";

/**
 * Mycelial Cloak (Heliana's Guide to Monster Hunting: Part 2): two features, each once per short or
 * long rest on its own use (DDB's parse shared one item use). Detritivore, a bonus action on a Small or
 * larger corpse or a creature at 0 hit points within 15 feet: a living target makes a DC 15
 * Constitution save (undead with Disadvantage) or fails a death saving throw, and on a failure or a
 * corpse you regain 6d6 hit points (Drain). Mycelial Deconstruction, an action, dissolves you into
 * threads: a burrowing speed equal to your walking speed and Resistance to bludgeoning, piercing and
 * slashing damage, unable to talk, manipulate objects, cast spells or attack, until you reform as an
 * action. DDB granted the burrowing speed as a passive effect of wearing the cloak.
 */
export default class MycelialCloak extends DDBEnricherData {

  static DECONSTRUCTION = "Mycelial Deconstruction";

  override get type(): IDDBActivityType {
    return DDBEnricherData.ACTIVITY_TYPES.SAVE;
  }

  override get activity(): IDDBActivityData {
    return {
      name: "Detritivore",
      activationType: "bonus",
      activationCondition: "A Small or larger corpse, or a Small or larger creature with 0 hit points you can see. A living target that fails fails a death saving throw (Undead have Disadvantage); on a failure or a corpse, use Drain",
      overrideActivation: true,
      targetType: "creature",
      targetCount: "1",
      overrideTarget: true,
      noTemplate: true,
      noConsumeTargets: true,
      addActivityConsume: true,
      data: {
        uses: { spent: 0, max: "1", recovery: [{ period: "sr", type: "recoverAll", formula: "" }] },
        save: { ability: ["con"], dc: { calculation: "", formula: "15" } },
        range: { value: "15", units: "ft", special: "", override: true },
        duration: instantDuration(),
      },
    };
  }

  override get additionalActivities(): IDDBAdditionalActivity[] {
    return [
      itemHeal("Drain", DDBEnricherData.basicDamagePart({ number: 6, denomination: 6, types: ["healing"] }), {
        condition: "Detritivore's target is a corpse or fails its save",
        selfTarget: true,
      }),
      itemFeature(MycelialCloak.DECONSTRUCTION, {
        activationType: "action",
        condition: "Wrap the cloak around yourself: you and what you wear or hold dissolve into mycelial threads. Reform in an unoccupied space as an action",
        period: "sr",
        duration: { value: "", units: "spec", special: "Until you reform as an action" },
        effects: true,
      }),
    ];
  }

  override get clearAutoEffects(): boolean {
    return true;
  }

  override get effects(): IDDBEffectHint[] {
    const helper = DDBEnricherData.ChangeHelper;
    return [{
      name: MycelialCloak.DECONSTRUCTION,
      activityMatch: MycelialCloak.DECONSTRUCTION,
      options: {
        transfer: false,
        durationSeconds: null,
        expiry: null,
        description: "A burrowing speed equal to your walking speed, through nonmagical unworked earth and stone without disturbing it, passing through any gap large enough for a fungal hypha; Resistance to bludgeoning, piercing and slashing damage. You can't talk, manipulate objects, cast spells or attack. Reform in an unoccupied space as an action.",
      },
      changes: [
        helper.upgradeChange("@attributes.movement.speeds.walk", 20, "system.attributes.movement.speeds.burrow"),
        ...["bludgeoning", "piercing", "slashing"].map((type) => helper.damageResistanceChange(type)),
      ],
    }];
  }

  override get override(): IDDBOverrideData {
    return { uses: { spent: 0, max: "", recovery: [] } };
  }

}
